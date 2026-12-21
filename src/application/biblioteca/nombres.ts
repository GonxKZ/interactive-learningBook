/**
 * Cómo se llama en castellano cada opción de las facetas del explorador.
 *
 * El catálogo trae las familias de licencias en inglés y sin orden. Aquí van de la más libre a la más
 * cerrada: primero las que dejan hacer casi cualquier cosa, después las que piden compartir igual, las
 * que prohíben el uso comercial y, al final, las que dependen del permiso de alguien.
 */
import type { Nivel, TipoDeRecurso } from '#dominio/catalogo/recurso.ts';
import type { Condicion, Faceta, Filtro, Orden } from './filtro.ts';

export const NOMBRE_DE_TIPO: Readonly<Record<TipoDeRecurso, string>> = {
  libro: 'Libro',
  articulo: 'Artículo',
  especificacion: 'Norma o manual',
  curso: 'Curso o guía',
  comercial: 'De pago',
};

const esTipo = (valor: string): valor is TipoDeRecurso => Object.hasOwn(NOMBRE_DE_TIPO, valor);

/** En el orden de `NOMBRE_DE_TIPO`, que tiene que nombrarlos todos: así no se puede olvidar ninguno. */
export const TIPOS_EN_ORDEN: readonly TipoDeRecurso[] = Object.keys(NOMBRE_DE_TIPO).filter(esTipo);

export const NOMBRE_DE_NIVEL: Readonly<Record<Nivel, string>> = {
  introductorio: 'Introductorio',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
  consulta: 'De consulta',
};

export interface FamiliaDeLicencia {
  /** Como la escribe el catálogo. */
  readonly familia: string;
  readonly clave: string;
  readonly etiqueta: string;
}

export const FAMILIAS_DE_LICENCIA: readonly FamiliaDeLicencia[] = [
  { familia: 'CC0 / Public Domain', clave: 'dominio-publico', etiqueta: 'Dominio público o CC0' },
  { familia: 'Creative Commons BY', clave: 'cc-by', etiqueta: 'Creative Commons BY' },
  { familia: 'MIT', clave: 'mit', etiqueta: 'MIT' },
  { familia: 'BSD / ISC', clave: 'bsd-isc', etiqueta: 'BSD o ISC' },
  { familia: 'Apache-2.0', clave: 'apache', etiqueta: 'Apache 2.0' },
  { familia: 'MIT / Apache-2.0 Dual', clave: 'mit-apache', etiqueta: 'MIT o Apache 2.0' },
  { familia: 'Creative Commons BY-SA', clave: 'cc-by-sa', etiqueta: 'Creative Commons BY-SA' },
  { familia: 'GNU GPL / GFDL', clave: 'gnu', etiqueta: 'GNU GPL o GFDL' },
  { familia: 'Creative Commons BY-NC', clave: 'cc-by-nc', etiqueta: 'Creative Commons BY-NC' },
  {
    familia: 'Author-Authorized Free Distribution',
    clave: 'permiso-del-autor',
    etiqueta: 'Gratuita con permiso del autor',
  },
  {
    familia: 'Official Standards / Vendor Docs',
    clave: 'normas-y-fabricantes',
    etiqueta: 'Normas y documentación de fabricantes',
  },
  {
    familia: 'Proprietary / Copyrighted (Official Free or Reference)',
    clave: 'derechos-reservados',
    etiqueta: 'Con derechos reservados',
  },
];

/** El nombre en castellano de una familia de licencias. Una que no esté en la lista se enseña tal cual. */
export function nombreDeLicencia(familia: string): string {
  return FAMILIAS_DE_LICENCIA.find((conocida) => conocida.familia === familia)?.etiqueta ?? familia;
}

/** El nombre de una ruta sin el número que ya lleva delante: «Ruta 1 — Ascendente…» queda en «Ascendente…». */
export function nombreDeRuta(titulo: string): string {
  return titulo.replace(/^Ruta\s+\d+\s*[—–:-]\s*/u, '');
}

/** El espacio fino que no deja partir la cifra al final de una línea. */
const ESPACIO_FINO = '\u202F';

/**
 * Un recuento como manda la RAE: hasta cuatro cifras, juntas (1840); desde cinco, en grupos de tres
 * separados por un espacio fino (16 384). Nunca con punto.
 */
export function cifra(cuantas: number): string {
  const cifras = String(cuantas);
  return cifras.length <= 4 ? cifras : cifras.replace(/\B(?=(?:\d{3})+$)/gu, ESPACIO_FINO);
}

export function cuantasObras(cuantas: number): string {
  if (cuantas === 0) return 'Ninguna obra';
  return `${cifra(cuantas)} ${cuantas === 1 ? 'obra' : 'obras'}`;
}

/** Cómo se llama cada faceta en la página. */
export const NOMBRE_DE_FACETA: Readonly<Record<Faceta, string>> = {
  carpeta: 'Carpeta',
  tipo: 'Tipo',
  nivel: 'Nivel',
  acceso: 'Acceso',
  licencia: 'Licencia',
  tema: 'Tema',
  ruta: 'Ruta de lectura',
  capitulo: 'Pregunta',
};

export const NOMBRE_DE_ORDEN: Readonly<Record<Orden, string>> = {
  anio: 'Por año, de lo antiguo a lo reciente',
  'anio-desc': 'Por año, de lo reciente a lo antiguo',
  titulo: 'Por título',
  lectura: 'En el orden en que conviene leerlas',
};

/** Cómo se nombra un botón para quitar una condición activa del filtro. */
export function etiquetaDeCondicion(condicion: Condicion, filtro: Filtro): string {
  switch (condicion.tipo) {
    case 'texto':
      return `búsqueda «${filtro.texto}»`;
    case 'anios':
      if (filtro.anios === null) return 'años';
      return filtro.anios.desde === filtro.anios.hasta
        ? `año ${String(filtro.anios.desde)}`
        : `años ${String(filtro.anios.desde)}–${String(filtro.anios.hasta)}`;
    case 'faceta':
      return NOMBRE_DE_FACETA[condicion.faceta];
  }
}
