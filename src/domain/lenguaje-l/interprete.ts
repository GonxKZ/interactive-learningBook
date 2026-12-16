/**
 * Intérprete de árbol de L (definición ejecutable de referencia) y su motor paso a paso (`ins-interprete-de-l`).
 *
 * Evalúa el árbol resuelto y tipado de izquierda a derecha, con celdas compartidas para las
 * variables capturadas, presupuesto de 1 000 000 unidades por llamada del anfitrión y soporte del
 * anfitrión de partículas «P».
 */
import type { Motor, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import type { Bloque, DeclaracionFuncion, DeclaracionRegla, Expresion, Sentencia } from './ast.ts';
import type { Posicion } from './posicion.ts';
import { analizarPrograma, type ProgramaAnalizado } from './referencia.ts';
import { RANURA_LADO, RANURA_RADIO } from './resolutor.ts';
import {
  ID_ESTRUCTURA_PARTICULA,
  NATIVAS_SIMPLES,
  type IdNativaResuelta,
  type NombreNativaSimple,
} from './tipos.ts';
import {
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
  sumarEnt,
  type ClaseErrorEjecucion,
  type ErrorDeEjecucion,
  type ErrorDeRegla,
  type OpcionesAnfitrion,
  type Particula,
  type ResultadoEjecucion,
  type ResultadoPasoParticulas,
} from './valores.ts';

interface Celda {
  valor: Valor;
}

interface ValorClausura {
  readonly clase: 'clausura';
  readonly nodoId: number;
  readonly nombre: string;
  readonly cuerpo: Bloque;
  readonly capturas: readonly Celda[];
}

interface ValorEstructura {
  readonly clase: 'estructura';
  readonly idEstructura: number;
  readonly nombre: string;
  readonly campos: readonly Valor[];
}

type Valor =
  | { readonly clase: 'ent'; readonly valor: bigint }
  | { readonly clase: 'num'; readonly valor: number }
  | { readonly clase: 'bool'; readonly valor: boolean }
  | { readonly clase: 'texto'; readonly valor: string }
  | { readonly clase: 'nada' }
  | { readonly clase: 'nativa'; readonly id: NombreNativaSimple }
  | ValorClausura
  | ValorEstructura;

const VALOR_NADA: Valor = { clase: 'nada' };

interface Marco {
  readonly nombre: string;
  readonly locales: Map<number, Celda>;
  readonly capturas: readonly Celda[];
}

class FalloEjecucion extends Error {
  readonly detalle: ErrorDeEjecucion;

  constructor(clase: ClaseErrorEjecucion, mensaje: string, pos: Posicion) {
    super(mensaje);
    this.detalle = { clase, mensaje, linea: pos.linea, columna: pos.columna };
  }
}

export interface PasoInterprete {
  readonly evento: 'sentencia' | 'llamada' | 'retorno' | 'escribe' | 'bucle' | 'error';
  readonly descripcion: string;
  readonly linea: number;
  readonly columna: number;
  readonly presupuestoGastado: number;
  readonly salida: readonly string[];
  readonly entorno: readonly string[];
  readonly claseError?: ClaseErrorEjecucion;
}

function formatearValor(v: Valor): string {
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
      return `fn ${v.nombre}`;
    case 'estructura':
      return `${v.nombre} { ${v.campos.map(formatearValor).join(', ')} }`;
  }
}

function particulaAValor(p: Particula): ValorEstructura {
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

function entDe(v: Valor | undefined): bigint {
  return v?.clase === 'ent' ? v.valor : 0n;
}

function numDe(v: Valor | undefined): number {
  return v?.clase === 'num' ? v.valor : 0;
}

function boolDe(v: Valor | undefined): boolean {
  return v?.clase === 'bool' ? v.valor : false;
}

function textoDe(v: Valor | undefined): string {
  return v?.clase === 'texto' ? v.valor : '';
}

function valorAParticula(v: Valor): Particula {
  const campos = v.clase === 'estructura' ? v.campos : [];
  return {
    id: entDe(campos[0]),
    x: numDe(campos[1]),
    y: numDe(campos[2]),
    vx: numDe(campos[3]),
    vy: numDe(campos[4]),
    edad: entDe(campos[5]),
  };
}

class Interprete {
  private readonly analisis: ProgramaAnalizado;
  private readonly globales: Valor[];
  private readonly salida: string[] = [];
  private readonly limitePresupuesto: number;
  private presupuestoGastado = 0;
  private readonly traza: PasoInterprete[] | null;
  private readonly maxTraza: number;
  private readonly pilaMarcos: Marco[] = [];

  constructor(
    analisis: ProgramaAnalizado,
    opciones: OpcionesAnfitrion,
    grabarTraza: boolean,
    maxTraza = 5000,
  ) {
    this.analisis = analisis;
    this.limitePresupuesto = opciones.presupuesto ?? PRESUPUESTO_MAXIMO;
    this.traza = grabarTraza ? [] : null;
    this.maxTraza = maxTraza;
    this.globales = new Array<Valor>(analisis.resolucion.totalGlobales).fill(VALOR_NADA);
    this.globales[RANURA_RADIO] = { clase: 'num', valor: opciones.radio ?? 1.0 };
    this.globales[RANURA_LADO] = { clase: 'num', valor: opciones.lado ?? 100.0 };
    for (const nativa of NATIVAS_SIMPLES) {
      const simId = analisis.resolucion.simbolosPredefinidos.get(nativa);
      const sim = simId !== undefined ? analisis.resolucion.simbolos.get(simId) : undefined;
      if (sim !== undefined) this.globales[sim.ranura] = { clase: 'nativa', id: nativa };
    }
  }

  private reiniciarPresupuesto(): void {
    this.presupuestoGastado = 0;
  }

  private gastar(pos: Posicion): void {
    if (this.presupuestoGastado >= this.limitePresupuesto) {
      throw new FalloEjecucion(
        'presupuesto-agotado',
        `presupuesto agotado tras ${this.limitePresupuesto} unidades`,
        pos,
      );
    }
    this.presupuestoGastado += 1;
  }

  private instantaneaEntorno(): readonly string[] {
    const marco = this.pilaMarcos[this.pilaMarcos.length - 1];
    if (marco === undefined) return [];
    const lineas: string[] = [];
    for (const [simId, celda] of marco.locales) {
      const sim = this.analisis.resolucion.simbolos.get(simId);
      if (sim !== undefined) lineas.push(`${sim.nombre} = ${formatearValor(celda.valor)}`);
    }
    return lineas;
  }

  private anotar(
    evento: PasoInterprete['evento'],
    descripcion: string,
    pos: Posicion,
    claseError?: ClaseErrorEjecucion,
  ): void {
    if (this.traza === null || this.traza.length >= this.maxTraza) return;
    this.traza.push({
      evento,
      descripcion,
      linea: pos.linea,
      columna: pos.columna,
      presupuestoGastado: this.presupuestoGastado,
      salida: [...this.salida],
      entorno: this.instantaneaEntorno(),
      ...(claseError !== undefined ? { claseError } : {}),
    });
  }

  private ranuraDeDeclaracion(nodoId: number): number {
    const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(nodoId);
    const sim = simId !== undefined ? this.analisis.resolucion.simbolos.get(simId) : undefined;
    return sim?.ranura ?? -1;
  }

  private atrapar<T>(
    fn: () => T,
  ): { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly error: ErrorDeEjecucion } {
    try {
      return { ok: true, valor: fn() };
    } catch (err) {
      if (err instanceof FalloEjecucion) {
        this.anotar(
          'error',
          err.detalle.mensaje,
          { linea: err.detalle.linea, columna: err.detalle.columna, desplazamiento: 0 },
          err.detalle.clase,
        );
        return { ok: false, error: err.detalle };
      }
      throw err;
    }
  }

  inicializarGlobales(): ErrorDeEjecucion | null {
    for (const decl of this.analisis.programa.declaraciones) {
      if (decl.clase === 'estructura') continue;
      const ranura = this.ranuraDeDeclaracion(decl.id);
      if (decl.clase === 'funcion' || decl.clase === 'regla') {
        this.globales[ranura] = {
          clase: 'clausura',
          nodoId: decl.id,
          nombre: decl.nombre,
          cuerpo: decl.cuerpo,
          capturas: [],
        };
      } else {
        this.reiniciarPresupuesto();
        const r = this.atrapar(() => this.evaluar(decl.valor));
        if (!r.ok) return r.error;
        this.globales[ranura] = r.valor;
      }
    }
    return null;
  }

  ejecutarPrincipal(): { readonly resultado: ResultadoEjecucion; readonly traza: readonly PasoInterprete[] } {
    const traza = this.traza ?? [];
    const errInit = this.inicializarGlobales();
    if (errInit !== null) {
      return {
        resultado: { salida: this.salida, error: errInit, presupuestoGastado: this.presupuestoGastado },
        traza,
      };
    }
    const principal = this.analisis.programa.declaraciones.find(
      (d): d is DeclaracionFuncion => d.clase === 'funcion' && d.nombre === 'principal',
    );
    if (principal === undefined) {
      return {
        resultado: { salida: this.salida, error: null, presupuestoGastado: this.presupuestoGastado },
        traza,
      };
    }
    this.reiniciarPresupuesto();
    const clausura = this.globales[this.ranuraDeDeclaracion(principal.id)];
    const r = this.atrapar(() => {
      if (clausura?.clase === 'clausura') this.llamarClausura(clausura, [], principal.tramo.inicio);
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
    const reglas = this.analisis.programa.declaraciones.filter(
      (d): d is DeclaracionRegla => d.clase === 'regla',
    );
    const resultado: Particula[] = [];
    const errores: ErrorDeRegla[] = [];
    const presupuestos: number[] = [];

    for (const p0 of particulas) {
      let actual = redondearParticula(p0);
      for (const regla of reglas) {
        const clausura = this.globales[this.ranuraDeDeclaracion(regla.id)];
        if (clausura?.clase !== 'clausura') continue;
        this.reiniciarPresupuesto();
        const r = this.atrapar(() =>
          this.llamarClausura(
            clausura,
            [particulaAValor(actual), { clase: 'num', valor: dt }],
            regla.tramo.inicio,
          ),
        );
        presupuestos.push(this.presupuestoGastado);
        if (!r.ok) {
          errores.push({ regla: regla.nombre, particulaId: actual.id, error: r.error });
          break;
        }
        const siguiente = valorAParticula(r.valor);
        if (siguiente.id !== actual.id) {
          errores.push({
            regla: regla.nombre,
            particulaId: actual.id,
            error: {
              clase: 'id-cambiado',
              mensaje: `la regla «${regla.nombre}» cambió el id de la partícula ${actual.id.toString()}`,
              linea: regla.tramo.inicio.linea,
              columna: regla.tramo.inicio.columna,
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

  private llamarClausura(clausura: ValorClausura, args: readonly Valor[], posLlamada: Posicion): Valor {
    this.gastar(posLlamada);
    const locales = new Map<number, Celda>();
    const idsParams = this.analisis.resolucion.simbolosDeParametros.get(clausura.nodoId) ?? [];
    for (let i = 0; i < idsParams.length; i += 1) {
      const simId = idsParams[i];
      const arg = args[i];
      if (simId !== undefined && arg !== undefined) locales.set(simId, { valor: arg });
    }
    const marco: Marco = { nombre: clausura.nombre, locales, capturas: clausura.capturas };
    this.pilaMarcos.push(marco);
    this.anotar('llamada', `llama a ${clausura.nombre}`, posLlamada);
    try {
      const devuelto = this.ejecutarBloque(clausura.cuerpo);
      const resultado = devuelto ?? VALOR_NADA;
      this.anotar(
        'retorno',
        devuelto !== null ? `devuelve ${formatearValor(resultado)}` : `vuelve de ${clausura.nombre}`,
        clausura.cuerpo.tramo.fin,
      );
      return resultado;
    } finally {
      this.pilaMarcos.pop();
    }
  }

  private ejecutarBloque(bloque: Bloque): Valor | null {
    for (const sent of bloque.sentencias) {
      const devuelto = this.ejecutarSentencia(sent);
      if (devuelto !== null) return devuelto;
    }
    return null;
  }

  private ejecutarSentencia(sent: Sentencia): Valor | null {
    const marco = this.pilaMarcos[this.pilaMarcos.length - 1];
    switch (sent.clase) {
      case 'ligadura': {
        const valor = this.evaluar(sent.valor);
        const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(sent.id);
        if (marco !== undefined && simId !== undefined) {
          marco.locales.set(simId, { valor });
        }
        this.anotar(
          'sentencia',
          `${sent.mutable ? 'var' : 'sea'} ${sent.nombre} = ${formatearValor(valor)}`,
          sent.tramo.inicio,
        );
        return null;
      }
      case 'asignacion': {
        const valor = this.evaluar(sent.valor);
        const uso = this.analisis.resolucion.usos.get(sent.id);
        if (marco !== undefined && uso?.clase === 'simbolo') {
          if (uso.indiceCaptura !== null) {
            const celda = marco.capturas[uso.indiceCaptura];
            if (celda !== undefined) celda.valor = valor;
          } else {
            const celda = marco.locales.get(uso.simboloId);
            if (celda !== undefined) celda.valor = valor;
          }
        }
        this.anotar('sentencia', `${sent.nombre} = ${formatearValor(valor)}`, sent.tramo.inicio);
        return null;
      }
      case 'si': {
        const cond = this.evaluar(sent.condicion);
        if (cond.clase === 'bool' && cond.valor) {
          return this.ejecutarBloque(sent.entonces);
        }
        if (sent.sino !== null) {
          return sent.sino.clase === 'bloque'
            ? this.ejecutarBloque(sent.sino)
            : this.ejecutarSentencia(sent.sino);
        }
        return null;
      }
      case 'para': {
        const vDesde = this.evaluar(sent.desde);
        const vHasta = this.evaluar(sent.hasta);
        if (vDesde.clase !== 'ent' || vHasta.clase !== 'ent') return null;
        const simId = this.analisis.resolucion.simbolosPorDeclaracion.get(sent.id);
        for (let i = vDesde.valor; i < vHasta.valor; i += 1n) {
          this.gastar(sent.tramo.inicio);
          if (marco !== undefined && simId !== undefined) {
            // Cada vuelta crea su propia celda por si una clausura captura la variable de bucle.
            marco.locales.set(simId, { valor: { clase: 'ent', valor: i } });
          }
          this.anotar('bucle', `para ${sent.variable} = ${i.toString()}`, sent.tramo.inicio);
          const devuelto = this.ejecutarBloque(sent.cuerpo);
          if (devuelto !== null) return devuelto;
        }
        return null;
      }
      case 'devuelve':
        return sent.valor !== null ? this.evaluar(sent.valor) : VALOR_NADA;
      case 'expresion':
        this.evaluar(sent.expresion);
        return null;
    }
  }

  private evaluar(expr: Expresion): Valor {
    switch (expr.clase) {
      case 'entero':
        return { clase: 'ent', valor: expr.valor };
      case 'real':
        return { clase: 'num', valor: expr.valor };
      case 'texto':
        return { clase: 'texto', valor: expr.valor };
      case 'bool':
        return { clase: 'bool', valor: expr.valor };
      case 'identificador': {
        const uso = this.analisis.resolucion.usos.get(expr.id);
        if (uso?.clase !== 'simbolo') return VALOR_NADA;
        const marco = this.pilaMarcos[this.pilaMarcos.length - 1];
        if (uso.indiceCaptura !== null && marco !== undefined) {
          return marco.capturas[uso.indiceCaptura]?.valor ?? VALOR_NADA;
        }
        const sim = this.analisis.resolucion.simbolos.get(uso.simboloId);
        if (sim === undefined) return VALOR_NADA;
        if (sim.funcionDuenaId !== null && marco !== undefined) {
          return marco.locales.get(sim.id)?.valor ?? VALOR_NADA;
        }
        return this.globales[sim.ranura] ?? VALOR_NADA;
      }
      case 'unaria': {
        const v = this.evaluar(expr.operando);
        if (expr.operador === 'no') {
          return { clase: 'bool', valor: !boolDe(v) };
        }
        if (v.clase === 'ent') {
          const r = negarEnt(v.valor);
          if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, expr.tramoOperador.inicio);
          return { clase: 'ent', valor: r.valor };
        }
        return { clase: 'num', valor: -numDe(v) };
      }
      case 'binaria':
        return this.evaluarBinaria(expr);
      case 'llamada': {
        const nativa = this.analisis.tipos.nativasPorLlamada.get(expr.id);
        if (nativa !== undefined) {
          const args = expr.argumentos.map((a) => this.evaluar(a));
          return this.llamarNativa(nativa, args, expr.tramo.inicio);
        }
        const fnVal = this.evaluar(expr.funcion);
        const args = expr.argumentos.map((a) => this.evaluar(a));
        if (fnVal.clase === 'nativa') {
          return this.llamarNativa(fnVal.id, args, expr.tramo.inicio);
        }
        return fnVal.clase === 'clausura' ? this.llamarClausura(fnVal, args, expr.tramo.inicio) : VALOR_NADA;
      }
      case 'campo': {
        const obj = this.evaluar(expr.objeto);
        if (obj.clase !== 'estructura') return VALOR_NADA;
        const est = this.analisis.tipos.estructurasPorId.get(obj.idEstructura);
        const idx = est?.campos.findIndex((c) => c.nombre === expr.campo) ?? -1;
        return obj.campos[idx] ?? VALOR_NADA;
      }
      case 'literal-estructura': {
        const est = this.analisis.tipos.estructuras.get(expr.nombre);
        if (est === undefined) return VALOR_NADA;
        const valores = new Array<Valor>(est.campos.length).fill(VALOR_NADA);
        // Evalúa en el orden exacto escrito en el código fuente.
        for (const init of expr.campos) {
          const val = this.evaluar(init.valor);
          const idx = est.campos.findIndex((c) => c.nombre === init.nombre);
          if (idx !== -1) valores[idx] = val;
        }
        return { clase: 'estructura', idEstructura: est.idEstructura, nombre: est.nombre, campos: valores };
      }
      case 'con': {
        const base = this.evaluar(expr.base);
        if (base.clase !== 'estructura') return VALOR_NADA;
        const est = this.analisis.tipos.estructurasPorId.get(base.idEstructura);
        if (est === undefined) return base;
        const copia = [...base.campos];
        for (const init of expr.campos) {
          const val = this.evaluar(init.valor);
          const idx = est.campos.findIndex((c) => c.nombre === init.nombre);
          if (idx !== -1) copia[idx] = val;
        }
        return { clase: 'estructura', idEstructura: base.idEstructura, nombre: base.nombre, campos: copia };
      }
      case 'funcion-anonima': {
        const desc = this.analisis.resolucion.funciones.get(expr.id);
        const marco = this.pilaMarcos[this.pilaMarcos.length - 1];
        const capturas: Celda[] = [];
        if (desc !== undefined && marco !== undefined) {
          for (const cap of desc.capturas) {
            const celda = cap.esLocal ? marco.locales.get(cap.simboloId) : marco.capturas[cap.indice];
            if (celda !== undefined) capturas.push(celda);
          }
        }
        return {
          clase: 'clausura',
          nodoId: expr.id,
          nombre: desc?.nombre ?? `clausura#${expr.id}`,
          cuerpo: expr.cuerpo,
          capturas,
        };
      }
    }
  }

  private evaluarBinaria(expr: Extract<Expresion, { readonly clase: 'binaria' }>): Valor {
    const op = expr.operador;
    if (op === 'y') {
      const izq = this.evaluar(expr.izquierdo);
      return boolDe(izq) ? this.evaluar(expr.derecho) : { clase: 'bool', valor: false };
    }
    if (op === 'o') {
      const izq = this.evaluar(expr.izquierdo);
      return boolDe(izq) ? { clase: 'bool', valor: true } : this.evaluar(expr.derecho);
    }

    const izq = this.evaluar(expr.izquierdo);
    const der = this.evaluar(expr.derecho);
    const pos = expr.tramoOperador.inicio;

    if (op === '++') {
      return { clase: 'texto', valor: `${textoDe(izq)}${textoDe(der)}` };
    }
    if (op === '==' || op === '!=') {
      const iguales =
        izq.clase === 'ent'
          ? izq.valor === entDe(der)
          : izq.clase === 'num'
            ? izq.valor === numDe(der)
            : izq.clase === 'bool'
              ? izq.valor === boolDe(der)
              : textoDe(izq) === textoDe(der);
      return { clase: 'bool', valor: op === '==' ? iguales : !iguales };
    }
    if (izq.clase === 'ent') {
      const a = izq.valor;
      const b = entDe(der);
      switch (op) {
        case '+': {
          const r = sumarEnt(a, b);
          if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, pos);
          return { clase: 'ent', valor: r.valor };
        }
        case '-': {
          const r = restarEnt(a, b);
          if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, pos);
          return { clase: 'ent', valor: r.valor };
        }
        case '*': {
          const r = multiplicarEnt(a, b);
          if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, pos);
          return { clase: 'ent', valor: r.valor };
        }
        case '/': {
          const r = dividirEnt(a, b);
          if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, pos);
          return { clase: 'ent', valor: r.valor };
        }
        case '%': {
          const r = moduloEnt(a, b);
          if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, pos);
          return { clase: 'ent', valor: r.valor };
        }
        case '<':
          return { clase: 'bool', valor: a < b };
        case '<=':
          return { clase: 'bool', valor: a <= b };
        case '>':
          return { clase: 'bool', valor: a > b };
        case '>=':
          return { clase: 'bool', valor: a >= b };
      }
    }
    const a = numDe(izq);
    const b = numDe(der);
    switch (op) {
      case '+':
        return { clase: 'num', valor: a + b };
      case '-':
        return { clase: 'num', valor: a - b };
      case '*':
        return { clase: 'num', valor: a * b };
      case '/':
        return { clase: 'num', valor: a / b };
      case '%':
        return { clase: 'num', valor: a % b };
      case '<':
        return { clase: 'bool', valor: a < b };
      case '<=':
        return { clase: 'bool', valor: a <= b };
      case '>':
        return { clase: 'bool', valor: a > b };
      case '>=':
        return { clase: 'bool', valor: a >= b };
    }
  }

  private llamarNativa(id: IdNativaResuelta, args: readonly Valor[], pos: Posicion): Valor {
    const [a0, a1] = args;
    switch (id) {
      case 'escribe': {
        const linea = textoDe(a0);
        this.salida.push(linea);
        this.anotar('escribe', `escribe ${JSON.stringify(linea)}`, pos);
        return VALOR_NADA;
      }
      case 'texto_e':
        return { clase: 'texto', valor: entDe(a0).toString() };
      case 'texto_n':
        return { clase: 'texto', valor: formatearNum(numDe(a0)) };
      case 'texto_b':
        return { clase: 'texto', valor: boolDe(a0) ? 'cierto' : 'falso' };
      case 'texto_t':
        return { clase: 'texto', valor: textoDe(a0) };
      case 'raiz':
        return { clase: 'num', valor: Math.sqrt(numDe(a0)) };
      case 'suelo':
        return { clase: 'num', valor: Math.floor(numDe(a0)) };
      case 'num':
        return { clase: 'num', valor: Number(entDe(a0)) };
      case 'ent': {
        const r = convertirNumAEnt(numDe(a0));
        if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, pos);
        return { clase: 'ent', valor: r.valor };
      }
      case 'abs_e': {
        const r = absEnt(entDe(a0));
        if (!r.ok) throw new FalloEjecucion(r.clase, r.mensaje, pos);
        return { clase: 'ent', valor: r.valor };
      }
      case 'abs_n':
        return { clase: 'num', valor: Math.abs(numDe(a0)) };
      case 'min_e': {
        const x = entDe(a0);
        const y = entDe(a1);
        return { clase: 'ent', valor: x < y ? x : y };
      }
      case 'min_n':
        return { clase: 'num', valor: minNum(numDe(a0), numDe(a1)) };
      case 'max_e': {
        const x = entDe(a0);
        const y = entDe(a1);
        return { clase: 'ent', valor: x > y ? x : y };
      }
      case 'max_n':
        return { clase: 'num', valor: maxNum(numDe(a0), numDe(a1)) };
    }
  }
}

export function ejecutarInterprete(
  analisis: ProgramaAnalizado,
  opciones: OpcionesAnfitrion = {},
): ResultadoEjecucion {
  return new Interprete(analisis, opciones, false).ejecutarPrincipal().resultado;
}

export function aplicarReglasInterprete(
  analisis: ProgramaAnalizado,
  particulas: readonly Particula[],
  dt: number,
  opciones: OpcionesAnfitrion = {},
): ResultadoPasoParticulas {
  return new Interprete(analisis, opciones, false).aplicarReglas(particulas, dt);
}

/* -------------------------------------------------------------------------- */
/* Motor paso a paso (`ins-interprete-de-l`)                                  */
/* -------------------------------------------------------------------------- */

export interface ConfiguracionInterprete {
  readonly fuente: string;
  readonly opciones?: OpcionesAnfitrion;
}

export interface EstadoInterprete {
  readonly traza: readonly PasoInterprete[];
  readonly paso: number;
  readonly salida: readonly string[];
  readonly entorno: readonly string[];
  readonly presupuestoGastado: number;
  readonly error: ErrorDeEjecucion | null;
  readonly erroresAnalisis: readonly string[];
  readonly terminado: boolean;
}

export type AccionInterprete = 'avanzar';

export type SucesoInterprete =
  | { readonly tipo: 'paso'; readonly paso: PasoInterprete }
  | { readonly tipo: 'sin-efecto'; readonly motivo: string };

export const motorInterprete: Motor<
  ConfiguracionInterprete,
  EstadoInterprete,
  AccionInterprete,
  SucesoInterprete
> = {
  id: 'ins-interprete-de-l',

  iniciar: ({ fuente, opciones = {} }) => {
    const analisis = analizarPrograma(fuente);
    if (analisis.errores.length > 0) {
      return {
        traza: [],
        paso: 0,
        salida: [],
        entorno: [],
        presupuestoGastado: 0,
        error: null,
        erroresAnalisis: analisis.errores.map((e) => e.mensaje),
        terminado: true,
      };
    }
    const { resultado, traza } = new Interprete(analisis, opciones, true).ejecutarPrincipal();
    return {
      traza,
      paso: 0,
      salida: traza.length === 0 ? resultado.salida : [],
      entorno: [],
      presupuestoGastado: traza.length === 0 ? resultado.presupuestoGastado : 0,
      error: traza.length === 0 ? resultado.error : null,
      erroresAnalisis: [],
      terminado: traza.length === 0,
    };
  },

  reducir: (estado, _accion) => {
    if (estado.terminado) {
      return {
        estado,
        sucesos: [{ tipo: 'sin-efecto', motivo: 'La ejecución del intérprete ya ha terminado.' }],
      };
    }
    const pasoActual = estado.traza[estado.paso];
    if (pasoActual === undefined) return { estado: { ...estado, terminado: true }, sucesos: [] };
    const siguientePaso = estado.paso + 1;
    return {
      estado: {
        ...estado,
        paso: siguientePaso,
        salida: pasoActual.salida,
        entorno: pasoActual.entorno,
        presupuestoGastado: pasoActual.presupuestoGastado,
        error:
          pasoActual.evento === 'error'
            ? {
                clase: pasoActual.claseError ?? 'desbordamiento',
                mensaje: pasoActual.descripcion,
                linea: pasoActual.linea,
                columna: pasoActual.columna,
              }
            : estado.error,
        terminado: siguientePaso >= estado.traza.length,
      },
      sucesos: [{ tipo: 'paso', paso: pasoActual }],
    };
  },

  siguiente: (estado) => (estado.terminado ? null : 'avanzar'),

  momento: (estado) => estado.paso,

  narrar: (suceso) => {
    if (suceso.tipo === 'sin-efecto') return { texto: suceso.motivo };
    const { paso } = suceso;
    return { texto: `Línea ${paso.linea}, columna ${paso.columna}: ${paso.descripcion}.` };
  },

  piezas: (estado) => ['presupuesto', 'salida', ...estado.entorno.map((_, i) => `celda-${i}`)],

  examinar: (estado, id): PiezaViva | null => {
    if (id === 'presupuesto') {
      return {
        id,
        padre: null,
        nombre: 'Presupuesto',
        valor: `${estado.presupuestoGastado} / ${PRESUPUESTO_MAXIMO}`,
        explicacion: 'Unidades gastadas por llamadas a funciones y vueltas de `para`.',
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
    if (id.startsWith('celda-')) {
      const idx = Number.parseInt(id.slice('celda-'.length), 10);
      const entrada = estado.entorno[idx];
      if (entrada === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Variable local ${idx}`,
        valor: entrada,
        explicacion: 'Celda viva en el marco actual del intérprete.',
        partes: [],
        relaciones: [],
      };
    }
    return null;
  },

  invariantes: [
    {
      nombre: 'el presupuesto gastado nunca es negativo ni supera el máximo',
      seCumple: (e) => e.presupuestoGastado >= 0 && e.presupuestoGastado <= PRESUPUESTO_MAXIMO,
    },
    {
      nombre: 'el paso no supera la traza grabada',
      seCumple: (e) => e.paso >= 0 && e.paso <= e.traza.length,
    },
  ],
};
