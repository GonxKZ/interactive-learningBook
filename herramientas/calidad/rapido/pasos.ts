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
