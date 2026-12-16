/**
 * Bajada de L a LLVM IR textual (sección 11) y su motor paso a paso (`ins-emisor-llvm-de-l`).
 *
 * Emite IR válido para LLVM 21 al estilo Kaleidoscope: cada variable local no capturada es un
 * `alloca` en el bloque de entrada (para que `mem2reg` cree nodos `phi`), los enteros comprueban
 * desbordamiento con intrínsecas `llvm.s*.with.overflow.i64` (nunca `nsw`), la aritmética `Num`
 * va sin indicadores de fast-math, las clausuras viajan como `{ ptr, ptr }` con entorno en la
 * arena `@l_reserva`, y los errores llaman a `@l_error(i32 clase, i32 linea, i32 columna)`.
 */
import type { Motor, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import type { Bloque, DeclaracionFuncion, DeclaracionRegla, Expresion, Parametro, Sentencia } from './ast.ts';
import type { Posicion } from './posicion.ts';
import { analizarPrograma, type ProgramaAnalizado } from './referencia.ts';
import {
  NATIVAS_SIMPLES,
  TIPO_ENT,
  TIPO_NADA,
  TIPO_TEXTO,
  TIPOS_DE_NATIVAS_SIMPLES,
  esTipoPrimitivo,
  type IdNativaResuelta,
  type NombreNativaSimple,
  type TipoDeEstructura,
  type TipoDeL,
} from './tipos.ts';

export interface PasoEmisionLlvm {
  readonly filaTabla: string;
  readonly origen: string;
  readonly lineaFuente: number;
  readonly instrucciones: readonly string[];
}

export interface ResultadoLlvm {
  readonly ir: string;
  readonly pasos: readonly PasoEmisionLlvm[];
  readonly nombresReglas: readonly string[];
  readonly tienePrincipal: boolean;
}

const REGEX_ASCII = /[^A-Za-z0-9_]/gu;

function sanearNombre(nombre: string): string {
  const limpio = nombre
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(REGEX_ASCII, '_');
  return limpio.length > 0 ? limpio : 'id';
}

function codificarUtf8(texto: string): readonly number[] {
  const bytes: number[] = [];
  for (let i = 0; i < texto.length;) {
    const cp = texto.codePointAt(i);
    if (cp === undefined) break;
    if (cp <= 0x7f) {
      bytes.push(cp);
    } else if (cp <= 0x7ff) {
      bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp <= 0xffff) {
      bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
    i += cp > 0xffff ? 2 : 1;
  }
  return bytes;
}

function formatearBytesLlvm(bytes: readonly number[]): string {
  let out = 'c"';
  for (const b of bytes) {
    if (b >= 0x20 && b <= 0x7e && b !== 0x22 && b !== 0x5c) {
      out += String.fromCharCode(b);
    } else {
      out += `\\${b.toString(16).toUpperCase().padStart(2, '0')}`;
    }
  }
  return `${out}"`;
}

/**
 * Formatea un binary64 para LLVM IR.
 * LLVM solo admite decimales exactos en binario; para el resto se emite el patrón IEEE 754 de 64 bits.
 */
export function formatearDoubleLlvm(x: number): string {
  if (Number.isInteger(x) && Math.abs(x) <= 9_007_199_254_740_991 && !Object.is(x, -0)) {
    return `${x}.0`;
  }
  const buf = new ArrayBuffer(8);
  const vista = new DataView(buf);
  vista.setFloat64(0, x, false);
  const bits = vista.getBigUint64(0, false);
  return `0x${bits.toString(16).toUpperCase().padStart(16, '0')}`;
}

function tipoLlvmValor(tipo: TipoDeL): string {
  if (tipo.clase === 'primitivo') {
    switch (tipo.nombre) {
      case 'Ent':
        return 'i64';
      case 'Num':
        return 'double';
      case 'Bool':
        return 'i1';
      case 'Texto':
        return 'ptr';
      case 'Nada':
        return 'void';
    }
  }
  switch (tipo.clase) {
    case 'estructura':
      return 'ptr';
    case 'funcion':
      return '%l.Clausura';
    case 'error':
      return 'i64';
  }
}

/** En memoria (allocas, campos, globales y celdas capturadas), `Bool` se guarda en `i8`. */
function tipoLlvmMemoria(tipo: TipoDeL): string {
  if (esTipoPrimitivo(tipo, 'Bool')) return 'i8';
  return tipoLlvmValor(tipo);
}

function alineacionDe(tipo: TipoDeL): number {
  if (esTipoPrimitivo(tipo, 'Bool')) return 1;
  return 8;
}

function tamanoDeMemoria(tipo: TipoDeL): number {
  if (esTipoPrimitivo(tipo, 'Bool')) return 1;
  if (tipo.clase === 'funcion') return 16;
  return 8;
}

function nombreTipoEstructura(est: TipoDeEstructura): string {
  if (est.idEstructura === 0) return '%r.Particula';
  return `%r.${sanearNombre(est.nombre)}.${est.idEstructura}`;
}

interface InfoFnGlobal {
  readonly simboloId: number;
  readonly nombreLlvm: string;
  readonly nombreThunk: string;
  readonly tipo: Extract<TipoDeL, { readonly clase: 'funcion' }>;
  readonly esRegla: boolean;
  readonly nombreOriginal: string;
  readonly linea: number;
  readonly columna: number;
}

interface ContextoFuncionLlvm {
  readonly nombre: string;
  readonly retorno: TipoDeL;
  readonly allocas: string[];
  readonly cuerpo: string[];
  readonly localesAlojados: Map<
    number,
    { readonly ptr: string; readonly esCelda: boolean; readonly tipo: TipoDeL }
  >;
  bloqueActual: string;
  bloqueTerminado: boolean;
  contadorTemp: number;
  contadorBloque: number;
}

class EmisorLlvm {
  private readonly analisis: ProgramaAnalizado;
  private readonly constantesTexto: string[] = [];
  private readonly mapaTextos = new Map<string, string>();
  private readonly declaracionesGlobales: string[] = [];
  private readonly definicionesFunciones: string[] = [];
  private readonly nombresGlobales = new Map<number, string>();
  private readonly funcionesGlobales = new Map<number, InfoFnGlobal>();
  private readonly pasos: PasoEmisionLlvm[] = [];
  private readonly reglasOrdenadas: InfoFnGlobal[] = [];
  private principalInfo: InfoFnGlobal | null = null;
  private contadorTexto = 0;

  constructor(analisis: ProgramaAnalizado) {
    this.analisis = analisis;
  }

  private registrarPaso(
    filaTabla: string,
    origen: string,
    pos: Posicion,
    instrucciones: readonly string[],
  ): void {
    this.pasos.push({ filaTabla, origen, lineaFuente: pos.linea, instrucciones });
  }

  private nuevoTemp(ctx: ContextoFuncionLlvm, prefijo = 't'): string {
    const n = ctx.contadorTemp;
    ctx.contadorTemp += 1;
    return `%${prefijo}.${n}`;
  }

  private nuevoBloque(ctx: ContextoFuncionLlvm, prefijo: string): string {
    const n = ctx.contadorBloque;
    ctx.contadorBloque += 1;
    return `${prefijo}.${n}`;
  }

  private abrirBloque(ctx: ContextoFuncionLlvm, etiqueta: string): void {
    ctx.cuerpo.push(`${etiqueta}:`);
    ctx.bloqueActual = etiqueta;
    ctx.bloqueTerminado = false;
  }

  private emitir(ctx: ContextoFuncionLlvm, linea: string): void {
    if (!ctx.bloqueTerminado) ctx.cuerpo.push(`  ${linea}`);
  }

  private terminar(ctx: ContextoFuncionLlvm, linea: string): void {
    if (!ctx.bloqueTerminado) {
      ctx.cuerpo.push(`  ${linea}`);
      ctx.bloqueTerminado = true;
    }
  }

  private constanteTexto(valor: string): string {
    const existente = this.mapaTextos.get(valor);
    if (existente !== undefined) return existente;
    const id = this.contadorTexto;
    this.contadorTexto += 1;
    const bytes = codificarUtf8(valor);
    const nombreBytes = `@.str.b.${id}`;
    const nombreTexto = `@.str.${id}`;
    if (bytes.length === 0) {
      this.constantesTexto.push(`${nombreBytes} = private unnamed_addr constant [1 x i8] c"\\00", align 1`);
    } else {
      this.constantesTexto.push(
        `${nombreBytes} = private unnamed_addr constant [${bytes.length} x i8] ${formatearBytesLlvm(bytes)}, align 1`,
      );
    }
    this.constantesTexto.push(
      `${nombreTexto} = private unnamed_addr constant %l.Texto { ptr ${nombreBytes}, i64 ${bytes.length} }, align 8`,
    );
    this.mapaTextos.set(valor, nombreTexto);
    return nombreTexto;
  }

  private constanteCadenaC(valor: string): string {
    const id = this.contadorTexto;
    this.contadorTexto += 1;
    const bytes = [...codificarUtf8(valor), 0];
    const nombre = `@.cstr.${id}`;
    this.constantesTexto.push(
      `${nombre} = private unnamed_addr constant [${bytes.length} x i8] ${formatearBytesLlvm(bytes)}, align 1`,
    );
    return nombre;
  }

  private almacenarEnMemoria(ctx: ContextoFuncionLlvm, valor: string, ptr: string, tipo: TipoDeL): void {
    if (esTipoPrimitivo(tipo, 'Bool')) {
      const ext = this.nuevoTemp(ctx, 'bext');
      this.emitir(ctx, `${ext} = zext i1 ${valor} to i8`);
      this.emitir(ctx, `store i8 ${ext}, ptr ${ptr}, align 1`);
      return;
    }
    this.emitir(ctx, `store ${tipoLlvmMemoria(tipo)} ${valor}, ptr ${ptr}, align ${alineacionDe(tipo)}`);
  }

  private cargarDeMemoria(ctx: ContextoFuncionLlvm, ptr: string, tipo: TipoDeL): string {
    const cargado = this.nuevoTemp(ctx, 'ld');
    if (esTipoPrimitivo(tipo, 'Bool')) {
      this.emitir(ctx, `${cargado} = load i8, ptr ${ptr}, align 1`);
      const trunc = this.nuevoTemp(ctx, 'btr');
      this.emitir(ctx, `${trunc} = trunc i8 ${cargado} to i1`);
      return trunc;
    }
    this.emitir(ctx, `${cargado} = load ${tipoLlvmMemoria(tipo)}, ptr ${ptr}, align ${alineacionDe(tipo)}`);
    return cargado;
  }

  private emitirGastar(ctx: ContextoFuncionLlvm, lineaExpr: string, colExpr: string, pos: Posicion): void {
    const actual = this.nuevoTemp(ctx, 'pres');
    const agotado = this.nuevoTemp(ctx, 'agot');
    const errLbl = this.nuevoBloque(ctx, 'err.pres');
    const okLbl = this.nuevoBloque(ctx, 'ok.pres');
    const queda = this.nuevoTemp(ctx, 'queda');

    const ins = [
      `${actual} = load i64, ptr @l.presupuesto, align 8`,
      `${agotado} = icmp sle i64 ${actual}, 0`,
      `br i1 ${agotado}, label %${errLbl}, label %${okLbl}`,
    ];
    for (const i of ins) this.emitir(ctx, i);
    ctx.bloqueTerminado = true;
    this.abrirBloque(ctx, errLbl);
    this.emitir(ctx, `call void @l_error(i32 4, i32 ${lineaExpr}, i32 ${colExpr})`);
    this.terminar(ctx, 'unreachable');
    this.abrirBloque(ctx, okLbl);
    this.emitir(ctx, `${queda} = sub i64 ${actual}, 1`);
    this.emitir(ctx, `store i64 ${queda}, ptr @l.presupuesto, align 8`);
    this.registrarPaso('presupuesto', 'gasta 1 unidad', pos, ins);
  }

  private emitirGastarDesdeGlobalesLlamada(ctx: ContextoFuncionLlvm, pos: Posicion): void {
    const lin = this.nuevoTemp(ctx, 'llin');
    const col = this.nuevoTemp(ctx, 'lcol');
    this.emitir(ctx, `${lin} = load i32, ptr @l.llamada_linea, align 4`);
    this.emitir(ctx, `${col} = load i32, ptr @l.llamada_columna, align 4`);
    this.emitirGastar(ctx, lin, col, pos);
  }

  private asegurarAllocaLocal(
    ctx: ContextoFuncionLlvm,
    simboloId: number,
    tipo: TipoDeL,
  ): {
    readonly ptr: string;
    readonly esCelda: boolean;
    readonly tipo: TipoDeL;
  } {
    const existente = ctx.localesAlojados.get(simboloId);
    if (existente !== undefined) return existente;
    const sim = this.analisis.resolucion.simbolos.get(simboloId);
    const esCelda = sim?.capturada === true;
    const ptr = `%v.${sanearNombre(sim?.nombre ?? 'v')}.${simboloId}`;
    if (esCelda) {
      ctx.allocas.push(`  ${ptr} = alloca ptr, align 8`);
    } else {
      ctx.allocas.push(`  ${ptr} = alloca ${tipoLlvmMemoria(tipo)}, align ${alineacionDe(tipo)}`);
    }
    const entrada = { ptr, esCelda, tipo };
    ctx.localesAlojados.set(simboloId, entrada);
    return entrada;
  }

  private inicializarVariableLocal(
    ctx: ContextoFuncionLlvm,
    simboloId: number,
    valor: string,
    tipo: TipoDeL,
  ): void {
    const slot = this.asegurarAllocaLocal(ctx, simboloId, tipo);
    if (slot.esCelda) {
      const celda = this.nuevoTemp(ctx, 'celda');
      this.emitir(
        ctx,
        `${celda} = call ptr @l_reserva(i64 ${tamanoDeMemoria(tipo)}, i64 ${alineacionDe(tipo)})`,
      );
      this.almacenarEnMemoria(ctx, valor, celda, tipo);
      this.emitir(ctx, `store ptr ${celda}, ptr ${slot.ptr}, align 8`);
    } else {
      this.almacenarEnMemoria(ctx, valor, slot.ptr, tipo);
    }
  }

  private compilarBloque(ctx: ContextoFuncionLlvm, bloque: Bloque): void {
    for (const sent of bloque.sentencias) {
      if (ctx.bloqueTerminado) break;
      this.compilarSentencia(ctx, sent);
    }
  }

  private compilarSentencia(ctx: ContextoFuncionLlvm, sent: Sentencia): void {
    switch (sent.clase) {
      case 'ligadura': {
        const valor = this.compilarExpresion(ctx, sent.valor);
        const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(sent.id);
        const tipo =
          (simId !== undefined ? this.analisis.tipos.tiposPorSimbolo.get(simId) : undefined) ??
          this.analisis.tipos.tiposPorNodo.get(sent.id) ??
          TIPO_ENT;
        if (simId !== undefined) {
          this.inicializarVariableLocal(ctx, simId, valor, tipo);
          this.registrarPaso('alloca', `${sent.mutable ? 'var' : 'sea'} ${sent.nombre}`, sent.tramo.inicio, [
            `%v.${sanearNombre(sent.nombre)}.${simId} = alloca ${tipoLlvmMemoria(tipo)}`,
          ]);
        }
        return;
      }
      case 'asignacion': {
        const valor = this.compilarExpresion(ctx, sent.valor);
        const uso = this.analisis.resolucion.usos.get(sent.id);
        if (uso?.clase !== 'simbolo') return;
        const tipo = this.analisis.tipos.tiposPorSimbolo.get(uso.simboloId) ?? TIPO_ENT;
        if (uso.indiceCaptura !== null) {
          const gep = this.nuevoTemp(ctx, 'cptr');
          const celda = this.nuevoTemp(ctx, 'cel');
          this.emitir(ctx, `${gep} = getelementptr ptr, ptr %l.env, i64 ${uso.indiceCaptura}`);
          this.emitir(ctx, `${celda} = load ptr, ptr ${gep}, align 8`);
          this.almacenarEnMemoria(ctx, valor, celda, tipo);
          return;
        }
        const slot = ctx.localesAlojados.get(uso.simboloId);
        if (slot !== undefined) {
          if (slot.esCelda) {
            const celda = this.nuevoTemp(ctx, 'cel');
            this.emitir(ctx, `${celda} = load ptr, ptr ${slot.ptr}, align 8`);
            this.almacenarEnMemoria(ctx, valor, celda, tipo);
          } else {
            this.almacenarEnMemoria(ctx, valor, slot.ptr, tipo);
          }
        }
        return;
      }
      case 'si': {
        const cond = this.compilarExpresion(ctx, sent.condicion);
        const lblSi = this.nuevoBloque(ctx, 'si.ent');
        const lblSino = sent.sino !== null ? this.nuevoBloque(ctx, 'si.sino') : null;
        const lblFin = this.nuevoBloque(ctx, 'si.fin');
        this.terminar(ctx, `br i1 ${cond}, label %${lblSi}, label %${lblSino ?? lblFin}`);

        this.abrirBloque(ctx, lblSi);
        this.compilarBloque(ctx, sent.entonces);
        const terminaSi = ctx.bloqueTerminado;
        if (!terminaSi) this.terminar(ctx, `br label %${lblFin}`);

        let terminaSino = false;
        if (sent.sino !== null && lblSino !== null) {
          this.abrirBloque(ctx, lblSino);
          if (sent.sino.clase === 'bloque') this.compilarBloque(ctx, sent.sino);
          else this.compilarSentencia(ctx, sent.sino);
          terminaSino = ctx.bloqueTerminado;
          if (!terminaSino) this.terminar(ctx, `br label %${lblFin}`);
        }

        if (!terminaSi || !terminaSino) {
          this.abrirBloque(ctx, lblFin);
        }
        return;
      }
      case 'para': {
        const desde = this.compilarExpresion(ctx, sent.desde);
        const hasta = this.compilarExpresion(ctx, sent.hasta);
        const ptrActual = `%para.i.${sent.id}`;
        const ptrLimite = `%para.lim.${sent.id}`;
        ctx.allocas.push(`  ${ptrActual} = alloca i64, align 8`);
        ctx.allocas.push(`  ${ptrLimite} = alloca i64, align 8`);
        this.emitir(ctx, `store i64 ${desde}, ptr ${ptrActual}, align 8`);
        this.emitir(ctx, `store i64 ${hasta}, ptr ${ptrLimite}, align 8`);

        const lblCond = this.nuevoBloque(ctx, 'para.cond');
        const lblCuerpo = this.nuevoBloque(ctx, 'para.cuerpo');
        const lblPaso = this.nuevoBloque(ctx, 'para.paso');
        const lblFin = this.nuevoBloque(ctx, 'para.fin');
        this.terminar(ctx, `br label %${lblCond}`);

        this.abrirBloque(ctx, lblCond);
        const cur = this.nuevoTemp(ctx, 'i');
        const lim = this.nuevoTemp(ctx, 'lim');
        const sigue = this.nuevoTemp(ctx, 'cmp');
        this.emitir(ctx, `${cur} = load i64, ptr ${ptrActual}, align 8`);
        this.emitir(ctx, `${lim} = load i64, ptr ${ptrLimite}, align 8`);
        this.emitir(ctx, `${sigue} = icmp slt i64 ${cur}, ${lim}`);
        this.terminar(ctx, `br i1 ${sigue}, label %${lblCuerpo}, label %${lblFin}`);

        this.abrirBloque(ctx, lblCuerpo);
        this.emitirGastar(
          ctx,
          String(sent.tramo.inicio.linea),
          String(sent.tramo.inicio.columna),
          sent.tramo.inicio,
        );
        const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(sent.id);
        if (simId !== undefined) {
          this.inicializarVariableLocal(ctx, simId, cur, TIPO_ENT);
        }
        this.compilarBloque(ctx, sent.cuerpo);
        if (!ctx.bloqueTerminado) {
          this.terminar(ctx, `br label %${lblPaso}`);
        }

        this.abrirBloque(ctx, lblPaso);
        const cur2 = this.nuevoTemp(ctx, 'i2');
        const sig = this.nuevoTemp(ctx, 'isig');
        this.emitir(ctx, `${cur2} = load i64, ptr ${ptrActual}, align 8`);
        this.emitir(ctx, `${sig} = add i64 ${cur2}, 1`);
        this.emitir(ctx, `store i64 ${sig}, ptr ${ptrActual}, align 8`);
        this.terminar(ctx, `br label %${lblCond}`);

        this.abrirBloque(ctx, lblFin);
        return;
      }
      case 'devuelve': {
        if (sent.valor === null) {
          this.terminar(ctx, 'ret void');
          return;
        }
        const val = this.compilarExpresion(ctx, sent.valor);
        this.terminar(ctx, `ret ${tipoLlvmValor(ctx.retorno)} ${val}`);
        return;
      }
      case 'expresion':
        this.compilarExpresion(ctx, sent.expresion);
    }
  }

  private compilarExpresion(ctx: ContextoFuncionLlvm, expr: Expresion): string {
    switch (expr.clase) {
      case 'entero':
        return expr.valor.toString();
      case 'real':
        return formatearDoubleLlvm(expr.valor);
      case 'texto':
        return this.constanteTexto(expr.valor);
      case 'bool':
        return expr.valor ? 'true' : 'false';
      case 'identificador': {
        const uso = this.analisis.resolucion.usos.get(expr.id);
        if (uso?.clase !== 'simbolo') return '0';
        const sim = this.analisis.resolucion.simbolos.get(uso.simboloId);
        const tipo = this.analisis.tipos.tiposPorSimbolo.get(uso.simboloId) ?? TIPO_ENT;
        if (uso.indiceCaptura !== null) {
          const gep = this.nuevoTemp(ctx, 'cptr');
          const celda = this.nuevoTemp(ctx, 'cel');
          this.emitir(ctx, `${gep} = getelementptr ptr, ptr %l.env, i64 ${uso.indiceCaptura}`);
          this.emitir(ctx, `${celda} = load ptr, ptr ${gep}, align 8`);
          return this.cargarDeMemoria(ctx, celda, tipo);
        }
        const slot = ctx.localesAlojados.get(uso.simboloId);
        if (slot !== undefined) {
          if (slot.esCelda) {
            const celda = this.nuevoTemp(ctx, 'cel');
            this.emitir(ctx, `${celda} = load ptr, ptr ${slot.ptr}, align 8`);
            return this.cargarDeMemoria(ctx, celda, tipo);
          }
          return this.cargarDeMemoria(ctx, slot.ptr, tipo);
        }
        if (sim?.origen === 'anfitrion') {
          const g = sim.nombre === 'RADIO' ? '@l.RADIO' : '@l.LADO';
          const tmp = this.nuevoTemp(ctx, 'anf');
          this.emitir(ctx, `${tmp} = load double, ptr ${g}, align 8`);
          return tmp;
        }
        if (sim?.origen === 'nativa') {
          const cl1 = this.nuevoTemp(ctx, 'ncl');
          const cl2 = this.nuevoTemp(ctx, 'ncl');
          this.emitir(ctx, `${cl1} = insertvalue %l.Clausura undef, ptr @l.nat.${sim.nombre}, 0`);
          this.emitir(ctx, `${cl2} = insertvalue %l.Clausura ${cl1}, ptr null, 1`);
          return cl2;
        }
        const fnGlobal = this.funcionesGlobales.get(uso.simboloId);
        if (fnGlobal !== undefined) {
          const cl1 = this.nuevoTemp(ctx, 'fcl');
          const cl2 = this.nuevoTemp(ctx, 'fcl');
          this.emitir(ctx, `${cl1} = insertvalue %l.Clausura undef, ptr ${fnGlobal.nombreThunk}, 0`);
          this.emitir(ctx, `${cl2} = insertvalue %l.Clausura ${cl1}, ptr null, 1`);
          return cl2;
        }
        const gNombre = this.nombresGlobales.get(uso.simboloId);
        if (gNombre !== undefined) {
          return this.cargarDeMemoria(ctx, gNombre, tipo);
        }
        return '0';
      }
      case 'unaria': {
        const val = this.compilarExpresion(ctx, expr.operando);
        const pos = expr.tramoOperador.inicio;
        if (expr.operador === 'no') {
          const r = this.nuevoTemp(ctx, 'no');
          this.emitir(ctx, `${r} = xor i1 ${val}, true`);
          return r;
        }
        const tipoOp = this.analisis.tipos.tiposPorNodo.get(expr.operando.id) ?? TIPO_ENT;
        if (esTipoPrimitivo(tipoOp, 'Num')) {
          const r = this.nuevoTemp(ctx, 'fneg');
          this.emitir(ctx, `${r} = fneg double ${val}`);
          this.registrarPaso('aritmética de Num', '-x', pos, [`${r} = fneg double ${val}`]);
          return r;
        }
        // -Ent: comprueba INT64_MIN
        const esMin = this.nuevoTemp(ctx, 'min');
        const errLbl = this.nuevoBloque(ctx, 'err.neg');
        const okLbl = this.nuevoBloque(ctx, 'ok.neg');
        this.emitir(ctx, `${esMin} = icmp eq i64 ${val}, -9223372036854775808`);
        this.terminar(ctx, `br i1 ${esMin}, label %${errLbl}, label %${okLbl}`);
        this.abrirBloque(ctx, errLbl);
        this.emitir(ctx, `call void @l_error(i32 1, i32 ${pos.linea}, i32 ${pos.columna})`);
        this.terminar(ctx, 'unreachable');
        this.abrirBloque(ctx, okLbl);
        const r = this.nuevoTemp(ctx, 'neg');
        this.emitir(ctx, `${r} = sub i64 0, ${val}`);
        return r;
      }
      case 'binaria':
        return this.compilarBinaria(ctx, expr);
      case 'llamada':
        return this.compilarLlamada(ctx, expr);
      case 'campo': {
        const obj = this.compilarExpresion(ctx, expr.objeto);
        const tObj = this.analisis.tipos.tiposPorNodo.get(expr.objeto.id);
        if (tObj?.clase !== 'estructura') return '0';
        const idx = tObj.campos.findIndex((c) => c.nombre === expr.campo);
        const campo = tObj.campos[idx];
        if (campo === undefined) return '0';
        const gep = this.nuevoTemp(ctx, 'campo');
        this.emitir(
          ctx,
          `${gep} = getelementptr inbounds ${nombreTipoEstructura(tObj)}, ptr ${obj}, i32 0, i32 ${idx}`,
        );
        return this.cargarDeMemoria(ctx, gep, campo.tipo);
      }
      case 'literal-estructura': {
        const est = this.analisis.tipos.estructuras.get(expr.nombre);
        if (est === undefined) return 'null';
        // Evalúa los campos en el orden exacto en que están escritos en el código fuente.
        const evaluados = expr.campos.map((c) => ({
          nombre: c.nombre,
          valor: this.compilarExpresion(ctx, c.valor),
        }));
        const ptr = this.reservarEstructura(ctx, est);
        const nombreEst = nombreTipoEstructura(est);
        for (const ev of evaluados) {
          const idx = est.campos.findIndex((c) => c.nombre === ev.nombre);
          const decl = est.campos[idx];
          if (decl === undefined) continue;
          const gep = this.nuevoTemp(ctx, 'ini');
          this.emitir(ctx, `${gep} = getelementptr inbounds ${nombreEst}, ptr ${ptr}, i32 0, i32 ${idx}`);
          this.almacenarEnMemoria(ctx, ev.valor, gep, decl.tipo);
        }
        this.registrarPaso('estructura', `${est.nombre} {…}`, expr.tramo.inicio, [
          `${ptr} = call ptr @l_reserva(...) ; ${nombreEst}`,
        ]);
        return ptr;
      }
      case 'con': {
        const base = this.compilarExpresion(ctx, expr.base);
        const tBase = this.analisis.tipos.tiposPorNodo.get(expr.base.id);
        if (tBase?.clase !== 'estructura') return base;
        const evaluados = expr.campos.map((c) => ({
          nombre: c.nombre,
          valor: this.compilarExpresion(ctx, c.valor),
        }));
        const nombreEst = nombreTipoEstructura(tBase);
        const tam = this.tamanoEstructuraLlvm(ctx, nombreEst);
        const copia = this.nuevoTemp(ctx, 'copia');
        this.emitir(ctx, `${copia} = call ptr @l_reserva(i64 ${tam}, i64 8)`);
        if (tBase.campos.length > 0) {
          this.emitir(
            ctx,
            `call void @llvm.memcpy.p0.p0.i64(ptr ${copia}, ptr ${base}, i64 ${tam}, i1 false)`,
          );
        }
        for (const ev of evaluados) {
          const idx = tBase.campos.findIndex((c) => c.nombre === ev.nombre);
          const decl = tBase.campos[idx];
          if (decl === undefined) continue;
          const gep = this.nuevoTemp(ctx, 'upd');
          this.emitir(ctx, `${gep} = getelementptr inbounds ${nombreEst}, ptr ${copia}, i32 0, i32 ${idx}`);
          this.almacenarEnMemoria(ctx, ev.valor, gep, decl.tipo);
        }
        return copia;
      }
      case 'funcion-anonima': {
        const desc = this.analisis.resolucion.funciones.get(expr.id);
        const tipoFn = this.analisis.tipos.tiposPorNodo.get(expr.id);
        const retorno = tipoFn?.clase === 'funcion' ? tipoFn.retorno : TIPO_NADA;
        const nombreFn = `@l.an.${expr.id}`;
        this.emitirFuncionDefinicion(
          expr.id,
          nombreFn,
          expr.parametros,
          retorno,
          expr.cuerpo,
          true,
          expr.tramo.inicio,
        );
        const capturas = desc?.capturas ?? [];
        let envPtr = 'null';
        if (capturas.length > 0) {
          envPtr = this.nuevoTemp(ctx, 'env');
          this.emitir(ctx, `${envPtr} = call ptr @l_reserva(i64 ${capturas.length * 8}, i64 8)`);
          for (let i = 0; i < capturas.length; i += 1) {
            const cap = capturas[i];
            if (cap === undefined) continue;
            let celdaPtr = 'null';
            if (cap.esLocal) {
              const slot = ctx.localesAlojados.get(cap.simboloId);
              if (slot !== undefined) {
                celdaPtr = this.nuevoTemp(ctx, 'ccap');
                this.emitir(ctx, `${celdaPtr} = load ptr, ptr ${slot.ptr}, align 8`);
              }
            } else {
              const gepExt = this.nuevoTemp(ctx, 'cext');
              celdaPtr = this.nuevoTemp(ctx, 'ccap');
              this.emitir(ctx, `${gepExt} = getelementptr ptr, ptr %l.env, i64 ${cap.indice}`);
              this.emitir(ctx, `${celdaPtr} = load ptr, ptr ${gepExt}, align 8`);
            }
            const gepEnv = this.nuevoTemp(ctx, 'egep');
            this.emitir(ctx, `${gepEnv} = getelementptr ptr, ptr ${envPtr}, i64 ${i}`);
            this.emitir(ctx, `store ptr ${celdaPtr}, ptr ${gepEnv}, align 8`);
          }
        }
        const cl1 = this.nuevoTemp(ctx, 'cl');
        const cl2 = this.nuevoTemp(ctx, 'cl');
        this.emitir(ctx, `${cl1} = insertvalue %l.Clausura undef, ptr ${nombreFn}, 0`);
        this.emitir(ctx, `${cl2} = insertvalue %l.Clausura ${cl1}, ptr ${envPtr}, 1`);
        this.registrarPaso('función', `clausura #${expr.id}`, expr.tramo.inicio, [
          `${cl1} = insertvalue %l.Clausura undef, ptr ${nombreFn}, 0`,
          `${cl2} = insertvalue %l.Clausura ${cl1}, ptr ${envPtr}, 1`,
        ]);
        return cl2;
      }
    }
  }

  private tamanoEstructuraLlvm(ctx: ContextoFuncionLlvm, nombreEst: string): string {
    const pTam = this.nuevoTemp(ctx, 'szp');
    const tam = this.nuevoTemp(ctx, 'sz');
    this.emitir(ctx, `${pTam} = getelementptr ${nombreEst}, ptr null, i32 1`);
    this.emitir(ctx, `${tam} = ptrtoint ptr ${pTam} to i64`);
    return tam;
  }

  private reservarEstructura(ctx: ContextoFuncionLlvm, est: TipoDeEstructura): string {
    const nombreEst = nombreTipoEstructura(est);
    const tam = this.tamanoEstructuraLlvm(ctx, nombreEst);
    const ptr = this.nuevoTemp(ctx, 'est');
    this.emitir(ctx, `${ptr} = call ptr @l_reserva(i64 ${tam}, i64 8)`);
    return ptr;
  }

  private compilarBinaria(
    ctx: ContextoFuncionLlvm,
    expr: Extract<Expresion, { readonly clase: 'binaria' }>,
  ): string {
    const op = expr.operador;
    const pos = expr.tramoOperador.inicio;

    if (op === 'y') {
      const izq = this.compilarExpresion(ctx, expr.izquierdo);
      const bloqueIzq = ctx.bloqueActual;
      const lblDer = this.nuevoBloque(ctx, 'y.der');
      const lblFin = this.nuevoBloque(ctx, 'y.fin');
      this.terminar(ctx, `br i1 ${izq}, label %${lblDer}, label %${lblFin}`);
      this.abrirBloque(ctx, lblDer);
      const der = this.compilarExpresion(ctx, expr.derecho);
      const bloqueDer = ctx.bloqueActual;
      this.terminar(ctx, `br label %${lblFin}`);
      this.abrirBloque(ctx, lblFin);
      const res = this.nuevoTemp(ctx, 'y');
      const phi = `${res} = phi i1 [ false, %${bloqueIzq} ], [ ${der}, %${bloqueDer} ]`;
      this.emitir(ctx, phi);
      this.registrarPaso('y, o', 'cortocircuito y', pos, [phi]);
      return res;
    }

    if (op === 'o') {
      const izq = this.compilarExpresion(ctx, expr.izquierdo);
      const bloqueIzq = ctx.bloqueActual;
      const lblDer = this.nuevoBloque(ctx, 'o.der');
      const lblFin = this.nuevoBloque(ctx, 'o.fin');
      this.terminar(ctx, `br i1 ${izq}, label %${lblFin}, label %${lblDer}`);
      this.abrirBloque(ctx, lblDer);
      const der = this.compilarExpresion(ctx, expr.derecho);
      const bloqueDer = ctx.bloqueActual;
      this.terminar(ctx, `br label %${lblFin}`);
      this.abrirBloque(ctx, lblFin);
      const res = this.nuevoTemp(ctx, 'o');
      const phi = `${res} = phi i1 [ true, %${bloqueIzq} ], [ ${der}, %${bloqueDer} ]`;
      this.emitir(ctx, phi);
      this.registrarPaso('y, o', 'cortocircuito o', pos, [phi]);
      return res;
    }

    const izq = this.compilarExpresion(ctx, expr.izquierdo);
    const der = this.compilarExpresion(ctx, expr.derecho);
    const tIzq = this.analisis.tipos.tiposPorNodo.get(expr.izquierdo.id) ?? TIPO_ENT;

    if (op === '++') {
      const r = this.nuevoTemp(ctx, 'une');
      this.emitir(ctx, `${r} = call ptr @l_texto_une(ptr ${izq}, ptr ${der})`);
      return r;
    }

    if (esTipoPrimitivo(tIzq, 'Texto')) {
      const eq = this.nuevoTemp(ctx, 'teq');
      this.emitir(ctx, `${eq} = call i1 @l_texto_igual(ptr ${izq}, ptr ${der})`);
      if (op === '==') return eq;
      const neq = this.nuevoTemp(ctx, 'tne');
      this.emitir(ctx, `${neq} = xor i1 ${eq}, true`);
      return neq;
    }

    if (esTipoPrimitivo(tIzq, 'Bool')) {
      const r = this.nuevoTemp(ctx, 'bcmp');
      this.emitir(ctx, `${r} = icmp ${op === '==' ? 'eq' : 'ne'} i1 ${izq}, ${der}`);
      return r;
    }

    if (esTipoPrimitivo(tIzq, 'Num')) {
      const r = this.nuevoTemp(ctx, 'num');
      switch (op) {
        case '+':
          this.emitir(ctx, `${r} = fadd double ${izq}, ${der}`);
          this.registrarPaso('aritmética de Num', '+', pos, [`${r} = fadd double ${izq}, ${der}`]);
          return r;
        case '-':
          this.emitir(ctx, `${r} = fsub double ${izq}, ${der}`);
          this.registrarPaso('aritmética de Num', '-', pos, [`${r} = fsub double ${izq}, ${der}`]);
          return r;
        case '*':
          this.emitir(ctx, `${r} = fmul double ${izq}, ${der}`);
          this.registrarPaso('aritmética de Num', '*', pos, [`${r} = fmul double ${izq}, ${der}`]);
          return r;
        case '/':
          this.emitir(ctx, `${r} = fdiv double ${izq}, ${der}`);
          this.registrarPaso('aritmética de Num', '/', pos, [`${r} = fdiv double ${izq}, ${der}`]);
          return r;
        case '%':
          this.emitir(ctx, `${r} = frem double ${izq}, ${der}`);
          this.registrarPaso('aritmética de Num', '%', pos, [`${r} = frem double ${izq}, ${der}`]);
          return r;
        case '==':
          this.emitir(ctx, `${r} = fcmp oeq double ${izq}, ${der}`);
          return r;
        case '!=':
          this.emitir(ctx, `${r} = fcmp une double ${izq}, ${der}`);
          return r;
        case '<':
          this.emitir(ctx, `${r} = fcmp olt double ${izq}, ${der}`);
          return r;
        case '<=':
          this.emitir(ctx, `${r} = fcmp ole double ${izq}, ${der}`);
          return r;
        case '>':
          this.emitir(ctx, `${r} = fcmp ogt double ${izq}, ${der}`);
          return r;
        case '>=':
          this.emitir(ctx, `${r} = fcmp oge double ${izq}, ${der}`);
          return r;
      }
    }

    // Operaciones de Ent
    if (op === '+' || op === '-' || op === '*') {
      const intr =
        op === '+'
          ? '@llvm.sadd.with.overflow.i64'
          : op === '-'
            ? '@llvm.ssub.with.overflow.i64'
            : '@llvm.smul.with.overflow.i64';
      const par = this.nuevoTemp(ctx, 'ovp');
      const res = this.nuevoTemp(ctx, 'ent');
      const ov = this.nuevoTemp(ctx, 'ov');
      const errLbl = this.nuevoBloque(ctx, 'err.ov');
      const okLbl = this.nuevoBloque(ctx, 'ok.ov');
      const ins = [
        `${par} = call { i64, i1 } ${intr}(i64 ${izq}, i64 ${der})`,
        `${res} = extractvalue { i64, i1 } ${par}, 0`,
        `${ov} = extractvalue { i64, i1 } ${par}, 1`,
      ];
      for (const i of ins) this.emitir(ctx, i);
      this.terminar(ctx, `br i1 ${ov}, label %${errLbl}, label %${okLbl}`);
      this.abrirBloque(ctx, errLbl);
      this.emitir(ctx, `call void @l_error(i32 1, i32 ${pos.linea}, i32 ${pos.columna})`);
      this.terminar(ctx, 'unreachable');
      this.abrirBloque(ctx, okLbl);
      this.registrarPaso('+ - * de Ent', op, pos, ins);
      return res;
    }

    if (op === '/' || op === '%') {
      const esCero = this.nuevoTemp(ctx, 'div0');
      const errCero = this.nuevoBloque(ctx, 'err.div0');
      const noCero = this.nuevoBloque(ctx, 'ok.div0');
      this.emitir(ctx, `${esCero} = icmp eq i64 ${der}, 0`);
      this.terminar(ctx, `br i1 ${esCero}, label %${errCero}, label %${noCero}`);
      this.abrirBloque(ctx, errCero);
      this.emitir(ctx, `call void @l_error(i32 2, i32 ${pos.linea}, i32 ${pos.columna})`);
      this.terminar(ctx, 'unreachable');

      this.abrirBloque(ctx, noCero);
      const esMin = this.nuevoTemp(ctx, 'esmin');
      const esMenos1 = this.nuevoTemp(ctx, 'esm1');
      const casoMin = this.nuevoTemp(ctx, 'cmin');
      this.emitir(ctx, `${esMin} = icmp eq i64 ${izq}, -9223372036854775808`);
      this.emitir(ctx, `${esMenos1} = icmp eq i64 ${der}, -1`);
      this.emitir(ctx, `${casoMin} = and i1 ${esMin}, ${esMenos1}`);

      if (op === '/') {
        const errMin = this.nuevoBloque(ctx, 'err.divmin');
        const okDiv = this.nuevoBloque(ctx, 'ok.div');
        this.terminar(ctx, `br i1 ${casoMin}, label %${errMin}, label %${okDiv}`);
        this.abrirBloque(ctx, errMin);
        this.emitir(ctx, `call void @l_error(i32 1, i32 ${pos.linea}, i32 ${pos.columna})`);
        this.terminar(ctx, 'unreachable');
        this.abrirBloque(ctx, okDiv);
        const r = this.nuevoTemp(ctx, 'sdiv');
        this.emitir(ctx, `${r} = sdiv i64 ${izq}, ${der}`);
        this.registrarPaso('/ y % de Ent', '/', pos, [`${r} = sdiv i64 ${izq}, ${der}`]);
        return r;
      }

      const lblNorm = this.nuevoBloque(ctx, 'mod.norm');
      const lblFin = this.nuevoBloque(ctx, 'mod.fin');
      const blqAntes = ctx.bloqueActual;
      this.terminar(ctx, `br i1 ${casoMin}, label %${lblFin}, label %${lblNorm}`);
      this.abrirBloque(ctx, lblNorm);
      const rem = this.nuevoTemp(ctx, 'srem');
      this.emitir(ctx, `${rem} = srem i64 ${izq}, ${der}`);
      this.terminar(ctx, `br label %${lblFin}`);
      this.abrirBloque(ctx, lblFin);
      const r = this.nuevoTemp(ctx, 'mod');
      this.emitir(ctx, `${r} = phi i64 [ 0, %${blqAntes} ], [ ${rem}, %${lblNorm} ]`);
      this.registrarPaso('/ y % de Ent', '%', pos, [`${rem} = srem i64 ${izq}, ${der}`]);
      return r;
    }

    const r = this.nuevoTemp(ctx, 'icmp');
    const pred =
      op === '=='
        ? 'eq'
        : op === '!='
          ? 'ne'
          : op === '<'
            ? 'slt'
            : op === '<='
              ? 'sle'
              : op === '>'
                ? 'sgt'
                : 'sge';
    this.emitir(ctx, `${r} = icmp ${pred} i64 ${izq}, ${der}`);
    return r;
  }

  private compilarLlamada(
    ctx: ContextoFuncionLlvm,
    expr: Extract<Expresion, { readonly clase: 'llamada' }>,
  ): string {
    const pos = expr.tramo.inicio;
    const nativa = this.analisis.tipos.nativasPorLlamada.get(expr.id);
    if (nativa !== undefined) {
      const args = expr.argumentos.map((a) => this.compilarExpresion(ctx, a));
      return this.emitirLlamadaNativa(ctx, nativa, args, pos);
    }

    // Llamada directa a función global conocida: gasta presupuesto en el punto de llamada sin thunk.
    if (expr.funcion.clase === 'identificador') {
      const uso = this.analisis.resolucion.usos.get(expr.funcion.id);
      if (uso?.clase === 'simbolo') {
        const fnGlobal = this.funcionesGlobales.get(uso.simboloId);
        if (fnGlobal !== undefined) {
          const args = expr.argumentos.map((a) => this.compilarExpresion(ctx, a));
          this.emitirGastar(ctx, String(pos.linea), String(pos.columna), pos);
          const argsForm = [
            'ptr null',
            ...args.map((a, i) => `${tipoLlvmValor(fnGlobal.tipo.parametros[i] ?? TIPO_ENT)} ${a}`),
          ];
          const retTipo = tipoLlvmValor(fnGlobal.tipo.retorno);
          if (retTipo === 'void') {
            this.emitir(ctx, `call void ${fnGlobal.nombreLlvm}(${argsForm.join(', ')})`);
            return '';
          }
          const r = this.nuevoTemp(ctx, 'call');
          this.emitir(ctx, `${r} = call ${retTipo} ${fnGlobal.nombreLlvm}(${argsForm.join(', ')})`);
          return r;
        }
      }
    }

    // Llamada indirecta a clausura o nativa de primer orden.
    const clausura = this.compilarExpresion(ctx, expr.funcion);
    const args = expr.argumentos.map((a) => this.compilarExpresion(ctx, a));
    const tipoFn = this.analisis.tipos.tiposPorNodo.get(expr.funcion.id);
    const params = tipoFn?.clase === 'funcion' ? tipoFn.parametros : [];
    const retorno = tipoFn?.clase === 'funcion' ? tipoFn.retorno : TIPO_NADA;

    this.emitir(ctx, `store i32 ${pos.linea}, ptr @l.llamada_linea, align 4`);
    this.emitir(ctx, `store i32 ${pos.columna}, ptr @l.llamada_columna, align 4`);
    const fptr = this.nuevoTemp(ctx, 'fptr');
    const env = this.nuevoTemp(ctx, 'env');
    this.emitir(ctx, `${fptr} = extractvalue %l.Clausura ${clausura}, 0`);
    this.emitir(ctx, `${env} = extractvalue %l.Clausura ${clausura}, 1`);
    const argsForm = [`ptr ${env}`, ...args.map((a, i) => `${tipoLlvmValor(params[i] ?? TIPO_ENT)} ${a}`)];
    const retTipo = tipoLlvmValor(retorno);
    if (retTipo === 'void') {
      this.emitir(ctx, `call void ${fptr}(${argsForm.join(', ')})`);
      return '';
    }
    const r = this.nuevoTemp(ctx, 'icall');
    this.emitir(ctx, `${r} = call ${retTipo} ${fptr}(${argsForm.join(', ')})`);
    return r;
  }

  private emitirLlamadaNativa(
    ctx: ContextoFuncionLlvm,
    id: IdNativaResuelta,
    args: readonly string[],
    pos: Posicion,
  ): string {
    const a0 = args[0] ?? '0';
    const a1 = args[1] ?? '0';
    switch (id) {
      case 'escribe':
        this.emitir(ctx, `call void @l_escribe(ptr ${a0})`);
        return '';
      case 'texto_e': {
        const r = this.nuevoTemp(ctx, 'tx');
        this.emitir(ctx, `${r} = call ptr @l_texto_e(i64 ${a0})`);
        return r;
      }
      case 'texto_n': {
        const r = this.nuevoTemp(ctx, 'tx');
        this.emitir(ctx, `${r} = call ptr @l_texto_n(double ${a0})`);
        return r;
      }
      case 'texto_b': {
        const ext = this.nuevoTemp(ctx, 'bext');
        const r = this.nuevoTemp(ctx, 'tx');
        this.emitir(ctx, `${ext} = zext i1 ${a0} to i32`);
        this.emitir(ctx, `${r} = call ptr @l_texto_b(i32 ${ext})`);
        return r;
      }
      case 'texto_t':
        return a0;
      case 'raiz': {
        const r = this.nuevoTemp(ctx, 'sqrt');
        this.emitir(ctx, `${r} = call double @llvm.sqrt.f64(double ${a0})`);
        this.registrarPaso('raiz, suelo', 'raiz', pos, [`${r} = call double @llvm.sqrt.f64(double ${a0})`]);
        return r;
      }
      case 'suelo': {
        const r = this.nuevoTemp(ctx, 'floor');
        this.emitir(ctx, `${r} = call double @llvm.floor.f64(double ${a0})`);
        this.registrarPaso('raiz, suelo', 'suelo', pos, [`${r} = call double @llvm.floor.f64(double ${a0})`]);
        return r;
      }
      case 'num': {
        const r = this.nuevoTemp(ctx, 'sitofp');
        this.emitir(ctx, `${r} = sitofp i64 ${a0} to double`);
        return r;
      }
      case 'ent': {
        const r = this.nuevoTemp(ctx, 'ent');
        this.emitir(ctx, `${r} = call i64 @l_ent_de_num(double ${a0}, i32 ${pos.linea}, i32 ${pos.columna})`);
        return r;
      }
      case 'abs_e': {
        const esMin = this.nuevoTemp(ctx, 'amin');
        const errLbl = this.nuevoBloque(ctx, 'err.abs');
        const okLbl = this.nuevoBloque(ctx, 'ok.abs');
        this.emitir(ctx, `${esMin} = icmp eq i64 ${a0}, -9223372036854775808`);
        this.terminar(ctx, `br i1 ${esMin}, label %${errLbl}, label %${okLbl}`);
        this.abrirBloque(ctx, errLbl);
        this.emitir(ctx, `call void @l_error(i32 1, i32 ${pos.linea}, i32 ${pos.columna})`);
        this.terminar(ctx, 'unreachable');
        this.abrirBloque(ctx, okLbl);
        const esNeg = this.nuevoTemp(ctx, 'aneg');
        const neg = this.nuevoTemp(ctx, 'neg');
        const r = this.nuevoTemp(ctx, 'abs');
        this.emitir(ctx, `${esNeg} = icmp slt i64 ${a0}, 0`);
        this.emitir(ctx, `${neg} = sub i64 0, ${a0}`);
        this.emitir(ctx, `${r} = select i1 ${esNeg}, i64 ${neg}, i64 ${a0}`);
        return r;
      }
      case 'abs_n': {
        const r = this.nuevoTemp(ctx, 'fabs');
        this.emitir(ctx, `${r} = call double @llvm.fabs.f64(double ${a0})`);
        return r;
      }
      case 'min_e': {
        const c = this.nuevoTemp(ctx, 'cmp');
        const r = this.nuevoTemp(ctx, 'min');
        this.emitir(ctx, `${c} = icmp slt i64 ${a0}, ${a1}`);
        this.emitir(ctx, `${r} = select i1 ${c}, i64 ${a0}, i64 ${a1}`);
        return r;
      }
      case 'min_n': {
        const r = this.nuevoTemp(ctx, 'minn');
        this.emitir(ctx, `${r} = call double @l_min_num(double ${a0}, double ${a1})`);
        return r;
      }
      case 'max_e': {
        const c = this.nuevoTemp(ctx, 'cmp');
        const r = this.nuevoTemp(ctx, 'max');
        this.emitir(ctx, `${c} = icmp sgt i64 ${a0}, ${a1}`);
        this.emitir(ctx, `${r} = select i1 ${c}, i64 ${a0}, i64 ${a1}`);
        return r;
      }
      case 'max_n': {
        const r = this.nuevoTemp(ctx, 'maxn');
        this.emitir(ctx, `${r} = call double @l_max_num(double ${a0}, double ${a1})`);
        return r;
      }
    }
  }

  private emitirFuncionDefinicion(
    nodoId: number,
    nombreLlvm: string,
    parametros: readonly Parametro[],
    retorno: TipoDeL,
    cuerpo: Bloque,
    cobrarEnPrologo: boolean,
    posInicio: Posicion,
  ): void {
    const ctx: ContextoFuncionLlvm = {
      nombre: nombreLlvm,
      retorno,
      allocas: [],
      cuerpo: [],
      localesAlojados: new Map(),
      bloqueActual: 'entry',
      bloqueTerminado: false,
      contadorTemp: 0,
      contadorBloque: 0,
    };

    const idsParams = this.analisis.resolucion.simbolosDeParametros.get(nodoId) ?? [];
    const paramsFirma = ['ptr %l.env'];
    const paramsInfo: { readonly simId: number; readonly nombreArg: string; readonly tipo: TipoDeL }[] = [];
    for (let i = 0; i < parametros.length; i += 1) {
      const p = parametros[i];
      const simId = idsParams[i];
      if (p === undefined || simId === undefined) continue;
      const tipo = this.analisis.tipos.tiposPorSimbolo.get(simId) ?? TIPO_ENT;
      const nombreArg = `%arg.${i}`;
      paramsFirma.push(`${tipoLlvmValor(tipo)} ${nombreArg}`);
      paramsInfo.push({ simId, nombreArg, tipo });
    }

    if (cobrarEnPrologo) {
      this.emitirGastarDesdeGlobalesLlamada(ctx, posInicio);
    }

    for (const p of paramsInfo) {
      this.inicializarVariableLocal(ctx, p.simId, p.nombreArg, p.tipo);
    }

    this.compilarBloque(ctx, cuerpo);
    if (!ctx.bloqueTerminado) {
      if (esTipoPrimitivo(retorno, 'Nada')) this.terminar(ctx, 'ret void');
      else this.terminar(ctx, 'unreachable');
    }

    const cabecera = `define internal ${tipoLlvmValor(retorno)} ${nombreLlvm}(${paramsFirma.join(', ')}) {`;
    const lineas = [cabecera, 'entry:', ...ctx.allocas, ...ctx.cuerpo, '}'];
    this.definicionesFunciones.push(lineas.join('\n'));
  }

  private emitirThunkGlobal(info: InfoFnGlobal): void {
    const paramsFirma = ['ptr %l.env', ...info.tipo.parametros.map((p, i) => `${tipoLlvmValor(p)} %a.${i}`)];
    const argsCall = ['ptr null', ...info.tipo.parametros.map((p, i) => `${tipoLlvmValor(p)} %a.${i}`)];
    const retTipo = tipoLlvmValor(info.tipo.retorno);
    const ctx: ContextoFuncionLlvm = {
      nombre: info.nombreThunk,
      retorno: info.tipo.retorno,
      allocas: [],
      cuerpo: [],
      localesAlojados: new Map(),
      bloqueActual: 'entry',
      bloqueTerminado: false,
      contadorTemp: 0,
      contadorBloque: 0,
    };
    this.emitirGastarDesdeGlobalesLlamada(ctx, {
      linea: info.linea,
      columna: info.columna,
      desplazamiento: 0,
    });
    if (retTipo === 'void') {
      this.emitir(ctx, `call void ${info.nombreLlvm}(${argsCall.join(', ')})`);
      this.terminar(ctx, 'ret void');
    } else {
      const r = this.nuevoTemp(ctx, 'r');
      this.emitir(ctx, `${r} = call ${retTipo} ${info.nombreLlvm}(${argsCall.join(', ')})`);
      this.terminar(ctx, `ret ${retTipo} ${r}`);
    }
    this.definicionesFunciones.push(
      [
        `define internal ${retTipo} ${info.nombreThunk}(${paramsFirma.join(', ')}) {`,
        'entry:',
        ...ctx.cuerpo,
        '}',
      ].join('\n'),
    );
  }

  private emitirWrappersNativas(): string {
    const wrappers: string[] = [];
    for (const n of NATIVAS_SIMPLES) {
      wrappers.push(wrapperDeNativaSimple(n));
    }
    return wrappers.join('\n\n');
  }

  emitirModulo(): ResultadoLlvm {
    const declaracionesTipos: string[] = ['%l.Texto = type { ptr, i64 }', '%l.Clausura = type { ptr, ptr }'];
    for (const est of [...this.analisis.tipos.estructurasPorId.values()].sort(
      (a, b) => a.idEstructura - b.idEstructura,
    )) {
      const campos = est.campos.map((c) => tipoLlvmMemoria(c.tipo)).join(', ');
      declaracionesTipos.push(`${nombreTipoEstructura(est)} = type { ${campos} }`);
    }

    // Contexto para `@l_iniciar()` que inicializa todos los `sea` globales con presupuesto propio.
    const ctxInit: ContextoFuncionLlvm = {
      nombre: '@l_iniciar',
      retorno: TIPO_NADA,
      allocas: [],
      cuerpo: [],
      localesAlojados: new Map(),
      bloqueActual: 'entry',
      bloqueTerminado: false,
      contadorTemp: 0,
      contadorBloque: 0,
    };

    for (const decl of this.analisis.programa.declaraciones) {
      if (decl.clase === 'estructura') continue;
      const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(decl.id);
      if (simId === undefined) continue;
      if (decl.clase === 'ligadura') {
        const tipo = this.analisis.tipos.tiposPorSimbolo.get(simId) ?? TIPO_ENT;
        const nombreG = `@l.g.${simId}.${sanearNombre(decl.nombre)}`;
        this.nombresGlobales.set(simId, nombreG);
        this.declaracionesGlobales.push(
          `${nombreG} = internal global ${tipoLlvmMemoria(tipo)} zeroinitializer, align ${alineacionDe(tipo)}`,
        );
        this.emitir(ctxInit, 'call void @l_reiniciar_presupuesto()');
        const val = this.compilarExpresion(ctxInit, decl.valor);
        this.almacenarEnMemoria(ctxInit, val, nombreG, tipo);
      } else {
        this.compilarDeclaracionFuncion(decl, simId);
      }
    }
    if (!ctxInit.bloqueTerminado) this.terminar(ctxInit, 'ret void');

    const iniciarFn = [
      'define void @l_iniciar() {',
      'entry:',
      ...ctxInit.allocas,
      ...ctxInit.cuerpo,
      '}',
    ].join('\n');

    const tienePrincipal = this.principalInfo !== null;
    const tienePrincipalFn = `define i32 @l_tiene_principal() {\nentry:\n  ret i32 ${tienePrincipal ? 1 : 0}\n}`;
    const principalFn = this.emitirPrincipalExportada();
    const reglasFns = this.emitirReglasExportadas();

    const cabecera = [
      '; Módulo LLVM IR generado desde L',
      ...declaracionesTipos,
      '',
      '@l.presupuesto = external global i64',
      '@l.llamada_linea = external global i32',
      '@l.llamada_columna = external global i32',
      '@l.RADIO = external global double',
      '@l.LADO = external global double',
      '',
      'declare void @l_error(i32, i32, i32) noreturn',
      'declare void @l_reiniciar_presupuesto()',
      'declare ptr @l_reserva(i64, i64)',
      'declare void @l_escribe(ptr)',
      'declare ptr @l_texto_e(i64)',
      'declare ptr @l_texto_n(double)',
      'declare ptr @l_texto_b(i32)',
      'declare ptr @l_texto_une(ptr, ptr)',
      'declare i1 @l_texto_igual(ptr, ptr)',
      'declare i64 @l_ent_de_num(double, i32, i32)',
      'declare double @l_min_num(double, double)',
      'declare double @l_max_num(double, double)',
      'declare { i64, i1 } @llvm.sadd.with.overflow.i64(i64, i64)',
      'declare { i64, i1 } @llvm.ssub.with.overflow.i64(i64, i64)',
      'declare { i64, i1 } @llvm.smul.with.overflow.i64(i64, i64)',
      'declare double @llvm.sqrt.f64(double)',
      'declare double @llvm.floor.f64(double)',
      'declare double @llvm.fabs.f64(double)',
      'declare void @llvm.memcpy.p0.p0.i64(ptr, ptr, i64, i1)',
    ].join('\n');

    const bloques = [
      cabecera,
      ...this.constantesTexto,
      ...this.declaracionesGlobales,
      this.emitirWrappersNativas(),
      ...this.definicionesFunciones,
      iniciarFn,
      tienePrincipalFn,
      principalFn,
      reglasFns,
    ].filter((b) => b.length > 0);

    return {
      ir: `${bloques.join('\n\n')}\n`,
      pasos: this.pasos,
      nombresReglas: this.reglasOrdenadas.map((r) => r.nombreOriginal),
      tienePrincipal,
    };
  }

  private compilarDeclaracionFuncion(decl: DeclaracionFuncion | DeclaracionRegla, simId: number): void {
    const tipo = this.analisis.tipos.tiposPorSimbolo.get(simId);
    const tipoFn: Extract<TipoDeL, { readonly clase: 'funcion' }> =
      tipo?.clase === 'funcion' ? tipo : { clase: 'funcion', parametros: [], retorno: TIPO_NADA };
    const prefijo = decl.clase === 'regla' ? 'regla' : 'fn';
    const sufijo = `${simId}.${sanearNombre(decl.nombre)}`;
    const info: InfoFnGlobal = {
      simboloId: simId,
      nombreLlvm: `@l.${prefijo}.${sufijo}`,
      nombreThunk: `@l.cl.${sufijo}`,
      tipo: tipoFn,
      esRegla: decl.clase === 'regla',
      nombreOriginal: decl.nombre,
      linea: decl.tramo.inicio.linea,
      columna: decl.tramo.inicio.columna,
    };
    this.emitirFuncionDefinicion(
      decl.id,
      info.nombreLlvm,
      decl.parametros,
      tipoFn.retorno,
      decl.cuerpo,
      false,
      decl.tramo.inicio,
    );
    this.emitirThunkGlobal(info);
    this.funcionesGlobales.set(simId, info);
    if (decl.clase === 'regla') this.reglasOrdenadas.push(info);
    if (decl.clase === 'funcion' && decl.nombre === 'principal' && tipoFn.parametros.length === 0) {
      this.principalInfo = info;
    }
  }

  private emitirPrincipalExportada(): string {
    if (this.principalInfo === null) {
      return 'define void @l_principal() {\nentry:\n  ret void\n}';
    }
    const info = this.principalInfo;
    const ctx: ContextoFuncionLlvm = {
      nombre: '@l_principal',
      retorno: TIPO_NADA,
      allocas: [],
      cuerpo: [],
      localesAlojados: new Map(),
      bloqueActual: 'entry',
      bloqueTerminado: false,
      contadorTemp: 0,
      contadorBloque: 0,
    };
    this.emitirGastar(ctx, String(info.linea), String(info.columna), {
      linea: info.linea,
      columna: info.columna,
      desplazamiento: 0,
    });
    const retTipo = tipoLlvmValor(info.tipo.retorno);
    if (retTipo === 'void') {
      this.emitir(ctx, `call void ${info.nombreLlvm}(ptr null)`);
    } else {
      const descarte = this.nuevoTemp(ctx, 'ign');
      this.emitir(ctx, `${descarte} = call ${retTipo} ${info.nombreLlvm}(ptr null)`);
    }
    this.terminar(ctx, 'ret void');
    return ['define void @l_principal() {', 'entry:', ...ctx.cuerpo, '}'].join('\n');
  }

  private emitirReglasExportadas(): string {
    const n = this.reglasOrdenadas.length;
    const partes: string[] = [`define i32 @l_num_reglas() {\nentry:\n  ret i32 ${n}\n}`];

    if (n === 0) {
      const vacia = this.constanteCadenaC('');
      partes.push(
        `define ptr @l_nombre_regla(i32 %idx) {\nentry:\n  ret ptr ${vacia}\n}`,
        'define i32 @l_linea_regla(i32 %idx) {\nentry:\n  ret i32 0\n}',
        'define i32 @l_columna_regla(i32 %idx) {\nentry:\n  ret i32 0\n}',
        'define ptr @l_aplicar_regla(i32 %idx, ptr %p, double %dt) {\nentry:\n  ret ptr %p\n}',
      );
      return partes.join('\n\n');
    }

    const casosNombre: string[] = [];
    const casosLinea: string[] = [];
    const casosCol: string[] = [];
    const casosAplica: string[] = [];
    const bloquesNombre: string[] = [];
    const bloquesLinea: string[] = [];
    const bloquesCol: string[] = [];
    const bloquesAplica: string[] = [];

    for (let i = 0; i < n; i += 1) {
      const r = this.reglasOrdenadas[i];
      if (r === undefined) continue;
      const cstr = this.constanteCadenaC(r.nombreOriginal);
      casosNombre.push(`    i32 ${i}, label %r.${i}`);
      bloquesNombre.push(`r.${i}:\n  ret ptr ${cstr}`);
      casosLinea.push(`    i32 ${i}, label %r.${i}`);
      bloquesLinea.push(`r.${i}:\n  ret i32 ${r.linea}`);
      casosCol.push(`    i32 ${i}, label %r.${i}`);
      bloquesCol.push(`r.${i}:\n  ret i32 ${r.columna}`);

      const ctx: ContextoFuncionLlvm = {
        nombre: `@l_aplicar_regla_${i}`,
        retorno: TIPO_ENT,
        allocas: [],
        cuerpo: [],
        localesAlojados: new Map(),
        bloqueActual: `r.${i}`,
        bloqueTerminado: false,
        contadorTemp: i * 100,
        contadorBloque: i * 100,
      };
      this.emitirGastar(ctx, String(r.linea), String(r.columna), {
        linea: r.linea,
        columna: r.columna,
        desplazamiento: 0,
      });
      const res = this.nuevoTemp(ctx, 'res');
      this.emitir(ctx, `${res} = call ptr ${r.nombreLlvm}(ptr null, ptr %p, double %dt)`);
      this.terminar(ctx, `ret ptr ${res}`);
      casosAplica.push(`    i32 ${i}, label %r.${i}`);
      bloquesAplica.push(`r.${i}:\n${ctx.cuerpo.join('\n')}`);
    }

    const vacia = this.constanteCadenaC('');
    partes.push(
      `define ptr @l_nombre_regla(i32 %idx) {\nentry:\n  switch i32 %idx, label %def [\n${casosNombre.join('\n')}\n  ]\n${bloquesNombre.join('\n')}\ndef:\n  ret ptr ${vacia}\n}`,
      `define i32 @l_linea_regla(i32 %idx) {\nentry:\n  switch i32 %idx, label %def [\n${casosLinea.join('\n')}\n  ]\n${bloquesLinea.join('\n')}\ndef:\n  ret i32 0\n}`,
      `define i32 @l_columna_regla(i32 %idx) {\nentry:\n  switch i32 %idx, label %def [\n${casosCol.join('\n')}\n  ]\n${bloquesCol.join('\n')}\ndef:\n  ret i32 0\n}`,
      `define ptr @l_aplicar_regla(i32 %idx, ptr %p, double %dt) {\nentry:\n  switch i32 %idx, label %def [\n${casosAplica.join('\n')}\n  ]\n${bloquesAplica.join('\n')}\ndef:\n  ret ptr %p\n}`,
    );
    return partes.join('\n\n');
  }
}

function wrapperDeNativaSimple(nombre: NombreNativaSimple): string {
  const firma = TIPOS_DE_NATIVAS_SIMPLES[nombre];
  const p0 = tipoLlvmValor(firma.parametros[0] ?? TIPO_TEXTO);
  const ret = tipoLlvmValor(firma.retorno);
  switch (nombre) {
    case 'escribe':
      return `define internal ${ret} @l.nat.escribe(ptr %l.env, ${p0} %x) {\nentry:\n  call void @l_escribe(ptr %x)\n  ret void\n}`;
    case 'raiz':
      return `define internal ${ret} @l.nat.raiz(ptr %l.env, ${p0} %x) {\nentry:\n  %r = call double @llvm.sqrt.f64(double %x)\n  ret double %r\n}`;
    case 'suelo':
      return `define internal ${ret} @l.nat.suelo(ptr %l.env, ${p0} %x) {\nentry:\n  %r = call double @llvm.floor.f64(double %x)\n  ret double %r\n}`;
    case 'num':
      return `define internal ${ret} @l.nat.num(ptr %l.env, ${p0} %x) {\nentry:\n  %r = sitofp i64 %x to double\n  ret double %r\n}`;
    case 'ent':
      return `define internal ${ret} @l.nat.ent(ptr %l.env, ${p0} %x) {\nentry:\n  %lin = load i32, ptr @l.llamada_linea, align 4\n  %col = load i32, ptr @l.llamada_columna, align 4\n  %r = call i64 @l_ent_de_num(double %x, i32 %lin, i32 %col)\n  ret i64 %r\n}`;
  }
}

export function emitirLlvm(analisis: ProgramaAnalizado): ResultadoLlvm {
  return new EmisorLlvm(analisis).emitirModulo();
}

/* -------------------------------------------------------------------------- */
/* Motor paso a paso (`ins-emisor-llvm-de-l`)                                 */
/* -------------------------------------------------------------------------- */

export interface ConfiguracionLlvm {
  readonly fuente: string;
}

export interface EstadoLlvm {
  readonly ir: string;
  readonly pasos: readonly PasoEmisionLlvm[];
  readonly paso: number;
  readonly erroresAnalisis: readonly string[];
  readonly terminado: boolean;
}

export type AccionLlvm = 'avanzar';

export type SucesoLlvm =
  | { readonly tipo: 'emision'; readonly paso: PasoEmisionLlvm }
  | { readonly tipo: 'sin-efecto'; readonly motivo: string };

export const motorEmisorLlvm: Motor<ConfiguracionLlvm, EstadoLlvm, AccionLlvm, SucesoLlvm> = {
  id: 'ins-emisor-llvm-de-l',

  iniciar: ({ fuente }) => {
    const analisis = analizarPrograma(fuente);
    if (analisis.errores.length > 0) {
      return {
        ir: '',
        pasos: [],
        paso: 0,
        erroresAnalisis: analisis.errores.map((e) => e.mensaje),
        terminado: true,
      };
    }
    const { ir, pasos } = emitirLlvm(analisis);
    return {
      ir,
      pasos,
      paso: 0,
      erroresAnalisis: [],
      terminado: pasos.length === 0,
    };
  },

  reducir: (estado, _accion) => {
    if (estado.terminado) {
      return {
        estado,
        sucesos: [{ tipo: 'sin-efecto', motivo: 'El emisor ya generó todo el módulo LLVM IR.' }],
      };
    }
    const actual = estado.pasos[estado.paso];
    if (actual === undefined) return { estado: { ...estado, terminado: true }, sucesos: [] };
    const siguientePaso = estado.paso + 1;
    return {
      estado: { ...estado, paso: siguientePaso, terminado: siguientePaso >= estado.pasos.length },
      sucesos: [{ tipo: 'emision', paso: actual }],
    };
  },

  siguiente: (estado) => (estado.terminado ? null : 'avanzar'),

  momento: (estado) => estado.paso,

  narrar: (suceso) => {
    if (suceso.tipo === 'sin-efecto') return { texto: suceso.motivo };
    const { paso } = suceso;
    return {
      texto: `Línea ${paso.lineaFuente} (${paso.filaTabla}): baja «${paso.origen}» a ${paso.instrucciones.length} instrucción(es) LLVM.`,
    };
  },

  piezas: () => ['modulo-ir', 'ultima-regla'],

  examinar: (estado, id): PiezaViva | null => {
    if (id === 'modulo-ir') {
      return {
        id,
        padre: null,
        nombre: 'Módulo LLVM IR',
        valor: `${estado.ir.split('\n').length} líneas`,
        explicacion: 'IR en texto listo para `opt -passes=mem2reg`, `opt -O2` y `llc`.',
        partes: [],
        relaciones: [],
      };
    }
    if (id === 'ultima-regla') {
      const actual = estado.pasos[Math.max(0, estado.paso - 1)];
      return {
        id,
        padre: null,
        nombre: 'Última correspondencia',
        valor: actual !== undefined ? `${actual.filaTabla}: ${actual.origen}` : 'pendiente',
        explicacion:
          actual !== undefined
            ? actual.instrucciones.join(' ; ')
            : 'Todavía no se ha bajado ninguna operación.',
        partes: [],
        relaciones: [],
      };
    }
    return null;
  },

  invariantes: [
    {
      nombre: 'el paso no supera los pasos de emisión',
      seCumple: (e) => e.paso >= 0 && e.paso <= e.pasos.length,
    },
    {
      nombre: 'el IR emitido nunca usa `add nsw`',
      seCumple: (e) => !/\badd nsw\b/u.test(e.ir),
    },
  ],
};
