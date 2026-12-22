/**
 * Los pasos de la comprobación entera, con el nombre que tienen en `package.json`. Van en dos filas a la
 * vez. Lo que escribe en `.astro` va seguido, y el navegador al final, cuando la otra fila suele haber
 * terminado: algunas de sus pruebas miran cómo se mueve algo.
 */
export const FILAS = [
  ['guardia', 'formato:comprobar', 'tipos:dominio', 'tipos:app', 'lint'],
  ['pruebas:cobertura', 'contenido:comprobar', 'tipos:astro', 'build', 'pruebas:construccion', 'navegador'],
] as const;

export type Paso = (typeof FILAS)[number][number];

/** Los que construyen páginas enteras. Tardan minutos y dependen de casi todo el libro. */
export const DEL_LIBRO: ReadonlySet<Paso> = new Set(['build', 'pruebas:construccion', 'navegador']);

/** Con pocos procesadores las dos filas se estorban, y hay pruebas que agotan su tiempo sin tener nada mal. */
const PARA_DOS_FILAS = 8;

export const enCuantasFilas = (procesadores: number): readonly (readonly Paso[])[] =>
  procesadores < PARA_DOS_FILAS ? [FILAS.flat()] : FILAS;
