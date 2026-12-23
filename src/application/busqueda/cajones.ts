/**
 * Los resultados de una búsqueda, repartidos por clases como en el fichero de una biblioteca: cada cajón
 * tiene su nombre y dentro unas pocas fichas.
 *
 * Para que la lista no baile al escribir, el único cajón que cambia de sitio es el del mejor resultado, que
 * va siempre el primero. Los demás están en el mismo orden en todas las búsquedas.
 */
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { ClaseDeElemento } from '#dominio/conexiones/conexiones.ts';
import type { Hallazgo } from './buscador.ts';

const DE_CADA_CAJON = {
  terminos: ['termino'],
  capitulos: ['capitulo', 'seccion', 'ejemplo', 'medicion', 'prediccion', 'ejercicio'],
  laminas: ['lamina', 'pieza', 'diseccion'],
  laboratorios: ['laboratorio', 'instrumento'],
  formulas: ['ecuacion'],
  secuencias: ['secuencia'],
  rayosx: ['rayosx'],
  mitos: ['mito'],
  historia: ['hito', 'hiperarista', 'ruta'],
  biblioteca: ['recurso', 'carpeta'],
} as const satisfies Readonly<Record<string, readonly ClaseDeElemento[]>>;

export type Cajon = keyof typeof DE_CADA_CAJON;

/** En el orden en que se enseñan. */
export const CAJONES = [
  'terminos',
  'capitulos',
  'laminas',
  'laboratorios',
  'formulas',
  'secuencias',
  'rayosx',
  'mitos',
  'historia',
  'biblioteca',
] as const satisfies readonly Cajon[];

export const NOMBRE_DEL_CAJON: Readonly<Record<Cajon, string>> = {
  terminos: 'Términos',
  capitulos: 'Capítulos',
  laminas: 'Láminas',
  laboratorios: 'Laboratorios',
  formulas: 'Fórmulas',
  secuencias: 'Paso a paso',
  rayosx: 'Rayos X',
  mitos: 'Mitos',
  historia: 'Historia',
  biblioteca: 'Biblioteca',
};

export function clasesDe(cajon: Cajon): readonly ClaseDeElemento[] {
  return DE_CADA_CAJON[cajon];
}

export function cajonDe(clase: ClaseDeElemento): Cajon {
  const suyo = CAJONES.find((cajon) => clasesDe(cajon).includes(clase));
  if (suyo === undefined) throw new RangeError(`La clase ${clase} no tiene cajón`);
  return suyo;
}

export interface Monton {
  readonly cajon: Cajon;
  readonly hallazgos: readonly Hallazgo[];
  /** Hay resultados de esta clase que no caben. */
  readonly hayMas: boolean;
}

const delCajon = (hallazgos: readonly Hallazgo[], cajon: Cajon): readonly Hallazgo[] =>
  hallazgos.filter(({ elemento }) => cajonDe(claseDe(elemento)) === cajon);

/** Reparte los resultados, que vienen de mejor a peor. De cada cajón salen `porCajon` como mucho. */
export function repartir(hallazgos: readonly Hallazgo[], porCajon: number): readonly Monton[] {
  const [mejor] = hallazgos;
  if (mejor === undefined) return [];
  const primero = cajonDe(claseDe(mejor.elemento));
  return [primero, ...CAJONES.filter((cajon) => cajon !== primero)].flatMap((cajon) => {
    const suyos = delCajon(hallazgos, cajon);
    return suyos.length === 0
      ? []
      : [{ cajon, hallazgos: suyos.slice(0, porCajon), hayMas: suyos.length > porCajon }];
  });
}

/**
 * Añade a lo que ya se ve lo que ha llegado después para la misma consulta. Nada de lo que se veía cambia
 * de orden ni desaparece: el lector puede estar a punto de pulsarlo.
 */
export function fundir(
  antes: readonly Monton[],
  ahora: readonly Hallazgo[],
  porCajon: number,
): readonly Monton[] {
  const ampliados = antes.map(({ cajon, hallazgos, hayMas }): Monton => {
    const vistos = new Set(hallazgos.map(({ elemento }) => elemento));
    const nuevos = delCajon(ahora, cajon).filter(({ elemento }) => !vistos.has(elemento));
    const juntos = [...hallazgos, ...nuevos];
    return { cajon, hallazgos: juntos.slice(0, porCajon), hayMas: hayMas || juntos.length > porCajon };
  });
  const abiertos = new Set(antes.map(({ cajon }) => cajon));
  const deOtros = ahora.filter(({ elemento }) => !abiertos.has(cajonDe(claseDe(elemento))));
  return [...ampliados, ...repartir(deOtros, porCajon)];
}
