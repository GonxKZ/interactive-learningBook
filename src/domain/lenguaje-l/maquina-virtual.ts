/**
 * Máquina virtual de pila de L y su motor paso a paso (`ins-maquina-virtual-de-l`).
 *
 * Ejecuta el bytecode tipado con marcos de llamada, pila de operandos, upvalues abiertos y cerrados
 * (esquema de Lua y clox), presupuesto exacto de 1 000 000 unidades y soporte del anfitrión «P».
 */
import type { Motor, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import {
  OP,
  byteEn,
  desensamblarInstruccion,
  desensamblarModulo,
  leerU16,
  type FuncionCompilada,
  type ModuloBytecode,
  type PosicionInstruccion,
} from './bytecode.ts';
import { compilarABytecode } from './compilador-vm.ts';
import { analizarPrograma } from './referencia.ts';
import { RANURA_LADO, RANURA_RADIO } from './resolutor.ts';
import {
  ID_ESTRUCTURA_PARTICULA,
  NATIVAS_SIMPLES,
  type IdNativaResuelta,
  type NombreNativaSimple,
} from './tipos.ts';
import {
  ENT_MAX,
  ENT_MIN,
  NATIVA_POR_INDICE,
  PRESUPUESTO_MAXIMO,
  absEnt,
  convertirNumAEnt,
  dividirEnt,
  formatearNum,
  maxNum,
  minNum,
  moduloEnt,
  multiplicarEnt,
  negarEnt,
  redondearParticula,
  restarEnt,
  type ClaseErrorEjecucion,
  type ErrorDeEjecucion,
  type ErrorDeRegla,
  type OpcionesAnfitrion,
  type Particula,
  type ResultadoEjecucion,
  type ResultadoPasoParticulas,
} from './valores.ts';

interface Upvalue {
  abierto: boolean;
  ubicacion: number;
  cerrado: ValorVm;
}

interface ClausuraVm {
  readonly clase: 'clausura';
  readonly funcion: FuncionCompilada;
  readonly capturas: readonly Upvalue[];
}

interface EstructuraVm {
  readonly clase: 'estructura';
  readonly idEstructura: number;
  readonly nombre: string;
  readonly campos: ValorVm[];
}

type ValorVm =
  | { readonly clase: 'ent'; readonly valor: bigint }
  | { readonly clase: 'num'; readonly valor: number }
  | { readonly clase: 'bool'; readonly valor: boolean }
  | { readonly clase: 'texto'; readonly valor: string }
  | { readonly clase: 'nada' }
  | { readonly clase: 'nativa'; readonly id: NombreNativaSimple }
  | ClausuraVm
  | EstructuraVm;

const NADA_VM: ValorVm = { clase: 'nada' };

interface MarcoVm {
  readonly clausura: ClausuraVm;
  ip: number;
  readonly base: number;
}

class FalloVm extends Error {
  readonly detalle: ErrorDeEjecucion;

  constructor(clase: ClaseErrorEjecucion, mensaje: string, pos: PosicionInstruccion) {
    super(mensaje);
    this.detalle = { clase, mensaje, linea: pos.linea, columna: pos.columna };
  }
}

export interface PasoVm {
  readonly instruccion: string;
  readonly funcion: string;
  readonly ip: number;
  readonly pila: readonly string[];
  readonly marcos: readonly string[];
  readonly capturasAbiertas: number;
  readonly capturasCerradas: number;
  readonly presupuestoGastado: number;
  readonly salida: readonly string[];
  readonly error: ErrorDeEjecucion | null;
}

function formatearValorVm(v: ValorVm): string {
  switch (v.clase) {
    case 'ent':
      return v.valor.toString();
    case 'num':
      return formatearNum(v.valor);
    case 'bool':
      return v.valor ? 'cierto' : 'falso';
    case 'texto':
      return JSON.stringify(v.valor);
    case 'nada':
      return 'Nada';
    case 'nativa':
      return `nativa ${v.id}`;
    case 'clausura':
      return `fn ${v.funcion.nombre}`;
    case 'estructura':
      return `${v.nombre} { ${v.campos.map(formatearValorVm).join(', ')} }`;
  }
}

function particulaAValorVm(p: Particula): EstructuraVm {
  return {
    clase: 'estructura',
    idEstructura: ID_ESTRUCTURA_PARTICULA,
    nombre: 'Particula',
    campos: [
      { clase: 'ent', valor: p.id },
      { clase: 'num', valor: p.x },
      { clase: 'num', valor: p.y },
      { clase: 'num', valor: p.vx },
      { clase: 'num', valor: p.vy },
      { clase: 'ent', valor: p.edad },
    ],
  };
}

function entVm(v: ValorVm | undefined): bigint {
  return v?.clase === 'ent' ? v.valor : 0n;
}

function numVm(v: ValorVm | undefined): number {
  return v?.clase === 'num' ? v.valor : 0;
}

function boolVm(v: ValorVm | undefined): boolean {
  return v?.clase === 'bool' ? v.valor : false;
}

function textoVm(v: ValorVm | undefined): string {
  return v?.clase === 'texto' ? v.valor : '';
}

function valorVmAParticula(v: ValorVm): Particula {
  const campos = v.clase === 'estructura' ? v.campos : [];
  return {
    id: entVm(campos[0]),
    x: numVm(campos[1]),
    y: numVm(campos[2]),
    vx: numVm(campos[3]),
    vy: numVm(campos[4]),
    edad: entVm(campos[5]),
  };
}

class MaquinaVirtual {
  private readonly modulo: ModuloBytecode;
  private readonly globales: ValorVm[];
  private readonly pila: ValorVm[] = [];
  private readonly marcos: MarcoVm[] = [];
  private upvaluesAbiertos: Upvalue[] = [];
  private upvaluesCerrados = 0;
  private readonly salida: string[] = [];
  private readonly limitePresupuesto: number;
  private presupuestoGastado = 0;
  private readonly traza: PasoVm[] | null;
  private readonly maxTraza: number;

  constructor(modulo: ModuloBytecode, opciones: OpcionesAnfitrion, grabarTraza: boolean, maxTraza = 5000) {
    this.modulo = modulo;
    this.limitePresupuesto = opciones.presupuesto ?? PRESUPUESTO_MAXIMO;
    this.traza = grabarTraza ? [] : null;
    this.maxTraza = maxTraza;
    this.globales = new Array<ValorVm>(modulo.totalGlobales).fill(NADA_VM);
    this.globales[RANURA_RADIO] = { clase: 'num', valor: opciones.radio ?? 1.0 };
    this.globales[RANURA_LADO] = { clase: 'num', valor: opciones.lado ?? 100.0 };
    for (let i = 0; i < NATIVAS_SIMPLES.length; i += 1) {
      const nativa = NATIVAS_SIMPLES[i];
      if (nativa !== undefined) this.globales[2 + i] = { clase: 'nativa', id: nativa };
    }
  }

  private reiniciarPresupuesto(): void {
    this.presupuestoGastado = 0;
  }

  private gastar(pos: PosicionInstruccion): void {
    if (this.presupuestoGastado >= this.limitePresupuesto) {
      throw new FalloVm(
        'presupuesto-agotado',
        `presupuesto agotado tras ${this.limitePresupuesto} unidades`,
        pos,
      );
    }
    this.presupuestoGastado += 1;
  }

  private capturarUpvalue(ubicacion: number): Upvalue {
    for (const uv of this.upvaluesAbiertos) {
      if (uv.ubicacion === ubicacion) return uv;
    }
    const nuevo: Upvalue = { abierto: true, ubicacion, cerrado: NADA_VM };
    this.upvaluesAbiertos.push(nuevo);
    return nuevo;
  }

  private cerrarUpvaluesDesde(desde: number): void {
    const restantes: Upvalue[] = [];
    for (const uv of this.upvaluesAbiertos) {
      if (uv.ubicacion >= desde) {
        uv.cerrado = this.pila[uv.ubicacion] ?? NADA_VM;
        uv.abierto = false;
        this.upvaluesCerrados += 1;
      } else {
        restantes.push(uv);
      }
    }
    this.upvaluesAbiertos = restantes;
  }

  private valorEn(lista: readonly ValorVm[], indice: number): ValorVm {
    return lista[indice] ?? NADA_VM;
  }

  private pop(): ValorVm {
    return this.pila.pop() ?? NADA_VM;
  }

  private peek(distancia = 0): ValorVm {
    return this.valorEn(this.pila, this.pila.length - 1 - distancia);
  }

  private registrarPaso(marco: MarcoVm, ipAntes: number, error: ErrorDeEjecucion | null): void {
    if (this.traza === null || this.traza.length >= this.maxTraza) return;
    const { texto } = desensamblarInstruccion(marco.clausura.funcion, ipAntes);
    this.traza.push({
      instruccion: texto,
      funcion: marco.clausura.funcion.nombre,
      ip: ipAntes,
      pila: this.pila.map(formatearValorVm),
      marcos: this.marcos.map((m) => `${m.clausura.funcion.nombre}@${m.ip}`),
      capturasAbiertas: this.upvaluesAbiertos.length,
      capturasCerradas: this.upvaluesCerrados,
      presupuestoGastado: this.presupuestoGastado,
      salida: [...this.salida],
      error,
    });
  }

  private ejecutarInvocacion(
    clausura: ClausuraVm,
    args: readonly ValorVm[],
    cobrarLlamada: boolean,
    posEntrada: PosicionInstruccion,
  ): ValorVm {
    this.pila.length = 0;
    this.marcos.length = 0;
    this.upvaluesAbiertos = [];
    if (cobrarLlamada) this.gastar(posEntrada);
    this.pila.push(clausura);
    for (const a of args) this.pila.push(a);
    this.marcos.push({ clausura, ip: 0, base: 1 });
    return this.bucle();
  }

  private bucle(): ValorVm {
    const grabar = this.traza !== null;
    while (this.marcos.length > 0) {
      const marco = this.marcos[this.marcos.length - 1];
      if (marco === undefined) break;
      const fn = marco.clausura.funcion;
      const ipAntes = marco.ip;
      const op = fn.codigo[marco.ip] ?? OP.DEVUELVE;
      marco.ip += 1;

      if (!grabar) {
        this.despachar(marco, fn, op, ipAntes);
      } else {
        try {
          this.despachar(marco, fn, op, ipAntes);
          this.registrarPaso(marco, ipAntes, null);
        } catch (err) {
          if (err instanceof FalloVm) {
            this.registrarPaso(marco, ipAntes, err.detalle);
            throw err;
          }
          throw err;
        }
      }
    }
    return this.pop();
  }

  private posDe(fn: FuncionCompilada, ip: number): PosicionInstruccion {
    return fn.posiciones[ip] ?? { linea: 1, columna: 1 };
  }

  private despachar(marco: MarcoVm, fn: FuncionCompilada, op: number, ipAntes: number): void {
    switch (op) {
      case OP.CONST: {
        const k = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        const c = fn.constantes[k];
        if (c?.clase === 'ent') this.pila.push({ clase: 'ent', valor: c.valor });
        else if (c?.clase === 'num') this.pila.push({ clase: 'num', valor: c.valor });
        else if (c?.clase === 'texto') this.pila.push({ clase: 'texto', valor: c.valor });
        return;
      }
      case OP.CIERTO:
        this.pila.push({ clase: 'bool', valor: true });
        return;
      case OP.FALSO:
        this.pila.push({ clase: 'bool', valor: false });
        return;
      case OP.NADA:
        this.pila.push(NADA_VM);
        return;
      case OP.LOCAL_CARGA: {
        const i = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        this.pila.push(this.valorEn(this.pila, marco.base + i));
        return;
      }
      case OP.LOCAL_GUARDA: {
        const i = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        this.pila[marco.base + i] = this.pop();
        return;
      }
      case OP.GLOBAL_CARGA: {
        const k = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        this.pila.push(this.valorEn(this.globales, k));
        return;
      }
      case OP.CAPTURA_CARGA: {
        const i = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        const uv = marco.clausura.capturas[i];
        this.pila.push(
          uv === undefined ? NADA_VM : uv.abierto ? this.valorEn(this.pila, uv.ubicacion) : uv.cerrado,
        );
        return;
      }
      case OP.CAPTURA_GUARDA: {
        const i = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        const val = this.pop();
        const uv = marco.clausura.capturas[i];
        if (uv !== undefined) {
          if (uv.abierto) this.pila[uv.ubicacion] = val;
          else uv.cerrado = val;
        }
        return;
      }
      case OP.CIERRA_CAPTURA:
        this.cerrarUpvaluesDesde(this.pila.length - 1);
        this.pila.pop();
        return;
      case OP.SUMA_E: {
        const der = entVm(this.pop());
        const izq = entVm(this.pop());
        const suma = izq + der;
        if (suma < ENT_MIN || suma > ENT_MAX) {
          throw new FalloVm('desbordamiento', 'desbordamiento al sumar dos `Ent`', this.posDe(fn, ipAntes));
        }
        this.pila.push({ clase: 'ent', valor: suma });
        return;
      }
      case OP.RESTA_E:
      case OP.MUL_E:
      case OP.DIV_E:
      case OP.MOD_E: {
        const der = entVm(this.pop());
        const izq = entVm(this.pop());
        const r =
          op === OP.RESTA_E
            ? restarEnt(izq, der)
            : op === OP.MUL_E
              ? multiplicarEnt(izq, der)
              : op === OP.DIV_E
                ? dividirEnt(izq, der)
                : moduloEnt(izq, der);
        if (!r.ok) throw new FalloVm(r.clase, r.mensaje, this.posDe(fn, ipAntes));
        this.pila.push({ clase: 'ent', valor: r.valor });
        return;
      }
      case OP.NEG_E: {
        const r = negarEnt(entVm(this.pop()));
        if (!r.ok) throw new FalloVm(r.clase, r.mensaje, this.posDe(fn, ipAntes));
        this.pila.push({ clase: 'ent', valor: r.valor });
        return;
      }
      case OP.SUMA_N:
      case OP.RESTA_N:
      case OP.MUL_N:
      case OP.DIV_N:
      case OP.MOD_N: {
        const der = numVm(this.pop());
        const izq = numVm(this.pop());
        const valor =
          op === OP.SUMA_N
            ? izq + der
            : op === OP.RESTA_N
              ? izq - der
              : op === OP.MUL_N
                ? izq * der
                : op === OP.DIV_N
                  ? izq / der
                  : izq % der;
        this.pila.push({ clase: 'num', valor });
        return;
      }
      case OP.NEG_N:
        this.pila.push({ clase: 'num', valor: -numVm(this.pop()) });
        return;
      case OP.UNE: {
        const der = textoVm(this.pop());
        const izq = textoVm(this.pop());
        this.pila.push({ clase: 'texto', valor: `${izq}${der}` });
        return;
      }
      case OP.IGUAL_E:
      case OP.MENOR_E:
      case OP.MENOR_IG_E:
      case OP.MAYOR_E:
      case OP.MAYOR_IG_E: {
        const der = entVm(this.pop());
        const izq = entVm(this.pop());
        const valor =
          op === OP.IGUAL_E
            ? izq === der
            : op === OP.MENOR_E
              ? izq < der
              : op === OP.MENOR_IG_E
                ? izq <= der
                : op === OP.MAYOR_E
                  ? izq > der
                  : izq >= der;
        this.pila.push({ clase: 'bool', valor });
        return;
      }
      case OP.IGUAL_N:
      case OP.MENOR_N:
      case OP.MENOR_IG_N:
      case OP.MAYOR_N:
      case OP.MAYOR_IG_N: {
        const der = numVm(this.pop());
        const izq = numVm(this.pop());
        const valor =
          op === OP.IGUAL_N
            ? izq === der
            : op === OP.MENOR_N
              ? izq < der
              : op === OP.MENOR_IG_N
                ? izq <= der
                : op === OP.MAYOR_N
                  ? izq > der
                  : izq >= der;
        this.pila.push({ clase: 'bool', valor });
        return;
      }
      case OP.IGUAL_B: {
        const der = boolVm(this.pop());
        const izq = boolVm(this.pop());
        this.pila.push({ clase: 'bool', valor: izq === der });
        return;
      }
      case OP.IGUAL_T: {
        const der = textoVm(this.pop());
        const izq = textoVm(this.pop());
        this.pila.push({ clase: 'bool', valor: izq === der });
        return;
      }
      case OP.NO:
        this.pila.push({ clase: 'bool', valor: !boolVm(this.pop()) });
        return;
      case OP.SALTA: {
        const d = leerU16(fn.codigo, marco.ip);
        marco.ip += 2 + d;
        return;
      }
      case OP.SALTA_SI_FALSO: {
        const d = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        if (!boolVm(this.pop())) marco.ip += d;
        return;
      }
      case OP.SALTA_SI_FALSO_QUEDA: {
        const d = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        if (!boolVm(this.peek())) marco.ip += d;
        return;
      }
      case OP.SALTA_SI_CIERTO_QUEDA: {
        const d = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        if (boolVm(this.peek())) marco.ip += d;
        return;
      }
      case OP.VUELTA: {
        const d = leerU16(fn.codigo, marco.ip);
        marco.ip += 2 - d;
        return;
      }
      case OP.GASTA:
        this.gastar(this.posDe(fn, ipAntes));
        return;
      case OP.NUEVO: {
        const t = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        const info = this.modulo.estructuras[t];
        this.pila.push({
          clase: 'estructura',
          idEstructura: t,
          nombre: info?.nombre ?? `E#${t}`,
          campos: new Array<ValorVm>(info?.numCampos ?? 0).fill(NADA_VM),
        });
        return;
      }
      case OP.COPIA: {
        const base = this.pop();
        if (base.clase === 'estructura') {
          this.pila.push({
            clase: 'estructura',
            idEstructura: base.idEstructura,
            nombre: base.nombre,
            campos: [...base.campos],
          });
        }
        return;
      }
      case OP.FIJA: {
        const i = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        const valor = this.pop();
        const obj = this.peek();
        if (obj.clase === 'estructura') obj.campos[i] = valor;
        return;
      }
      case OP.CAMPO: {
        const i = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        const obj = this.pop();
        this.pila.push(obj.clase === 'estructura' ? (obj.campos[i] ?? NADA_VM) : NADA_VM);
        return;
      }
      case OP.CLAUSURA: {
        const k = leerU16(fn.codigo, marco.ip);
        marco.ip += 2;
        const c = fn.constantes[k];
        if (c?.clase !== 'funcion') return;
        const capturas: Upvalue[] = [];
        for (let i = 0; i < c.funcion.numCapturas; i += 1) {
          const esLocal = byteEn(fn.codigo, marco.ip) === 1;
          const idx = leerU16(fn.codigo, marco.ip + 1);
          marco.ip += 3;
          if (esLocal) {
            capturas.push(this.capturarUpvalue(marco.base + idx));
          } else {
            const uv = marco.clausura.capturas[idx];
            if (uv !== undefined) capturas.push(uv);
          }
        }
        this.pila.push({ clase: 'clausura', funcion: c.funcion, capturas });
        return;
      }
      case OP.LLAMA: {
        const n = byteEn(fn.codigo, marco.ip);
        marco.ip += 1;
        const callee = this.peek(n);
        if (callee.clase === 'nativa') {
          const args = this.pila.splice(this.pila.length - n, n);
          this.pila.pop(); // saca la nativa
          this.pila.push(this.llamarNativa(callee.id, args, this.posDe(fn, ipAntes)));
          return;
        }
        if (callee.clase === 'clausura') {
          this.gastar(this.posDe(fn, ipAntes));
          this.marcos.push({ clausura: callee, ip: 0, base: this.pila.length - n });
        }
        return;
      }
      case OP.NATIVA: {
        const k = byteEn(fn.codigo, marco.ip);
        const n = byteEn(fn.codigo, marco.ip + 1);
        marco.ip += 2;
        const args = this.pila.splice(this.pila.length - n, n);
        const nativa = NATIVA_POR_INDICE[k];
        this.pila.push(
          nativa !== undefined ? this.llamarNativa(nativa, args, this.posDe(fn, ipAntes)) : NADA_VM,
        );
        return;
      }
      case OP.DEVUELVE: {
        const resultado = this.pop();
        this.cerrarUpvaluesDesde(marco.base);
        this.pila.length = marco.base - 1;
        this.marcos.pop();
        this.pila.push(resultado);
        return;
      }
      case OP.SACA:
        this.pila.pop();
        return;
      default:
        return;
    }
  }

  private llamarNativa(id: IdNativaResuelta, args: readonly ValorVm[], pos: PosicionInstruccion): ValorVm {
    const [a0, a1] = args;
    switch (id) {
      case 'escribe':
        this.salida.push(textoVm(a0));
        return NADA_VM;
      case 'texto_e':
        return { clase: 'texto', valor: entVm(a0).toString() };
      case 'texto_n':
        return { clase: 'texto', valor: formatearNum(numVm(a0)) };
      case 'texto_b':
        return { clase: 'texto', valor: boolVm(a0) ? 'cierto' : 'falso' };
      case 'texto_t':
        return { clase: 'texto', valor: textoVm(a0) };
      case 'raiz':
        return { clase: 'num', valor: Math.sqrt(numVm(a0)) };
      case 'suelo':
        return { clase: 'num', valor: Math.floor(numVm(a0)) };
      case 'num':
        return { clase: 'num', valor: Number(entVm(a0)) };
      case 'ent': {
        const r = convertirNumAEnt(numVm(a0));
        if (!r.ok) throw new FalloVm(r.clase, r.mensaje, pos);
        return { clase: 'ent', valor: r.valor };
      }
      case 'abs_e': {
        const r = absEnt(entVm(a0));
        if (!r.ok) throw new FalloVm(r.clase, r.mensaje, pos);
        return { clase: 'ent', valor: r.valor };
      }
      case 'abs_n':
        return { clase: 'num', valor: Math.abs(numVm(a0)) };
      case 'min_e': {
        const x = entVm(a0);
        const y = entVm(a1);
        return { clase: 'ent', valor: x < y ? x : y };
      }
      case 'min_n':
        return { clase: 'num', valor: minNum(numVm(a0), numVm(a1)) };
      case 'max_e': {
        const x = entVm(a0);
        const y = entVm(a1);
        return { clase: 'ent', valor: x > y ? x : y };
      }
      case 'max_n':
        return { clase: 'num', valor: maxNum(numVm(a0), numVm(a1)) };
    }
  }

  private atrapar<T>(
    fn: () => T,
  ): { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly error: ErrorDeEjecucion } {
    try {
      return { ok: true, valor: fn() };
    } catch (err) {
      if (err instanceof FalloVm) return { ok: false, error: err.detalle };
      throw err;
    }
  }

  inicializarGlobales(): ErrorDeEjecucion | null {
    for (const paso of this.modulo.pasosInicio) {
      if (paso.clase === 'funcion') {
        this.globales[paso.ranuraGlobal] = {
          clase: 'clausura',
          funcion: paso.funcion,
          capturas: [],
        };
      } else {
        this.reiniciarPresupuesto();
        const r = this.atrapar(() =>
          this.ejecutarInvocacion({ clase: 'clausura', funcion: paso.funcion, capturas: [] }, [], false, {
            linea: 1,
            columna: 1,
          }),
        );
        if (!r.ok) return r.error;
        this.globales[paso.ranuraGlobal] = r.valor;
      }
    }
    return null;
  }

  ejecutarPrincipal(): { readonly resultado: ResultadoEjecucion; readonly traza: readonly PasoVm[] } {
    const traza = this.traza ?? [];
    const errInit = this.inicializarGlobales();
    if (errInit !== null) {
      return {
        resultado: { salida: this.salida, error: errInit, presupuestoGastado: this.presupuestoGastado },
        traza,
      };
    }
    const principal = this.modulo.pasosInicio.find(
      (p): p is Extract<ModuloBytecode['pasosInicio'][number], { readonly clase: 'funcion' }> =>
        p.clase === 'funcion' && p.esPrincipal,
    );
    if (principal === undefined) {
      return {
        resultado: { salida: this.salida, error: null, presupuestoGastado: this.presupuestoGastado },
        traza,
      };
    }
    const clausura = this.globales[principal.ranuraGlobal];
    this.reiniciarPresupuesto();
    const r = this.atrapar(() => {
      if (clausura?.clase === 'clausura') {
        this.ejecutarInvocacion(clausura, [], true, { linea: principal.linea, columna: principal.columna });
      }
    });
    return {
      resultado: {
        salida: this.salida,
        error: r.ok ? null : r.error,
        presupuestoGastado: this.presupuestoGastado,
      },
      traza,
    };
  }

  aplicarReglas(particulas: readonly Particula[], dt: number): ResultadoPasoParticulas {
    const errInit = this.inicializarGlobales();
    if (errInit !== null) {
      return {
        particulas: particulas.map(redondearParticula),
        salida: this.salida,
        errores: [{ regla: '<inicio>', particulaId: 0n, error: errInit }],
        presupuestoPorRegla: [this.presupuestoGastado],
      };
    }
    const reglas = this.modulo.pasosInicio.filter(
      (p): p is Extract<ModuloBytecode['pasosInicio'][number], { readonly clase: 'funcion' }> =>
        p.clase === 'funcion' && p.esRegla,
    );
    const resultado: Particula[] = [];
    const errores: ErrorDeRegla[] = [];
    const presupuestos: number[] = [];

    for (const p0 of particulas) {
      let actual = redondearParticula(p0);
      for (const regla of reglas) {
        const clausura = this.globales[regla.ranuraGlobal];
        if (clausura?.clase !== 'clausura') continue;
        this.reiniciarPresupuesto();
        const r = this.atrapar(() =>
          this.ejecutarInvocacion(clausura, [particulaAValorVm(actual), { clase: 'num', valor: dt }], true, {
            linea: regla.linea,
            columna: regla.columna,
          }),
        );
        presupuestos.push(this.presupuestoGastado);
        if (!r.ok) {
          errores.push({ regla: regla.nombre, particulaId: actual.id, error: r.error });
          break;
        }
        const siguiente = valorVmAParticula(r.valor);
        if (siguiente.id !== actual.id) {
          errores.push({
            regla: regla.nombre,
            particulaId: actual.id,
            error: {
              clase: 'id-cambiado',
              mensaje: `la regla «${regla.nombre}» cambió el id de la partícula ${actual.id.toString()}`,
              linea: regla.linea,
              columna: regla.columna,
            },
          });
          break;
        }
        actual = redondearParticula(siguiente);
      }
      resultado.push(actual);
    }
    return { particulas: resultado, salida: this.salida, errores, presupuestoPorRegla: presupuestos };
  }
}

export function ejecutarVm(modulo: ModuloBytecode, opciones: OpcionesAnfitrion = {}): ResultadoEjecucion {
  return new MaquinaVirtual(modulo, opciones, false).ejecutarPrincipal().resultado;
}

export function aplicarReglasVm(
  modulo: ModuloBytecode,
  particulas: readonly Particula[],
  dt: number,
  opciones: OpcionesAnfitrion = {},
): ResultadoPasoParticulas {
  return new MaquinaVirtual(modulo, opciones, false).aplicarReglas(particulas, dt);
}

/* -------------------------------------------------------------------------- */
/* Motor paso a paso (`ins-maquina-virtual-de-l`)                             */
/* -------------------------------------------------------------------------- */

export interface ConfiguracionVm {
  readonly fuente: string;
  readonly opciones?: OpcionesAnfitrion;
}

export interface EstadoVm {
  readonly desensamblado: string;
  readonly traza: readonly PasoVm[];
  readonly paso: number;
  readonly pila: readonly string[];
  readonly marcos: readonly string[];
  readonly capturasAbiertas: number;
  readonly capturasCerradas: number;
  readonly presupuestoGastado: number;
  readonly salida: readonly string[];
  readonly error: ErrorDeEjecucion | null;
  readonly erroresAnalisis: readonly string[];
  readonly terminado: boolean;
}

export type AccionVm = 'avanzar';

export type SucesoVm =
  | { readonly tipo: 'instruccion'; readonly paso: PasoVm }
  | { readonly tipo: 'sin-efecto'; readonly motivo: string };

export const motorMaquinaVirtual: Motor<ConfiguracionVm, EstadoVm, AccionVm, SucesoVm> = {
  id: 'ins-maquina-virtual-de-l',

  iniciar: ({ fuente, opciones = {} }) => {
    const analisis = analizarPrograma(fuente);
    if (analisis.errores.length > 0) {
      return {
        desensamblado: '',
        traza: [],
        paso: 0,
        pila: [],
        marcos: [],
        capturasAbiertas: 0,
        capturasCerradas: 0,
        presupuestoGastado: 0,
        salida: [],
        error: null,
        erroresAnalisis: analisis.errores.map((e) => e.mensaje),
        terminado: true,
      };
    }
    const modulo = compilarABytecode(analisis);
    const { resultado, traza } = new MaquinaVirtual(modulo, opciones, true).ejecutarPrincipal();
    return {
      desensamblado: desensamblarModulo(modulo),
      traza,
      paso: 0,
      pila: [],
      marcos: [],
      capturasAbiertas: 0,
      capturasCerradas: 0,
      presupuestoGastado: traza.length === 0 ? resultado.presupuestoGastado : 0,
      salida: traza.length === 0 ? resultado.salida : [],
      error: traza.length === 0 ? resultado.error : null,
      erroresAnalisis: [],
      terminado: traza.length === 0,
    };
  },

  reducir: (estado, _accion) => {
    if (estado.terminado) {
      return {
        estado,
        sucesos: [{ tipo: 'sin-efecto', motivo: 'La máquina virtual ya terminó la ejecución.' }],
      };
    }
    const actual = estado.traza[estado.paso];
    if (actual === undefined) return { estado: { ...estado, terminado: true }, sucesos: [] };
    const siguientePaso = estado.paso + 1;
    return {
      estado: {
        ...estado,
        paso: siguientePaso,
        pila: actual.pila,
        marcos: actual.marcos,
        capturasAbiertas: actual.capturasAbiertas,
        capturasCerradas: actual.capturasCerradas,
        presupuestoGastado: actual.presupuestoGastado,
        salida: actual.salida,
        error: actual.error,
        terminado: siguientePaso >= estado.traza.length,
      },
      sucesos: [{ tipo: 'instruccion', paso: actual }],
    };
  },

  siguiente: (estado) => (estado.terminado ? null : 'avanzar'),

  momento: (estado) => estado.paso,

  narrar: (suceso) => {
    if (suceso.tipo === 'sin-efecto') return { texto: suceso.motivo };
    const { paso } = suceso;
    if (paso.error !== null) {
      return { texto: `${paso.funcion}: ${paso.instruccion} falla (${paso.error.clase}).` };
    }
    return { texto: `${paso.funcion}: ejecuta ${paso.instruccion}.` };
  },

  piezas: () => ['pila', 'marcos', 'capturas', 'presupuesto', 'salida'],

  examinar: (estado, id): PiezaViva | null => {
    if (id === 'pila') {
      return {
        id,
        padre: null,
        nombre: 'Pila de operandos',
        valor: `${estado.pila.length} elemento(s)`,
        explicacion: estado.pila.join(' | ') || '(vacía)',
        partes: [],
        relaciones: [],
      };
    }
    if (id === 'marcos') {
      return {
        id,
        padre: null,
        nombre: 'Marcos de llamada',
        valor: `${estado.marcos.length} marco(s)`,
        explicacion: estado.marcos.join(' -> ') || '(ninguno)',
        partes: [],
        relaciones: [],
      };
    }
    if (id === 'capturas') {
      return {
        id,
        padre: null,
        nombre: 'Capturas (upvalues)',
        valor: `${estado.capturasAbiertas} abiertas, ${estado.capturasCerradas} cerradas`,
        explicacion: 'Las capturas abiertas apuntan a la pila; al cerrarse se copian al montón.',
        partes: [],
        relaciones: [],
      };
    }
    if (id === 'presupuesto') {
      return {
        id,
        padre: null,
        nombre: 'Presupuesto',
        valor: `${estado.presupuestoGastado} / ${PRESUPUESTO_MAXIMO}`,
        explicacion: 'Unidades gastadas en llamadas y vueltas de `para`.',
        partes: [],
        relaciones: [],
      };
    }
    if (id === 'salida') {
      return {
        id,
        padre: null,
        nombre: 'Salida',
        valor: `${estado.salida.length} línea(s)`,
        explicacion: estado.salida.join('\n') || '(sin salida todavía)',
        partes: [],
        relaciones: [],
      };
    }
    return null;
  },

  invariantes: [
    {
      nombre: 'el presupuesto gastado nunca supera el máximo',
      seCumple: (e) => e.presupuestoGastado >= 0 && e.presupuestoGastado <= PRESUPUESTO_MAXIMO,
    },
    {
      nombre: 'el contador de pasos está dentro de la traza',
      seCumple: (e) => e.paso >= 0 && e.paso <= e.traza.length,
    },
    {
      nombre: 'al terminar sin error no quedan capturas abiertas',
      seCumple: (e) => !e.terminado || e.error !== null || e.capturasAbiertas === 0,
    },
  ],
};
