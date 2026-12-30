/**
 * Qué comprueba cada lenguaje y en qué momento. Con estas reglas se sabe cuándo se queja, qué líneas señala
 * y qué escribe el programa si llega a ejecutarse.
 */
import { funcionDe, llamadaDe, valoresDe } from './codigo.ts';
import { pedidas } from './tipos.ts';
import type { Configuracion, Lenguaje, NombreDeTipo, Operacion, Peticion } from './tipos.ts';

/** Los cuatro momentos de la función. */
export const MOMENTOS = ['escribir', 'compilar', 'usar', 'ejecutar'] as const;
export type Momento = (typeof MOMENTOS)[number];

interface Reglas {
  /** Lo que se mira de la función antes de que nadie la use. */
  readonly alCompilarla: 'la-compara-con-lo-pedido' | 'deja-lo-de-t' | 'solo-la-sintaxis';
  /** Cómo cumple un tipo lo que se pide: por lo que tiene, por lo que declara, o no se mira. */
  readonly alUsarla: 'tenerlo' | 'declararlo' | 'nada';
  /** Si al usarla se compila el cuerpo otra vez, ya con el tipo puesto. */
  readonly compilaLaCopia: boolean;
  /** Si el programa se puede ejecutar aunque el compilador lo haya rechazado. */
  readonly seEjecutaIgual: boolean;
}

const PLANTILLA = { alCompilarla: 'deja-lo-de-t', compilaLaCopia: true, seEjecutaIgual: false } as const;
const COMPROBADA = { alCompilarla: 'la-compara-con-lo-pedido', compilaLaCopia: false } as const;

export const REGLAS: Readonly<Record<Lenguaje, Reglas>> = {
  cpp: { ...PLANTILLA, alUsarla: 'nada' },
  conceptos: { ...PLANTILLA, alUsarla: 'tenerlo' },
  rust: { ...COMPROBADA, alUsarla: 'declararlo', seEjecutaIgual: false },
  java: { ...COMPROBADA, alUsarla: 'declararlo', seEjecutaIgual: false },
  typescript: { ...COMPROBADA, alUsarla: 'tenerlo', seEjecutaIgual: true },
  python: {
    alCompilarla: 'solo-la-sintaxis',
    alUsarla: 'nada',
    compilaLaCopia: false,
    seEjecutaIgual: false,
  },
};

/** Lo que tiene cada tipo y lo que además ha declarado que tiene. */
export const DE_CADA_TIPO: Readonly<
  Record<NombreDeTipo, { readonly tiene: readonly Operacion[]; readonly declara: readonly Operacion[] }>
> = {
  moneda: { tiene: ['comparar', 'mostrar'], declara: ['comparar', 'mostrar'] },
  sello: { tiene: ['comparar', 'mostrar'], declara: ['comparar'] },
  carta: { tiene: ['comparar'], declara: ['comparar'] },
  punto: { tiene: [], declara: [] },
};

/** Dónde se queja un lenguaje y por qué. */
export interface Queja {
  readonly momento: Exclude<Momento, 'escribir'>;
  /** Dentro de la función o en la línea que la usa. */
  readonly donde: 'funcion' | 'llamada';
  /** Lo que falta. */
  readonly falta: readonly [Operacion, ...Operacion[]];
}

const USADAS: readonly Operacion[] = ['comparar', 'mostrar'];

const faltan = (
  necesarias: readonly Operacion[],
  hay: readonly Operacion[],
): readonly [Operacion, ...Operacion[]] | null => {
  const [primera, ...resto] = necesarias.filter((una) => !hay.includes(una));
  return primera === undefined ? null : [primera, ...resto];
};

/** Lo que usa la función sin haberlo pedido. */
export const sinPedir = (pide: Peticion): readonly Operacion[] => faltan(USADAS, pedidas(pide)) ?? [];

function alCompilar(lenguaje: Lenguaje, { pide }: Configuracion): Queja | null {
  if (REGLAS[lenguaje].alCompilarla !== 'la-compara-con-lo-pedido') return null;
  const falta = faltan(USADAS, pedidas(pide));
  return falta === null ? null : { momento: 'compilar', donde: 'funcion', falta };
}

function alUsar(lenguaje: Lenguaje, { pide, tipo }: Configuracion): Queja | null {
  const { alUsarla, compilaLaCopia } = REGLAS[lenguaje];
  const { tiene, declara } = DE_CADA_TIPO[tipo];
  if (alUsarla !== 'nada') {
    const falta = faltan(pedidas(pide), alUsarla === 'tenerlo' ? tiene : declara);
    if (falta !== null) return { momento: 'usar', donde: 'llamada', falta };
  }
  const falta = compilaLaCopia ? faltan(USADAS, tiene) : null;
  return falta === null ? null : { momento: 'usar', donde: 'funcion', falta };
}

/** Al ejecutar se va línea a línea, y solo se echa en falta lo que se llega a usar. */
function alEjecutar({ tipo, empatan }: Configuracion): Queja | null {
  const { tiene } = DE_CADA_TIPO[tipo];
  const [falta] = faltan(empatan ? USADAS : ['comparar'], tiene) ?? [];
  return falta === undefined ? null : { momento: 'ejecutar', donde: 'funcion', falta: [falta] };
}

/** Si un lenguaje se queja en ese momento, dado que ha llegado hasta él. */
export function quejaDe(lenguaje: Lenguaje, momento: Momento, configuracion: Configuracion): Queja | null {
  switch (momento) {
    case 'escribir':
      return null;
    case 'compilar':
      return alCompilar(lenguaje, configuracion);
    case 'usar':
      return alUsar(lenguaje, configuracion);
    case 'ejecutar':
      return alEjecutar(configuracion);
  }
}

/** Las líneas de la función que señala una queja, contadas desde cero. Vacía si señala la llamada. */
export function lineasQueSenala(lenguaje: Lenguaje, pide: Peticion, queja: Queja): readonly number[] {
  if (queja.donde === 'llamada') return [];
  const lineas = funcionDe(lenguaje, pide).flatMap(({ usa }, cual) =>
    usa !== null && queja.falta.includes(usa) ? [cual] : [],
  );
  // Un programa en marcha se para en la primera.
  return queja.momento === 'ejecutar' ? lineas.slice(0, 1) : lineas;
}

/** El texto de las líneas que señala, sin sangrar. */
export function textosQueSenala(
  lenguaje: Lenguaje,
  configuracion: Configuracion,
  queja: Queja,
): readonly string[] {
  if (queja.donde === 'llamada') return [llamadaDe(lenguaje, configuracion)];
  const funcion = funcionDe(lenguaje, configuracion.pide);
  return lineasQueSenala(lenguaje, configuracion.pide, queja).flatMap(
    (cual) => funcion[cual]?.texto.trim() ?? [],
  );
}

/** Lo que escribe el programa: lo que muestra la función, si empatan, y el resultado. */
export function salidaDe({ empatan }: Configuracion): readonly number[] {
  const [uno, otro] = valoresDe(empatan);
  return empatan ? [uno, uno] : [Math.max(uno, otro)];
}
