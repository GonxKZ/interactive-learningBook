/** Las ocho páginas del capítulo y adónde lleva cada una, en el mismo orden que en `wiki.hpp`. */
export const PAGINAS = ['inicio', 'cafe', 'grano', 'molino', 'agua', 'taza', 'te', 'hoja'] as const;
export type Pagina = (typeof PAGINAS)[number];

export const NOMBRES: Readonly<Record<Pagina, string>> = {
  inicio: 'inicio',
  cafe: 'café',
  grano: 'grano',
  molino: 'molino',
  agua: 'agua',
  taza: 'taza',
  te: 'té',
  hoja: 'hoja',
};

export type Enlaces = Readonly<Record<Pagina, readonly Pagina[]>>;

export const WIKI: Enlaces = {
  inicio: ['cafe', 'te'],
  cafe: ['grano', 'molino', 'agua'],
  grano: ['molino'],
  molino: ['cafe'],
  agua: ['taza'],
  taza: [],
  te: ['hoja', 'agua'],
  hoja: ['te', 'taza'],
};

export const esPagina = (nombre: string | undefined): nombre is Pagina =>
  PAGINAS.some((pagina) => pagina === nombre);
