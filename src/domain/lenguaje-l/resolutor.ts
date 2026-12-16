/**
 * Resolutor de nombres y ámbitos léxicos de L, más su motor paso a paso (`ins-resolutor-de-nombres-de-l`).
 *
 * Recorre el AST manteniendo una pila de bloques, asigna ranuras a cada variable, marca las
 * variables capturadas por clausuras y garantiza que ninguna función se vea a sí misma.
 */
import type { Motor, PiezaViva } from '../laboratorios/nucleo/motor.ts';
import type {
  Bloque,
  Declaracion,
  Expresion,
  Parametro,
  Programa,
  Sentencia,
  SentenciaLigadura,
} from './ast.ts';
import { TRAMO_CERO, formatearPosicion, type ErrorDeL, type Tramo } from './posicion.ts';
import { analizarCodigo } from './sintactico.ts';
import {
  NATIVAS_SIMPLES,
  NATIVAS_SOBRECARGADAS,
  type NombreNativaSimple,
  type NombreNativaSobrecargada,
} from './tipos.ts';

export type OrigenSimbolo = 'anfitrion' | 'nativa' | 'global' | 'parametro' | 'local' | 'para';

export interface Simbolo {
  readonly id: number;
  readonly nombre: string;
  readonly origen: OrigenSimbolo;
  readonly mutable: boolean;
  readonly ranura: number;
  readonly capturada: boolean;
  /** Nodo id de la función que posee esta variable, o `null` si es global/anfitrión/nativa. */
  readonly funcionDuenaId: number | null;
  readonly tramo: Tramo;
}

export interface CapturaDeFuncion {
  readonly esLocal: boolean;
  readonly indice: number;
  readonly nombre: string;
  readonly simboloId: number;
}

export interface DescriptorFuncion {
  readonly nodoId: number;
  readonly nombre: string;
  readonly totalRanurasLocales: number;
  readonly capturas: readonly CapturaDeFuncion[];
}

export type ResolucionDeUso =
  | {
      readonly clase: 'simbolo';
      readonly simboloId: number;
      readonly indiceCaptura: number | null;
    }
  | {
      readonly clase: 'sobrecargada';
      readonly nombre: NombreNativaSobrecargada;
    };

export interface PasoResolucion {
  readonly clase: 'abre-ambito' | 'cierra-ambito' | 'declara' | 'resuelve' | 'captura' | 'error';
  readonly detalle: string;
  readonly tramo: Tramo;
}

export interface ResultadoResolucion {
  readonly simbolos: ReadonlyMap<number, Simbolo>;
  /** Identificador de símbolo asignado a cada declaración (ligadura, función, regla o `para`). */
  readonly simbolosPorDeclaracion: ReadonlyMap<number, number>;
  /** Identificadores de símbolo de los parámetros de cada función/regla/clausura. */
  readonly simbolosDeParametros: ReadonlyMap<number, readonly number[]>;
  /** Resolución de cada identificador o asignación (por `nodo.id`). */
  readonly usos: ReadonlyMap<number, ResolucionDeUso>;
  /** Metadatos de ranuras y capturas por cada función (por `nodo.id`). */
  readonly funciones: ReadonlyMap<number, DescriptorFuncion>;
  /** Ranura global de las constantes y nativas simples predeclaradas. */
  readonly simbolosPredefinidos: ReadonlyMap<string, number>;
  readonly totalGlobales: number;
  readonly errores: readonly ErrorDeL[];
  readonly traza: readonly PasoResolucion[];
}

export const RANURA_RADIO = 0;
export const RANURA_LADO = 1;

interface SimboloInterno {
  readonly id: number;
  readonly nombre: string;
  readonly origen: OrigenSimbolo;
  readonly mutable: boolean;
  readonly ranura: number;
  capturada: boolean;
  readonly funcionDuenaId: number | null;
  readonly tramo: Tramo;
}

interface ContextoFuncion {
  readonly nodoId: number;
  readonly nombre: string;
  readonly ambitos: Map<string, SimboloInterno>[];
  readonly capturas: CapturaDeFuncion[];
  ranurasActivas: number;
  maxRanuras: number;
}

const CONJUNTO_SOBRECARGADAS: ReadonlyMap<string, NombreNativaSobrecargada> = new Map(
  NATIVAS_SOBRECARGADAS.map((n) => [n, n]),
);

class Resolutor {
  private readonly simbolos = new Map<number, SimboloInterno>();
  private readonly simbolosPorDeclaracion = new Map<number, number>();
  private readonly simbolosDeParametros = new Map<number, readonly number[]>();
  private readonly usos = new Map<number, ResolucionDeUso>();
  private readonly funciones = new Map<number, DescriptorFuncion>();
  private readonly simbolosPredefinidos = new Map<string, number>();
  private readonly preludio = new Map<string, SimboloInterno>();
  private readonly globales = new Map<string, SimboloInterno>();
  private readonly pilaFunciones: ContextoFuncion[] = [];
  private readonly errores: ErrorDeL[] = [];
  private readonly traza: PasoResolucion[] = [];
  private siguienteSimboloId = 1;
  private siguienteRanuraGlobal = 0;

  constructor() {
    this.registrarPredefinido('RADIO', 'anfitrion');
    this.registrarPredefinido('LADO', 'anfitrion');
    for (const nativa of NATIVAS_SIMPLES) {
      this.registrarPredefinido(nativa, 'nativa');
    }
  }

  private registrarPredefinido(nombre: string, origen: 'anfitrion' | 'nativa'): void {
    const id = this.siguienteSimboloId;
    this.siguienteSimboloId += 1;
    const ranura = this.siguienteRanuraGlobal;
    this.siguienteRanuraGlobal += 1;
    const sim: SimboloInterno = {
      id,
      nombre,
      origen,
      mutable: false,
      ranura,
      capturada: false,
      funcionDuenaId: null,
      tramo: TRAMO_CERO,
    };
    this.simbolos.set(id, sim);
    this.preludio.set(nombre, sim);
    this.simbolosPredefinidos.set(nombre, id);
  }

  private error(codigo: string, mensaje: string, motivo: string, sugerencia: string, tramo: Tramo): void {
    this.errores.push({ etapa: 'resolutor', codigo, mensaje, motivo, sugerencia, tramo });
    this.traza.push({ clase: 'error', detalle: mensaje, tramo });
  }

  private declararGlobal(nombre: string, tramo: Tramo, nodoId: number): number {
    if (this.globales.has(nombre)) {
      this.error(
        'nombre-duplicado',
        `«${nombre}» ya está declarado en este bloque`,
        'en el mismo ámbito no puede haber dos declaraciones con el mismo nombre',
        'cambia el nombre de una de las dos declaraciones',
        tramo,
      );
      return this.globales.get(nombre)?.id ?? 0;
    }
    const id = this.siguienteSimboloId;
    this.siguienteSimboloId += 1;
    const ranura = this.siguienteRanuraGlobal;
    this.siguienteRanuraGlobal += 1;
    const sim: SimboloInterno = {
      id,
      nombre,
      origen: 'global',
      mutable: false,
      ranura,
      capturada: false,
      funcionDuenaId: null,
      tramo,
    };
    this.simbolos.set(id, sim);
    this.globales.set(nombre, sim);
    this.simbolosPorDeclaracion.set(nodoId, id);
    this.traza.push({ clase: 'declara', detalle: `global ${nombre} -> ranura ${ranura}`, tramo });
    return id;
  }

  private declararLocal(
    ctx: ContextoFuncion,
    nombre: string,
    origen: 'parametro' | 'local' | 'para',
    mutable: boolean,
    tramo: Tramo,
    nodoId: number | null,
  ): number {
    const ambitoActual = ctx.ambitos[ctx.ambitos.length - 1];
    if (ambitoActual === undefined) return 0;
    if (ambitoActual.has(nombre)) {
      this.error(
        'nombre-duplicado',
        `«${nombre}» ya está declarado en este bloque`,
        'dentro del mismo bloque cada variable debe tener un nombre distinto',
        'renombra la variable o declárala en un bloque interior si quieres ocultar la anterior',
        tramo,
      );
      return ambitoActual.get(nombre)?.id ?? 0;
    }
    const id = this.siguienteSimboloId;
    this.siguienteSimboloId += 1;
    const ranura = ctx.ranurasActivas;
    ctx.ranurasActivas += 1;
    if (ctx.ranurasActivas > ctx.maxRanuras) ctx.maxRanuras = ctx.ranurasActivas;
    const sim: SimboloInterno = {
      id,
      nombre,
      origen,
      mutable,
      ranura,
      capturada: false,
      funcionDuenaId: ctx.nodoId,
      tramo,
    };
    this.simbolos.set(id, sim);
    ambitoActual.set(nombre, sim);
    if (nodoId !== null) this.simbolosPorDeclaracion.set(nodoId, id);
    this.traza.push({
      clase: 'declara',
      detalle: `${origen} ${nombre} -> ranura ${ranura} (en ${ctx.nombre})`,
      tramo,
    });
    return id;
  }

  private buscarEnLocales(ctx: ContextoFuncion, nombre: string): SimboloInterno | null {
    for (let i = ctx.ambitos.length - 1; i >= 0; i -= 1) {
      const sim = ctx.ambitos[i]?.get(nombre);
      if (sim !== undefined) return sim;
    }
    return null;
  }

  private anadirCaptura(ctx: ContextoFuncion, captura: CapturaDeFuncion, tramo: Tramo): number {
    const existente = ctx.capturas.findIndex((c) => c.simboloId === captura.simboloId);
    if (existente !== -1) return existente;
    const idx = ctx.capturas.length;
    ctx.capturas.push(captura);
    this.traza.push({
      clase: 'captura',
      detalle: `${ctx.nombre} captura «${captura.nombre}» (${captura.esLocal ? 'local' : 'captura'} ${captura.indice}) -> captura ${idx}`,
      tramo,
    });
    return idx;
  }

  private resolverEnPila(
    idxFn: number,
    nombre: string,
    tramo: Tramo,
  ): { readonly simbolo: SimboloInterno; readonly indiceCaptura: number | null } | null {
    const ctx = this.pilaFunciones[idxFn];
    if (ctx === undefined) return null;
    const local = this.buscarEnLocales(ctx, nombre);
    if (local !== null) return { simbolo: local, indiceCaptura: null };
    if (idxFn === 0) return null;

    const enExterior = this.resolverEnPila(idxFn - 1, nombre, tramo);
    if (enExterior === null) return null;

    if (enExterior.indiceCaptura === null) {
      enExterior.simbolo.capturada = true;
      const idxCap = this.anadirCaptura(
        ctx,
        {
          esLocal: true,
          indice: enExterior.simbolo.ranura,
          nombre,
          simboloId: enExterior.simbolo.id,
        },
        tramo,
      );
      return { simbolo: enExterior.simbolo, indiceCaptura: idxCap };
    }

    const idxCap = this.anadirCaptura(
      ctx,
      {
        esLocal: false,
        indice: enExterior.indiceCaptura,
        nombre,
        simboloId: enExterior.simbolo.id,
      },
      tramo,
    );
    return { simbolo: enExterior.simbolo, indiceCaptura: idxCap };
  }

  private resolverNombre(nombre: string, tramo: Tramo): ResolucionDeUso | null {
    if (this.pilaFunciones.length > 0) {
      const hallado = this.resolverEnPila(this.pilaFunciones.length - 1, nombre, tramo);
      if (hallado !== null) {
        this.traza.push({
          clase: 'resuelve',
          detalle:
            hallado.indiceCaptura === null
              ? `«${nombre}» -> local ranura ${hallado.simbolo.ranura}`
              : `«${nombre}» -> captura ${hallado.indiceCaptura}`,
          tramo,
        });
        return {
          clase: 'simbolo',
          simboloId: hallado.simbolo.id,
          indiceCaptura: hallado.indiceCaptura,
        };
      }
    }

    const global = this.globales.get(nombre);
    if (global !== undefined) {
      this.traza.push({ clase: 'resuelve', detalle: `«${nombre}» -> global ${global.ranura}`, tramo });
      return { clase: 'simbolo', simboloId: global.id, indiceCaptura: null };
    }

    const pre = this.preludio.get(nombre);
    if (pre !== undefined) {
      this.traza.push({ clase: 'resuelve', detalle: `«${nombre}» -> ${pre.origen} ${pre.ranura}`, tramo });
      return { clase: 'simbolo', simboloId: pre.id, indiceCaptura: null };
    }

    const sobrecargada = CONJUNTO_SOBRECARGADAS.get(nombre);
    if (sobrecargada !== undefined) {
      this.traza.push({ clase: 'resuelve', detalle: `«${nombre}» -> nativa sobrecargada`, tramo });
      return { clase: 'sobrecargada', nombre: sobrecargada };
    }

    return null;
  }

  resolverPrograma(programa: Programa): ResultadoResolucion {
    this.traza.push({ clase: 'abre-ambito', detalle: 'nivel superior', tramo: programa.tramo });
    for (const decl of programa.declaraciones) {
      this.resolverDeclaracion(decl);
    }
    this.traza.push({ clase: 'cierra-ambito', detalle: 'nivel superior', tramo: programa.tramo });

    const simbolosFinales = new Map<number, Simbolo>();
    for (const [id, s] of this.simbolos) {
      simbolosFinales.set(id, { ...s });
    }
    return {
      simbolos: simbolosFinales,
      simbolosPorDeclaracion: this.simbolosPorDeclaracion,
      simbolosDeParametros: this.simbolosDeParametros,
      usos: this.usos,
      funciones: this.funciones,
      simbolosPredefinidos: this.simbolosPredefinidos,
      totalGlobales: this.siguienteRanuraGlobal,
      errores: this.errores,
      traza: this.traza,
    };
  }

  private resolverDeclaracion(decl: Declaracion): void {
    switch (decl.clase) {
      case 'estructura':
        return;
      case 'ligadura':
        this.resolverExpresion(decl.valor);
        this.declararGlobal(decl.nombre, decl.tramoNombre, decl.id);
        return;
      case 'funcion':
      case 'regla': {
        // Resuelve el cuerpo ANTES de declarar el nombre: ninguna función puede verse a sí misma.
        this.resolverCuerpoFuncion(decl.id, decl.nombre, decl.parametros, decl.cuerpo, decl.tramo);
        this.declararGlobal(decl.nombre, decl.tramo, decl.id);
      }
    }
  }

  private resolverCuerpoFuncion(
    nodoId: number,
    nombre: string,
    parametros: readonly Parametro[],
    cuerpo: Bloque,
    tramo: Tramo,
  ): void {
    const ctx: ContextoFuncion = {
      nodoId,
      nombre,
      ambitos: [new Map<string, SimboloInterno>()],
      capturas: [],
      ranurasActivas: 0,
      maxRanuras: 0,
    };
    this.pilaFunciones.push(ctx);
    this.traza.push({ clase: 'abre-ambito', detalle: `función ${nombre}`, tramo });
    const idsParams: number[] = [];
    for (const p of parametros) {
      idsParams.push(this.declararLocal(ctx, p.nombre, 'parametro', false, p.tramo, null));
    }
    this.simbolosDeParametros.set(nodoId, idsParams);
    for (const sent of cuerpo.sentencias) {
      this.resolverSentencia(ctx, sent);
    }
    this.traza.push({ clase: 'cierra-ambito', detalle: `función ${nombre}`, tramo: cuerpo.tramo });
    this.pilaFunciones.pop();
    this.funciones.set(nodoId, {
      nodoId,
      nombre,
      totalRanurasLocales: ctx.maxRanuras,
      capturas: ctx.capturas,
    });
  }

  private resolverBloque(ctx: ContextoFuncion, bloque: Bloque): void {
    const ranurasAntes = ctx.ranurasActivas;
    ctx.ambitos.push(new Map());
    this.traza.push({ clase: 'abre-ambito', detalle: 'bloque', tramo: bloque.tramo });
    for (const sent of bloque.sentencias) {
      this.resolverSentencia(ctx, sent);
    }
    ctx.ambitos.pop();
    ctx.ranurasActivas = ranurasAntes;
    this.traza.push({ clase: 'cierra-ambito', detalle: 'bloque', tramo: bloque.tramo });
  }

  private resolverSentencia(ctx: ContextoFuncion, sent: Sentencia): void {
    switch (sent.clase) {
      case 'ligadura':
        this.resolverLigaduraLocal(ctx, sent);
        return;
      case 'asignacion': {
        this.resolverExpresion(sent.valor);
        const res = this.resolverNombre(sent.nombre, sent.tramoNombre);
        if (res === null) {
          this.error(
            'nombre-no-declarado',
            `${sent.nombre} no está declarado aquí`,
            'toda variable debe declararse antes de asignarle un valor',
            `declara \`var ${sent.nombre} = ...;\` antes de esta línea`,
            sent.tramoNombre,
          );
          return;
        }
        this.usos.set(sent.id, res);
        if (res.clase === 'sobrecargada') {
          this.error(
            'asignacion-inmutable',
            `no se puede asignar a la función nativa «${res.nombre}»`,
            'las funciones de la biblioteca estándar no son variables mutables',
            'elige otro nombre para tu variable `var`',
            sent.tramoNombre,
          );
          return;
        }
        const sim = this.simbolos.get(res.simboloId);
        if (sim !== undefined && !sim.mutable) {
          this.error(
            'asignacion-inmutable',
            `no se puede asignar a «${sent.nombre}» porque no es \`var\``,
            `«${sent.nombre}» es ${motivoInmutable(sim.origen)} y su valor no cambia`,
            'si necesitas modificar esta variable, declárala con `var` dentro de una función',
            sent.tramoNombre,
          );
        }
        return;
      }
      case 'si':
        this.resolverExpresion(sent.condicion);
        this.resolverBloque(ctx, sent.entonces);
        if (sent.sino !== null) {
          if (sent.sino.clase === 'bloque') this.resolverBloque(ctx, sent.sino);
          else this.resolverSentencia(ctx, sent.sino);
        }
        return;
      case 'para': {
        this.resolverExpresion(sent.desde);
        this.resolverExpresion(sent.hasta);
        const ranurasAntes = ctx.ranurasActivas;
        ctx.ambitos.push(new Map());
        this.traza.push({ clase: 'abre-ambito', detalle: `para ${sent.variable}`, tramo: sent.tramo });
        this.declararLocal(ctx, sent.variable, 'para', false, sent.tramoVariable, sent.id);
        for (const s of sent.cuerpo.sentencias) this.resolverSentencia(ctx, s);
        ctx.ambitos.pop();
        ctx.ranurasActivas = ranurasAntes;
        this.traza.push({
          clase: 'cierra-ambito',
          detalle: `para ${sent.variable}`,
          tramo: sent.cuerpo.tramo,
        });
        return;
      }
      case 'devuelve':
        if (sent.valor !== null) this.resolverExpresion(sent.valor);
        return;
      case 'expresion':
        this.resolverExpresion(sent.expresion);
    }
  }

  private resolverLigaduraLocal(ctx: ContextoFuncion, sent: SentenciaLigadura): void {
    this.resolverExpresion(sent.valor);
    this.declararLocal(ctx, sent.nombre, 'local', sent.mutable, sent.tramoNombre, sent.id);
  }

  private resolverExpresion(expr: Expresion): void {
    switch (expr.clase) {
      case 'entero':
      case 'real':
      case 'texto':
      case 'bool':
        return;
      case 'identificador': {
        const res = this.resolverNombre(expr.nombre, expr.tramo);
        if (res === null) {
          this.error(
            'nombre-no-declarado',
            `${expr.nombre} no está declarado aquí`,
            'en L un nombre solo es visible desde su declaración hasta el final de su bloque, y una función no se ve a sí misma',
            'declara el nombre antes de usarlo o revisa si hay una errata',
            expr.tramo,
          );
          return;
        }
        this.usos.set(expr.id, res);
        return;
      }
      case 'unaria':
        this.resolverExpresion(expr.operando);
        return;
      case 'binaria':
        this.resolverExpresion(expr.izquierdo);
        this.resolverExpresion(expr.derecho);
        return;
      case 'llamada':
        this.resolverExpresion(expr.funcion);
        for (const arg of expr.argumentos) this.resolverExpresion(arg);
        return;
      case 'campo':
        this.resolverExpresion(expr.objeto);
        return;
      case 'literal-estructura':
        for (const c of expr.campos) this.resolverExpresion(c.valor);
        return;
      case 'con':
        this.resolverExpresion(expr.base);
        for (const c of expr.campos) this.resolverExpresion(c.valor);
        return;
      case 'funcion-anonima':
        this.resolverCuerpoFuncion(expr.id, `clausura#${expr.id}`, expr.parametros, expr.cuerpo, expr.tramo);
    }
  }
}

function motivoInmutable(origen: OrigenSimbolo): string {
  switch (origen) {
    case 'anfitrion':
      return 'una constante del anfitrión';
    case 'nativa':
      return 'una función de la biblioteca estándar';
    case 'global':
      return 'una declaración inmutable del nivel superior';
    case 'parametro':
      return 'un parámetro de función';
    case 'para':
      return 'la variable de un bucle `para`';
    case 'local':
      return 'una variable inmutable declarada con `sea`';
  }
}

export function resolverPrograma(programa: Programa): ResultadoResolucion {
  return new Resolutor().resolverPrograma(programa);
}

export function esNombreNativaSimple(nombre: string): nombre is NombreNativaSimple {
  return NATIVAS_SIMPLES.some((n) => n === nombre);
}

/* -------------------------------------------------------------------------- */
/* Motor paso a paso (`ins-resolutor-de-nombres-de-l`)                        */
/* -------------------------------------------------------------------------- */

export interface ConfiguracionResolutor {
  readonly fuente: string;
}

export interface EstadoResolutor {
  readonly traza: readonly PasoResolucion[];
  readonly paso: number;
  readonly ambitos: readonly string[];
  readonly errores: readonly ErrorDeL[];
  readonly terminado: boolean;
}

export type AccionResolutor = 'avanzar';

export type SucesoResolutor =
  | { readonly tipo: 'paso'; readonly paso: PasoResolucion }
  | { readonly tipo: 'sin-efecto'; readonly motivo: string };

export const motorResolutor: Motor<
  ConfiguracionResolutor,
  EstadoResolutor,
  AccionResolutor,
  SucesoResolutor
> = {
  id: 'ins-resolutor-de-nombres-de-l',

  iniciar: ({ fuente }) => {
    const sint = analizarCodigo(fuente);
    const res = resolverPrograma(sint.programa);
    return {
      traza: res.traza,
      paso: 0,
      ambitos: [],
      errores: [...sint.errores, ...res.errores],
      terminado: res.traza.length === 0,
    };
  },

  reducir: (estado, _accion) => {
    if (estado.terminado) {
      return {
        estado,
        sucesos: [{ tipo: 'sin-efecto', motivo: 'El resolutor ya recorrió todo el programa.' }],
      };
    }
    const evento = estado.traza[estado.paso];
    if (evento === undefined) return { estado: { ...estado, terminado: true }, sucesos: [] };
    const ambitos =
      evento.clase === 'abre-ambito'
        ? [...estado.ambitos, evento.detalle]
        : evento.clase === 'cierra-ambito'
          ? estado.ambitos.slice(0, -1)
          : estado.ambitos;
    const siguientePaso = estado.paso + 1;
    return {
      estado: {
        ...estado,
        paso: siguientePaso,
        ambitos,
        terminado: siguientePaso >= estado.traza.length,
      },
      sucesos: [{ tipo: 'paso', paso: evento }],
    };
  },

  siguiente: (estado) => (estado.terminado ? null : 'avanzar'),

  momento: (estado) => estado.paso,

  narrar: (suceso) => {
    if (suceso.tipo === 'sin-efecto') return { texto: suceso.motivo };
    const { paso } = suceso;
    return { texto: `[${paso.clase}] ${paso.detalle} (${formatearPosicion(paso.tramo.inicio)}).` };
  },

  piezas: (estado) => [
    'pila-ambitos',
    ...estado.ambitos.map((_, i) => `ambito-${i}`),
    ...estado.errores.map((_, i) => `error-${i}`),
  ],

  examinar: (estado, id): PiezaViva | null => {
    if (id === 'pila-ambitos') {
      return {
        id,
        padre: null,
        nombre: 'Pila de ámbitos',
        valor: `${estado.ambitos.length} abierto(s)`,
        explicacion: 'Ámbitos léxicos activos en este instante del recorrido.',
        partes: estado.ambitos.map((_, i) => `ambito-${i}`),
        relaciones: [],
      };
    }
    if (id.startsWith('ambito-')) {
      const idx = Number.parseInt(id.slice('ambito-'.length), 10);
      const nombre = estado.ambitos[idx];
      if (nombre === undefined) return null;
      return {
        id,
        padre: 'pila-ambitos',
        nombre: `Ámbito ${idx}`,
        valor: nombre,
        explicacion: `Bloque léxico abierto en profundidad ${idx}.`,
        partes: [],
        relaciones: [],
      };
    }
    if (id.startsWith('error-')) {
      const idx = Number.parseInt(id.slice('error-'.length), 10);
      const err = estado.errores[idx];
      if (err === undefined) return null;
      return {
        id,
        padre: null,
        nombre: `Error de nombres ${idx}`,
        valor: err.codigo,
        explicacion: `${err.mensaje}. ${err.sugerencia}.`,
        partes: [],
        relaciones: [],
      };
    }
    return null;
  },

  invariantes: [
    {
      nombre: 'el paso no supera la longitud de la traza',
      seCumple: (e) => e.paso >= 0 && e.paso <= e.traza.length,
    },
    {
      nombre: 'al terminar todos los ámbitos están cerrados',
      seCumple: (e) => !e.terminado || e.ambitos.length === 0,
    },
  ],
};
