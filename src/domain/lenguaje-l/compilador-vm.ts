/**
 * Compilador del AST resuelto y tipado de L al bytecode tipado de la máquina de pila.
 */
import type { Bloque, Expresion, Sentencia } from './ast.ts';
import {
  OP,
  type ConstanteBytecode,
  type FuncionCompilada,
  type InfoEstructuraVm,
  type ModuloBytecode,
  type PasoInicioVm,
  type PosicionInstruccion,
} from './bytecode.ts';
import type { Posicion } from './posicion.ts';
import type { ProgramaAnalizado } from './referencia.ts';
import { TIPO_ENT, esTipoPrimitivo, type TipoDeL } from './tipos.ts';
import { INDICE_NATIVA } from './valores.ts';

interface LocalCompilado {
  readonly simboloId: number | null;
  readonly profundidad: number;
  capturada: boolean;
}

interface CapturaCompilada {
  readonly esLocal: boolean;
  readonly indice: number;
  readonly simboloId: number;
}

class CompiladorFuncion {
  readonly padre: CompiladorFuncion | null;
  readonly analisis: ProgramaAnalizado;
  readonly nombre: string;
  readonly aridad: number;
  readonly codigo: number[] = [];
  readonly constantes: ConstanteBytecode[] = [];
  readonly posiciones: PosicionInstruccion[] = [];
  readonly locales: LocalCompilado[] = [];
  readonly capturas: CapturaCompilada[] = [];
  profundidad = 0;

  constructor(analisis: ProgramaAnalizado, nombre: string, aridad: number, padre: CompiladorFuncion | null) {
    this.analisis = analisis;
    this.nombre = nombre;
    this.aridad = aridad;
    this.padre = padre;
  }

  private emitirByte(byte: number, pos: Posicion): void {
    this.codigo.push(byte & 0xff);
    this.posiciones.push({ linea: pos.linea, columna: pos.columna });
  }

  private emitirU16(valor: number, pos: Posicion): void {
    this.emitirByte(valor & 0xff, pos);
    this.emitirByte((valor >> 8) & 0xff, pos);
  }

  private agregarConstante(c: ConstanteBytecode): number {
    const idx = this.constantes.length;
    this.constantes.push(c);
    return idx;
  }

  private emitirConstante(c: ConstanteBytecode, pos: Posicion): void {
    const idx = this.agregarConstante(c);
    this.emitirByte(OP.CONST, pos);
    this.emitirU16(idx, pos);
  }

  private emitirSalto(op: number, pos: Posicion): number {
    this.emitirByte(op, pos);
    const origen = this.codigo.length;
    this.emitirU16(0, pos);
    return origen;
  }

  private parchearSalto(origen: number): void {
    const desplazamiento = this.codigo.length - (origen + 2);
    this.codigo[origen] = desplazamiento & 0xff;
    this.codigo[origen + 1] = (desplazamiento >> 8) & 0xff;
  }

  private emitirVuelta(destino: number, pos: Posicion): void {
    this.emitirByte(OP.VUELTA, pos);
    const desplazamiento = this.codigo.length + 2 - destino;
    this.emitirU16(desplazamiento, pos);
  }

  private declararLocal(simboloId: number | null): number {
    const sim = simboloId !== null ? this.analisis.resolucion.simbolos.get(simboloId) : undefined;
    const idx = this.locales.length;
    this.locales.push({
      simboloId,
      profundidad: this.profundidad,
      capturada: sim?.capturada === true,
    });
    return idx;
  }

  private buscarLocal(simboloId: number): number {
    for (let i = this.locales.length - 1; i >= 0; i -= 1) {
      if (this.locales[i]?.simboloId === simboloId) return i;
    }
    return -1;
  }

  private resolverCaptura(simboloId: number): number {
    if (this.padre === null) return -1;
    const localEnPadre = this.padre.buscarLocal(simboloId);
    if (localEnPadre !== -1) {
      const entrada = this.padre.locales[localEnPadre];
      if (entrada !== undefined) entrada.capturada = true;
      return this.anadirCaptura(true, localEnPadre, simboloId);
    }
    const capturaEnPadre = this.padre.resolverCaptura(simboloId);
    if (capturaEnPadre !== -1) {
      return this.anadirCaptura(false, capturaEnPadre, simboloId);
    }
    return -1;
  }

  private anadirCaptura(esLocal: boolean, indice: number, simboloId: number): number {
    const existente = this.capturas.findIndex((c) => c.simboloId === simboloId);
    if (existente !== -1) return existente;
    const idx = this.capturas.length;
    this.capturas.push({ esLocal, indice, simboloId });
    return idx;
  }

  private cerrarProfundidad(pos: Posicion): void {
    while (this.locales.length > 0) {
      const ultimo = this.locales[this.locales.length - 1];
      if (ultimo === undefined || ultimo.profundidad < this.profundidad) break;
      this.locales.pop();
      this.emitirByte(ultimo.capturada ? OP.CIERRA_CAPTURA : OP.SACA, pos);
    }
  }

  compilarFuncion(nodoId: number, cuerpo: Bloque): FuncionCompilada {
    const idsParams = this.analisis.resolucion.simbolosDeParametros.get(nodoId) ?? [];
    for (const simId of idsParams) {
      this.declararLocal(simId);
    }
    for (const sent of cuerpo.sentencias) {
      this.compilarSentencia(sent);
    }
    this.emitirByte(OP.NADA, cuerpo.tramo.fin);
    this.emitirByte(OP.DEVUELVE, cuerpo.tramo.fin);
    return this.construir();
  }

  compilarExpresionRaiz(expr: Expresion): FuncionCompilada {
    this.compilarExpresion(expr);
    this.emitirByte(OP.DEVUELVE, expr.tramo.fin);
    return this.construir();
  }

  private construir(): FuncionCompilada {
    return {
      nombre: this.nombre,
      aridad: this.aridad,
      numCapturas: this.capturas.length,
      codigo: this.codigo,
      constantes: this.constantes,
      posiciones: this.posiciones,
    };
  }

  private compilarBloque(bloque: Bloque): void {
    this.profundidad += 1;
    for (const sent of bloque.sentencias) {
      this.compilarSentencia(sent);
    }
    this.cerrarProfundidad(bloque.tramo.fin);
    this.profundidad -= 1;
  }

  private compilarSentencia(sent: Sentencia): void {
    switch (sent.clase) {
      case 'ligadura': {
        this.compilarExpresion(sent.valor);
        const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(sent.id) ?? null;
        this.declararLocal(simId);
        return;
      }
      case 'asignacion': {
        this.compilarExpresion(sent.valor);
        const uso = this.analisis.resolucion.usos.get(sent.id);
        if (uso?.clase !== 'simbolo') return;
        const slotLocal = this.buscarLocal(uso.simboloId);
        if (slotLocal !== -1) {
          this.emitirByte(OP.LOCAL_GUARDA, sent.tramoNombre.inicio);
          this.emitirU16(slotLocal, sent.tramoNombre.inicio);
          return;
        }
        const idxCap = this.resolverCaptura(uso.simboloId);
        if (idxCap !== -1) {
          this.emitirByte(OP.CAPTURA_GUARDA, sent.tramoNombre.inicio);
          this.emitirU16(idxCap, sent.tramoNombre.inicio);
          return;
        }
        const sim = this.analisis.resolucion.simbolos.get(uso.simboloId);
        if (sim !== undefined) {
          this.emitirByte(OP.GLOBAL_GUARDA, sent.tramoNombre.inicio);
          this.emitirU16(sim.ranura, sent.tramoNombre.inicio);
        }
        return;
      }
      case 'si': {
        this.compilarExpresion(sent.condicion);
        const saltoSiFalso = this.emitirSalto(OP.SALTA_SI_FALSO, sent.tramo.inicio);
        this.compilarBloque(sent.entonces);
        if (sent.sino === null) {
          this.parchearSalto(saltoSiFalso);
          return;
        }
        const saltoFin = this.emitirSalto(OP.SALTA, sent.entonces.tramo.fin);
        this.parchearSalto(saltoSiFalso);
        if (sent.sino.clase === 'bloque') this.compilarBloque(sent.sino);
        else this.compilarSentencia(sent.sino);
        this.parchearSalto(saltoFin);
        return;
      }
      case 'para': {
        const pos = sent.tramo.inicio;
        this.profundidad += 1;
        // Ranuras ocultas: actual y límite (evaluadas una sola vez de izquierda a derecha).
        this.compilarExpresion(sent.desde);
        const slotActual = this.declararLocal(null);
        this.compilarExpresion(sent.hasta);
        const slotLimite = this.declararLocal(null);

        const inicioBucle = this.codigo.length;
        this.emitirByte(OP.LOCAL_CARGA, pos);
        this.emitirU16(slotActual, pos);
        this.emitirByte(OP.LOCAL_CARGA, pos);
        this.emitirU16(slotLimite, pos);
        this.emitirByte(OP.MENOR_E, pos);
        const saltoSalida = this.emitirSalto(OP.SALTA_SI_FALSO, pos);

        this.emitirByte(OP.GASTA, pos);

        // Cuerpo de la vuelta con su propia variable `i` en una profundidad interna para cerrar capturas por vuelta.
        this.profundidad += 1;
        this.emitirByte(OP.LOCAL_CARGA, pos);
        this.emitirU16(slotActual, pos);
        const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(sent.id) ?? null;
        this.declararLocal(simId);
        for (const s of sent.cuerpo.sentencias) {
          this.compilarSentencia(s);
        }
        this.cerrarProfundidad(sent.cuerpo.tramo.fin);
        this.profundidad -= 1;

        this.emitirByte(OP.LOCAL_CARGA, pos);
        this.emitirU16(slotActual, pos);
        this.emitirConstante({ clase: 'ent', valor: 1n }, pos);
        this.emitirByte(OP.SUMA_E, pos);
        this.emitirByte(OP.LOCAL_GUARDA, pos);
        this.emitirU16(slotActual, pos);
        this.emitirVuelta(inicioBucle, pos);

        this.parchearSalto(saltoSalida);
        this.cerrarProfundidad(sent.cuerpo.tramo.fin);
        this.profundidad -= 1;
        return;
      }
      case 'devuelve': {
        if (sent.valor !== null) this.compilarExpresion(sent.valor);
        else this.emitirByte(OP.NADA, sent.tramo.inicio);
        this.emitirByte(OP.DEVUELVE, sent.tramo.inicio);
        return;
      }
      case 'expresion': {
        this.compilarExpresion(sent.expresion);
        this.emitirByte(OP.SACA, sent.tramo.fin);
      }
    }
  }

  private compilarExpresion(expr: Expresion): void {
    const pos = expr.tramo.inicio;
    switch (expr.clase) {
      case 'entero':
        this.emitirConstante({ clase: 'ent', valor: expr.valor }, pos);
        return;
      case 'real':
        this.emitirConstante({ clase: 'num', valor: expr.valor }, pos);
        return;
      case 'texto':
        this.emitirConstante({ clase: 'texto', valor: expr.valor }, pos);
        return;
      case 'bool':
        this.emitirByte(expr.valor ? OP.CIERTO : OP.FALSO, pos);
        return;
      case 'identificador': {
        const uso = this.analisis.resolucion.usos.get(expr.id);
        if (uso?.clase !== 'simbolo') return;
        const slotLocal = this.buscarLocal(uso.simboloId);
        if (slotLocal !== -1) {
          this.emitirByte(OP.LOCAL_CARGA, pos);
          this.emitirU16(slotLocal, pos);
          return;
        }
        const idxCap = this.resolverCaptura(uso.simboloId);
        if (idxCap !== -1) {
          this.emitirByte(OP.CAPTURA_CARGA, pos);
          this.emitirU16(idxCap, pos);
          return;
        }
        const sim = this.analisis.resolucion.simbolos.get(uso.simboloId);
        if (sim !== undefined) {
          this.emitirByte(OP.GLOBAL_CARGA, pos);
          this.emitirU16(sim.ranura, pos);
        }
        return;
      }
      case 'unaria': {
        this.compilarExpresion(expr.operando);
        const posOp = expr.tramoOperador.inicio;
        if (expr.operador === 'no') {
          this.emitirByte(OP.NO, posOp);
          return;
        }
        const tipoOp = this.analisis.tipos.tiposPorNodo.get(expr.operando.id) ?? TIPO_ENT;
        this.emitirByte(esTipoPrimitivo(tipoOp, 'Num') ? OP.NEG_N : OP.NEG_E, posOp);
        return;
      }
      case 'binaria': {
        const posOp = expr.tramoOperador.inicio;
        if (expr.operador === 'y') {
          this.compilarExpresion(expr.izquierdo);
          const salto = this.emitirSalto(OP.SALTA_SI_FALSO_QUEDA, posOp);
          this.emitirByte(OP.SACA, posOp);
          this.compilarExpresion(expr.derecho);
          this.parchearSalto(salto);
          return;
        }
        if (expr.operador === 'o') {
          this.compilarExpresion(expr.izquierdo);
          const salto = this.emitirSalto(OP.SALTA_SI_CIERTO_QUEDA, posOp);
          this.emitirByte(OP.SACA, posOp);
          this.compilarExpresion(expr.derecho);
          this.parchearSalto(salto);
          return;
        }
        this.compilarExpresion(expr.izquierdo);
        this.compilarExpresion(expr.derecho);
        const tipoIzq = this.analisis.tipos.tiposPorNodo.get(expr.izquierdo.id) ?? TIPO_ENT;
        this.emitirBinaria(expr.operador, tipoIzq, posOp);
        return;
      }
      case 'llamada': {
        const nativa = this.analisis.tipos.nativasPorLlamada.get(expr.id);
        if (nativa !== undefined) {
          for (const arg of expr.argumentos) this.compilarExpresion(arg);
          this.emitirByte(OP.NATIVA, pos);
          this.emitirByte(INDICE_NATIVA[nativa], pos);
          this.emitirByte(expr.argumentos.length, pos);
          return;
        }
        this.compilarExpresion(expr.funcion);
        for (const arg of expr.argumentos) this.compilarExpresion(arg);
        this.emitirByte(OP.LLAMA, pos);
        this.emitirByte(expr.argumentos.length, pos);
        return;
      }
      case 'campo': {
        this.compilarExpresion(expr.objeto);
        const tObj = this.analisis.tipos.tiposPorNodo.get(expr.objeto.id);
        const idx = tObj?.clase === 'estructura' ? tObj.campos.findIndex((c) => c.nombre === expr.campo) : 0;
        this.emitirByte(OP.CAMPO, expr.tramoCampo.inicio);
        this.emitirU16(Math.max(0, idx), expr.tramoCampo.inicio);
        return;
      }
      case 'literal-estructura': {
        const est = this.analisis.tipos.estructuras.get(expr.nombre);
        if (est === undefined) return;
        this.emitirByte(OP.NUEVO, pos);
        this.emitirU16(est.idEstructura, pos);
        for (const init of expr.campos) {
          this.compilarExpresion(init.valor);
          const idx = est.campos.findIndex((c) => c.nombre === init.nombre);
          this.emitirByte(OP.FIJA, init.tramo.inicio);
          this.emitirU16(Math.max(0, idx), init.tramo.inicio);
        }
        return;
      }
      case 'con': {
        this.compilarExpresion(expr.base);
        const tBase = this.analisis.tipos.tiposPorNodo.get(expr.base.id);
        this.emitirByte(OP.COPIA, pos);
        if (tBase?.clase !== 'estructura') return;
        for (const init of expr.campos) {
          this.compilarExpresion(init.valor);
          const idx = tBase.campos.findIndex((c) => c.nombre === init.nombre);
          this.emitirByte(OP.FIJA, init.tramo.inicio);
          this.emitirU16(Math.max(0, idx), init.tramo.inicio);
        }
        return;
      }
      case 'funcion-anonima': {
        const sub = new CompiladorFuncion(this.analisis, `clausura#${expr.id}`, expr.parametros.length, this);
        const fnComp = sub.compilarFuncion(expr.id, expr.cuerpo);
        const k = this.agregarConstante({ clase: 'funcion', funcion: fnComp });
        this.emitirByte(OP.CLAUSURA, pos);
        this.emitirU16(k, pos);
        for (const cap of sub.capturas) {
          this.emitirByte(cap.esLocal ? 1 : 0, pos);
          this.emitirU16(cap.indice, pos);
        }
      }
    }
  }

  private emitirBinaria(
    op: Exclude<Extract<Expresion, { readonly clase: 'binaria' }>['operador'], 'y' | 'o'>,
    tipoIzq: TipoDeL | undefined,
    pos: Posicion,
  ): void {
    if (op === '++') {
      this.emitirByte(OP.UNE, pos);
      return;
    }
    const esNum = tipoIzq !== undefined && esTipoPrimitivo(tipoIzq, 'Num');
    const esBool = tipoIzq !== undefined && esTipoPrimitivo(tipoIzq, 'Bool');
    const esTexto = tipoIzq !== undefined && esTipoPrimitivo(tipoIzq, 'Texto');
    switch (op) {
      case '+':
        this.emitirByte(esNum ? OP.SUMA_N : OP.SUMA_E, pos);
        return;
      case '-':
        this.emitirByte(esNum ? OP.RESTA_N : OP.RESTA_E, pos);
        return;
      case '*':
        this.emitirByte(esNum ? OP.MUL_N : OP.MUL_E, pos);
        return;
      case '/':
        this.emitirByte(esNum ? OP.DIV_N : OP.DIV_E, pos);
        return;
      case '%':
        this.emitirByte(esNum ? OP.MOD_N : OP.MOD_E, pos);
        return;
      case '==':
        this.emitirByte(esNum ? OP.IGUAL_N : esBool ? OP.IGUAL_B : esTexto ? OP.IGUAL_T : OP.IGUAL_E, pos);
        return;
      case '!=':
        this.emitirByte(esNum ? OP.IGUAL_N : esBool ? OP.IGUAL_B : esTexto ? OP.IGUAL_T : OP.IGUAL_E, pos);
        this.emitirByte(OP.NO, pos);
        return;
      case '<':
        this.emitirByte(esNum ? OP.MENOR_N : OP.MENOR_E, pos);
        return;
      case '<=':
        this.emitirByte(esNum ? OP.MENOR_IG_N : OP.MENOR_IG_E, pos);
        return;
      case '>':
        this.emitirByte(esNum ? OP.MAYOR_N : OP.MAYOR_E, pos);
        return;
      case '>=':
        this.emitirByte(esNum ? OP.MAYOR_IG_N : OP.MAYOR_IG_E, pos);
    }
  }
}

export function compilarABytecode(analisis: ProgramaAnalizado): ModuloBytecode {
  const estructuras: InfoEstructuraVm[] = [...analisis.tipos.estructurasPorId.values()]
    .sort((a, b) => a.idEstructura - b.idEstructura)
    .map((e) => ({ idEstructura: e.idEstructura, nombre: e.nombre, numCampos: e.campos.length }));

  const pasosInicio: PasoInicioVm[] = [];
  for (const decl of analisis.programa.declaraciones) {
    if (decl.clase === 'estructura') continue;
    const simId = analisis.resolucion.simbolosPorDeclaracion.get(decl.id);
    const sim = simId !== undefined ? analisis.resolucion.simbolos.get(simId) : undefined;
    if (sim === undefined) continue;
    if (decl.clase === 'funcion' || decl.clase === 'regla') {
      const comp = new CompiladorFuncion(analisis, decl.nombre, decl.parametros.length, null);
      const funcion = comp.compilarFuncion(decl.id, decl.cuerpo);
      pasosInicio.push({
        clase: 'funcion',
        ranuraGlobal: sim.ranura,
        nombre: decl.nombre,
        esRegla: decl.clase === 'regla',
        esPrincipal: decl.clase === 'funcion' && decl.nombre === 'principal',
        funcion,
        linea: decl.tramo.inicio.linea,
        columna: decl.tramo.inicio.columna,
      });
    } else {
      const comp = new CompiladorFuncion(analisis, `<inicio:${decl.nombre}>`, 0, null);
      const funcion = comp.compilarExpresionRaiz(decl.valor);
      pasosInicio.push({
        clase: 'ligadura',
        ranuraGlobal: sim.ranura,
        funcion,
      });
    }
  }

  return { totalGlobales: analisis.resolucion.totalGlobales, estructuras, pasosInicio };
}
