/** `tsc` no entiende los archivos .astro; `astro check` sí, y comprueba sus propiedades. */
declare module '*.astro' {
  import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

  const componente: AstroComponentFactory;
  export default componente;
}
