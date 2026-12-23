/**
 * Lo que el lector le pide al explorador: qué palabras buscar, qué opciones de cada faceta, entre qué
 * años y en qué orden ver el resultado.
 *
 * Dentro de una faceta basta con cumplir una de las opciones elegidas (artículos o libros); entre
 * facetas hay que cumplirlas todas (artículos, y además de la carpeta 12). Es lo que espera quien marca
 * casillas, y es lo que permite decir de antemano cuántas obras quedarían al pulsar cada una.
 */
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import { palabrasDe } from './texto.ts';

export const FACETAS = [
  'carpeta',
  'tipo',
  'nivel',
  'acceso',
  'licencia',
  'tema',
  'ruta',
  'capitulo',
] as const;
export type Faceta = (typeof FACETAS)[number];

/** `anio` ordena de lo más antiguo a lo más reciente; `anio-desc`, al revés. */
export const ORDENES = ['anio', 'anio-desc', 'titulo', 'lectura'] as const;
export type Orden = (typeof ORDENES)[number];

/** Un valor por faceta, construido sin olvidar ninguna. */
export function porFaceta<Valor>(crear: (faceta: Faceta) => Valor): Readonly<Record<Faceta, Valor>> {
  return {
    carpeta: crear('carpeta'),
    tipo: crear('tipo'),
    nivel: crear('nivel'),
    acceso: crear('acceso'),
    licencia: crear('licencia'),
    tema: crear('tema'),
    ruta: crear('ruta'),
    capitulo: crear('capitulo'),
  };
}

/** Claves de las opciones elegidas en cada faceta. */
export type Selecciones = Readonly<Record<Faceta, readonly string[]>>;

export interface Filtro {
  /** Lo que se busca en el título, los autores y los años de cada obra. */
  readonly texto: string;
  readonly selecciones: Selecciones;
  /** Años de primera publicación, los dos incluidos. `null` si no se filtra por años. */
  readonly anios: Intervalo | null;
  readonly orden: Orden;
}

export const SIN_SELECCION: Selecciones = porFaceta(() => []);
export const FILTRO_INICIAL: Filtro = { texto: '', selecciones: SIN_SELECCION, anios: null, orden: 'anio' };

/** Lo que puede pedirse: las claves de las opciones de cada faceta, en su orden, y los años del catálogo. */
export interface Universo {
  readonly opciones: Readonly<Record<Faceta, readonly string[]>>;
  readonly anios: Intervalo;
}

/** Más que el título más largo del catálogo y sus autores; lo que pase de ahí es basura pegada. */
export const LARGO_MAXIMO_DEL_TEXTO = 200;

export function normalizarTexto(texto: string): string {
  const caracteres = Array.from(texto.toWellFormed().replace(/\s+/gu, ' ').trim());
  return caracteres.slice(0, LARGO_MAXIMO_DEL_TEXTO).join('').trimEnd();
}

/**
 * Recorta los años al catálogo, que deja las mismas obras. Un intervalo que cae entero fuera no se
 * recorta: no deja ninguna, y recortarlo lo convertiría en el primer o el último año, que sí tienen.
 */
function normalizarAnios(anios: Intervalo | null, catalogo: Intervalo): Intervalo | null {
  if (anios === null || !Number.isInteger(anios.desde) || !Number.isInteger(anios.hasta)) return null;
  const menor = Math.min(anios.desde, anios.hasta);
  const mayor = Math.max(anios.desde, anios.hasta);
  if (mayor < catalogo.desde || menor > catalogo.hasta) return { desde: menor, hasta: mayor };
  const desde = Math.max(menor, catalogo.desde);
  const hasta = Math.min(mayor, catalogo.hasta);
  return desde === catalogo.desde && hasta === catalogo.hasta ? null : { desde, hasta };
}

/**
 * La forma única de un filtro: sin opciones que no existen ni repetidas, cada faceta en el orden de sus
 * opciones, el texto sin blancos de más y los años dentro del catálogo. Dos filtros que piden lo mismo
 * tienen la misma forma normal y, por tanto, la misma dirección.
 */
export function normalizar(filtro: Filtro, universo: Universo): Filtro {
  return {
    texto: normalizarTexto(filtro.texto),
    selecciones: porFaceta((faceta) =>
      universo.opciones[faceta].filter((clave) => filtro.selecciones[faceta].includes(clave)),
    ),
    anios: normalizarAnios(filtro.anios, universo.anios),
    orden: filtro.orden,
  };
}

/** Marca la opción si no lo estaba y la desmarca si lo estaba. Lo demás queda como estaba. */
export function alternar(filtro: Filtro, faceta: Faceta, clave: string, universo: Universo): Filtro {
  if (!universo.opciones[faceta].includes(clave)) return filtro;
  const antes = filtro.selecciones[faceta];
  const despues = antes.includes(clave) ? antes.filter((otra) => otra !== clave) : [...antes, clave];
  return {
    ...filtro,
    selecciones: {
      ...filtro.selecciones,
      [faceta]: universo.opciones[faceta].filter((una) => despues.includes(una)),
    },
  };
}

export type Condicion =
  | { readonly tipo: 'texto' }
  | { readonly tipo: 'faceta'; readonly faceta: Faceta }
  | { readonly tipo: 'anios' };

/** Lo que de verdad restringe el resultado, en el orden en que se enseña. */
export function condicionesActivas(filtro: Filtro): readonly Condicion[] {
  const condiciones: Condicion[] = [];
  if (palabrasDe(filtro.texto).length > 0) condiciones.push({ tipo: 'texto' });
  for (const faceta of FACETAS) {
    if (filtro.selecciones[faceta].length > 0) condiciones.push({ tipo: 'faceta', faceta });
  }
  if (filtro.anios !== null) condiciones.push({ tipo: 'anios' });
  return condiciones;
}

/** El mismo filtro sin esa condición. */
export function quitar(filtro: Filtro, condicion: Condicion): Filtro {
  switch (condicion.tipo) {
    case 'texto':
      return { ...filtro, texto: '' };
    case 'anios':
      return { ...filtro, anios: null };
    case 'faceta':
      return { ...filtro, selecciones: { ...filtro.selecciones, [condicion.faceta]: [] } };
  }
}
