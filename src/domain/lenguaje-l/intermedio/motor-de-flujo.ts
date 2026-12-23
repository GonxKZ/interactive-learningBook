/** Los análisis de flujo de datos, instrucción a instrucción (`ins-marco-de-flujo-de-l`). */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { Invariante, PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { codigo, type ErrorDeL } from '../errores.ts';
import { motorDeGuion, pieza, type MotorDeGuion } from '../guion.ts';
import { examinarError, idsDeErrores } from '../piezas-de-error.ts';
import { constantes, definiciones, disponibles, signos, vivas } from './analisis-de-flujo.ts';
import {
  resolverFlujo,
  type AnalisisDeFlujo,
  type Estrategia,
  type ModoDeResolver,
  type OrdenDeBloques,
} from './flujo.ts';
import { escribirFinal, escribirInstruccion, nombreDeBloque, type FuncionIr } from './ir.ts';
import {
  decirBloques,
  elegirFuncion,
  examinarIr,
  idDeBloque,
  type Anadido,
  type ConfiguracionDeIr,
} from './piezas-de-ir.ts';
import { construirSsa } from './ssa.ts';

export const NOMBRES_DE_ANALISIS = ['vivas', 'definiciones', 'disponibles', 'constantes', 'signos'] as const;
export type NombreDeAnalisis = (typeof NOMBRES_DE_ANALISIS)[number];

/** Lo que distingue a un análisis de otro. El resto del trabajo es igual en todos. */
export interface FichaDeAnalisis {
  readonly titulo: string;
  readonly direccion: 'adelante' | 'atras';
  /** Qué se apunta en cada punto del programa. */
  readonly apunta: string;
  /** Sigue a «Donde se juntan dos caminos, ». */
  readonly junta: string;
  /** Para qué lo quiere un compilador. */
  readonly sirve: string;
}
export const ANALISIS: Readonly<Record<NombreDeAnalisis, FichaDeAnalisis>> = {
  vivas: {
    titulo: 'Variables vivas',
    direccion: 'atras',
    apunta: 'Las variables cuyo valor se puede leer más adelante, antes de que reciban otro.',
    junta: 'se quedan todas, porque basta con que un camino vaya a leerla.',
    sirve: 'Dos variables que no están vivas a la vez pueden compartir registro.',
  },
  definiciones: {
    titulo: 'Definiciones que alcanzan',
    direccion: 'adelante',
    apunta: 'Las instrucciones que pueden haber dado el valor que tiene ahora cada variable.',
    junta: 'se quedan todas, porque se ha podido venir por cualquiera de los caminos.',
    sirve: 'Dice de dónde sale lo que lee cada instrucción.',
  },
  disponibles: {
    titulo: 'Expresiones disponibles',
    direccion: 'adelante',
    apunta: 'Las cuentas que ya están hechas y volverían a dar lo mismo.',
    junta: 'quedan solo las que están hechas en todos los caminos.',
    sirve: 'Una cuenta disponible no hace falta repetirla.',
  },
  constantes: {
    titulo: 'Constantes',
    direccion: 'adelante',
    apunta: 'Lo que vale cada variable, si vale siempre lo mismo.',
    junta: 'se conserva el valor si los dos traen el mismo. Si no, la variable varía.',
    sirve: 'Una cuenta con constantes se puede hacer al compilar.',
  },
  signos: {
    titulo: 'Signos',
    direccion: 'adelante',
    apunta: 'Los signos que puede tener cada número.',
    junta: 'se quedan los signos de los dos.',
    sirve: 'Si un divisor no puede ser cero, sobra la comprobación.',
  },
};

export interface ConfiguracionDeFlujo extends ConfiguracionDeIr {
  readonly analisis: NombreDeAnalisis;
  readonly estrategia?: Estrategia;
  readonly orden?: OrdenDeBloques;
  /** Si se analiza la función ya en forma SSA. */
  readonly enSsa?: boolean;
}

/** Lo que se sabe en un punto, escrito cosa a cosa. */
export type HechoEscrito = readonly string[];

export type SucesoDeAnalisis = { readonly anuncio: string; readonly relato: string } & (
  | { readonly tipo: 'empieza'; readonly orden: readonly number[] }
  | { readonly tipo: 'vuelta'; readonly vuelta: number }
  | { readonly tipo: 'entra'; readonly bloque: number; readonly hecho: HechoEscrito }
  /** Pasa por una instrucción, o por la última línea del bloque si `instruccion` es `null`. */
  | {
      readonly tipo: 'atraviesa';
      readonly bloque: number;
      readonly instruccion: number | null;
      readonly hecho: HechoEscrito;
    }
  | {
      readonly tipo: 'sale';
      readonly bloque: number;
      readonly hecho: HechoEscrito;
      readonly cambia: boolean;
      readonly pendientes: readonly number[];
    }
  | { readonly tipo: 'estable'; readonly evaluaciones: number }
);

export interface VistaDeFlujo {
  readonly configuracion: ConfiguracionDeFlujo;
  readonly funcion: FuncionIr | null;
  /** El orden en el que se miran los bloques. */
  readonly orden: readonly number[];
  readonly vuelta: number;
  readonly evaluaciones: number;
  readonly pendientes: readonly number[];
  /** El bloque que se está mirando y lo que se sabe en el punto al que se ha llegado. */
  readonly mirando: { readonly bloque: number; readonly hecho: HechoEscrito } | null;
  /** Lo que se sabe a cada lado de un bloque: a uno llega y del otro sale. */
  readonly bloques: readonly {
    readonly bloque: number;
    readonly llega: HechoEscrito;
    readonly sale: HechoEscrito;
    readonly veces: number;
  }[];
  /** Lo que se sabe al otro lado de cada instrucción, la última vez que se ha pasado por ella. */
  readonly instrucciones: readonly { readonly instruccion: number; readonly hecho: HechoEscrito }[];
  readonly acabado: boolean;
  readonly errores: readonly ErrorDeL[];
}

const decirHecho = (hecho: HechoEscrito): string => (hecho.length === 0 ? 'nada' : codigo(hecho.join(', ')));

/** Qué ha añadido y qué ha quitado una instrucción. */
function decirCambio(antes: HechoEscrito, despues: HechoEscrito): string {
  const nuevas = despues.filter((cosa) => !antes.includes(cosa));
  const quitadas = antes.filter((cosa) => !despues.includes(cosa));
  if (nuevas.length === 0 && quitadas.length === 0) return 'No cambia nada.';
  return [
    ...(quitadas.length === 0 ? [] : [`Quita ${decirHecho(quitadas)}.`]),
    ...(nuevas.length === 0 ? [] : [`Añade ${decirHecho(nuevas)}.`]),
  ].join(' ');
}

/** Resuelve el análisis y apunta por el camino cada instrucción por la que pasa. */
function contarFlujo<Hecho>(
  funcion: FuncionIr,
  analisis: AnalisisDeFlujo<Hecho>,
  modo: ModoDeResolver,
): readonly SucesoDeAnalisis[] {
  const guion: SucesoDeAnalisis[] = [];
  /** Los bloques que ya se han mirado alguna vez. */
  const vistos = new Set<number>();
  const adelante = analisis.direccion === 'adelante';
  const nombre = (bloque: number): string => codigo(nombreDeBloque(funcion, bloque));
  const { escribir, pasar, pasarFinal } = analisis;
  const recorrer = (id: number, llega: Hecho): void => {
    const bloque = funcion.bloques.find((uno) => uno.id === id);
    if (bloque === undefined) return;
    let hecho = llega;
    const apuntar = (instruccion: number | null, texto: string, nuevo: Hecho): void => {
      const [antes, despues] = [escribir(hecho), escribir(nuevo)];
      hecho = nuevo;
      guion.push({
        tipo: 'atraviesa',
        bloque: id,
        instruccion,
        hecho: despues,
        anuncio: `Pasar por ${codigo(texto)}`,
        relato: `${codigo(texto)}. ${decirCambio(antes, despues)}`,
      });
    };
    if (!adelante && pasarFinal !== undefined)
      apuntar(null, escribirFinal(funcion, bloque.final), pasarFinal(hecho, bloque.final));
    const instrucciones = adelante ? bloque.instrucciones : bloque.instrucciones.toReversed();
    for (const instruccion of instrucciones)
      apuntar(instruccion.id, escribirInstruccion(funcion, instruccion), pasar(hecho, instruccion));
  };
  resolverFlujo(funcion, analisis, modo, (suceso) => {
    switch (suceso.tipo) {
      case 'empieza':
        guion.push({
          ...suceso,
          anuncio: 'Elegir el orden de los bloques',
          relato: `Va a mirar los bloques en este orden: ${decirBloques(funcion, suceso.orden)}.`,
        });
        break;
      case 'vuelta':
        guion.push({
          ...suceso,
          anuncio: `Empezar la vuelta ${suceso.vuelta}`,
          relato: `Empieza la vuelta ${suceso.vuelta} por todos los bloques.`,
        });
        break;
      case 'evalua': {
        const { bloque, llega, sale, cambia, pendientes } = suceso;
        const hecho = escribir(llega);
        guion.push({
          tipo: 'entra',
          bloque,
          hecho,
          anuncio: `Mirar ${nombre(bloque)}`,
          relato: `${adelante ? 'Al empezar' : 'Al acabar'} ${nombre(bloque)} se sabe esto: ${decirHecho(hecho)}.`,
        });
        recorrer(bloque, llega);
        const siguen =
          modo.estrategia === 'vueltas'
            ? 'Hará falta otra vuelta.'
            : pendientes.length === 0
              ? 'No queda ninguno por mirar.'
              : `Quedan por mirar ${decirBloques(funcion, pendientes)}.`;
        guion.push({
          tipo: 'sale',
          bloque,
          hecho: escribir(sale),
          cambia,
          pendientes,
          anuncio: `Terminar con ${nombre(bloque)}`,
          relato: cambia
            ? `${vistos.has(bloque) ? 'Ha salido algo distinto que la última vez' : 'No es lo que se suponía al empezar'}, y puede afectar a sus vecinos. ${siguen}`
            : `Sale lo mismo que ${vistos.has(bloque) ? 'la última vez' : 'se suponía al empezar'}. ${modo.estrategia === 'vueltas' ? 'Sus vecinos no se enteran.' : siguen}`,
        });
        vistos.add(bloque);
        break;
      }
      case 'estable':
        guion.push({
          ...suceso,
          anuncio: 'Dar el resultado por bueno',
          relato: `Ya no cambia nada. Ha hecho falta mirar ${suceso.evaluaciones === 1 ? 'un bloque' : `${suceso.evaluaciones} bloques, contando las repeticiones`}.`,
        });
        break;
    }
  });
  return guion;
}

function contarAnalisis(
  funcion: FuncionIr,
  analisis: NombreDeAnalisis,
  modo: ModoDeResolver,
): readonly SucesoDeAnalisis[] {
  switch (analisis) {
    case 'vivas':
      return contarFlujo(funcion, vivas(funcion), modo);
    case 'definiciones':
      return contarFlujo(funcion, definiciones(funcion), modo);
    case 'disponibles':
      return contarFlujo(funcion, disponibles(funcion), modo);
    case 'constantes':
      return contarFlujo(funcion, constantes(funcion), modo);
    case 'signos':
      return contarFlujo(funcion, signos(funcion), modo);
  }
}

function aplicar(vista: VistaDeFlujo, suceso: SucesoDeAnalisis): VistaDeFlujo {
  switch (suceso.tipo) {
    case 'empieza':
      return { ...vista, orden: suceso.orden, pendientes: suceso.orden };
    case 'vuelta':
      return { ...vista, vuelta: suceso.vuelta };
    case 'entra': {
      const { bloque, hecho } = suceso;
      const suyo = vista.bloques.find((uno) => uno.bloque === bloque) ?? { bloque, sale: [], veces: 0 };
      const otros = vista.bloques.filter((uno) => uno.bloque !== bloque);
      return {
        ...vista,
        mirando: { bloque, hecho },
        pendientes: vista.pendientes.filter((otro) => otro !== bloque),
        bloques: [...otros, { ...suyo, llega: hecho, veces: suyo.veces + 1 }],
      };
    }
    case 'atraviesa': {
      const { bloque, instruccion, hecho } = suceso;
      const otras = vista.instrucciones.filter((una) => una.instruccion !== instruccion);
      return {
        ...vista,
        mirando: { bloque, hecho },
        instrucciones: instruccion === null ? vista.instrucciones : [...otras, { instruccion, hecho }],
      };
    }
    case 'sale':
      return {
        ...vista,
        mirando: null,
        evaluaciones: vista.evaluaciones + 1,
        pendientes: suceso.pendientes,
        bloques: vista.bloques.map((uno) =>
          uno.bloque === suceso.bloque ? { ...uno, sale: suceso.hecho } : uno,
        ),
      };
    case 'estable':
      return { ...vista, pendientes: [], acabado: true };
  }
}

function examinar(vista: VistaDeFlujo, id: IdPieza): PiezaViva | null {
  const { configuracion, funcion, errores, evaluaciones, bloques } = vista;
  const { elegida } = elegirFuncion(configuracion);
  if (elegida === null || funcion === null) return examinarError(errores, id);
  const { titulo, direccion, apunta, junta, sirve } = ANALISIS[configuracion.analisis];
  const adelante = direccion === 'adelante';
  if (id === 'analisis') {
    return pieza({
      id,
      nombre: titulo,
      valor: adelante ? 'del principio al final' : 'del final al principio',
      explicacion: `${apunta} Donde se juntan dos caminos, ${junta} ${sirve}`,
      cifras: [{ nombre: 'bloques mirados', valor: String(evaluaciones), categoria: 'implementacion' }],
    });
  }
  const delBloque = (bloque: number): Anadido => {
    const suyo = bloques.find((uno) => uno.bloque === bloque);
    if (suyo === undefined) return { explicacion: 'Todavía no se ha mirado.' };
    const [empieza, acaba] = adelante ? [suyo.llega, suyo.sale] : [suyo.sale, suyo.llega];
    return {
      explicacion: `Al empezar se sabe ${decirHecho(empieza)} y al acabar, ${decirHecho(acaba)}.`,
      cifras: [{ nombre: 'veces mirado', valor: String(suyo.veces), categoria: 'implementacion' }],
    };
  };
  return examinarIr(elegida, funcion, id, {
    bloque: delBloque,
    instruccion: (instruccion) => {
      const suyo = vista.instrucciones.find((una) => una.instruccion === instruccion);
      if (suyo === undefined) return {};
      return { explicacion: `${adelante ? 'Después' : 'Antes'} de ella se sabe ${decirHecho(suyo.hecho)}.` };
    },
  });
}

const INVARIANTES: readonly Invariante<VistaDeFlujo>[] = [
  {
    nombre: 'cada bloque alcanzable se mira al menos una vez',
    seCumple: ({ acabado, orden, bloques }) => !acabado || bloques.length === orden.length,
  },
  {
    nombre: 'las veces de cada bloque suman las evaluaciones',
    seCumple: ({ bloques, evaluaciones, mirando }) =>
      bloques.reduce((suma, { veces }) => suma + veces, 0) === evaluaciones + (mirando === null ? 0 : 1),
  },
];

export const motorDeFlujo: MotorDeGuion<ConfiguracionDeFlujo, VistaDeFlujo, SucesoDeAnalisis> = motorDeGuion({
  id: 'ins-marco-de-flujo-de-l',
  preparar: (configuracion) => {
    const { errores, elegida } = elegirFuncion(configuracion);
    const { analisis, estrategia = 'lista', orden = 'a-favor', enSsa = false } = configuracion;
    const cuentas = { vuelta: 0, evaluaciones: 0, orden: [], pendientes: [], bloques: [], instrucciones: [] };
    const vista = { ...cuentas, configuracion, mirando: null, acabado: false, errores };
    if (elegida === null) return { guion: [], vista: { ...vista, funcion: null } };
    const funcion = enSsa ? construirSsa(elegida.funcion) : elegida.funcion;
    return { guion: contarAnalisis(funcion, analisis, { estrategia, orden }), vista: { ...vista, funcion } };
  },
  aplicar,
  nivel: ({ tipo }) => (tipo === 'entra' ? 1 : tipo === 'sale' ? -1 : 0),
  abierto: ({ funcion, mirando }) =>
    funcion === null || mirando === null ? null : codigo(nombreDeBloque(funcion, mirando.bloque)),
  anunciar: ({ anuncio }) => anuncio,
  narrar: ({ relato }) => ({ texto: relato }),
  piezas: ({ funcion, errores }) => [
    ...(funcion === null ? [] : ['analisis', ...funcion.bloques.map(({ id }) => idDeBloque(id))]),
    ...idsDeErrores(errores),
  ],
  examinar,
  invariantes: INVARIANTES,
});
