/**
 * Lo que se puede abrir. El sitio se construye por partes, y mientras no exista la página de cada término o
 * de cada obra el buscador no los ofrece: un resultado que no lleva a ningún sitio es peor que ninguno.
 */
import { direccionDe } from '../direcciones.ts';
import type { Nombrado } from './nombrados.ts';

/** `paginas` son las rutas de los archivos de `src/pages`: «/src/pages/libro/[capitulo].astro». */
export function soloConPagina(
  nombrados: readonly Nombrado[],
  paginas: readonly string[],
): readonly Nombrado[] {
  const carpetas = new Set(
    paginas.flatMap((ruta) => {
      const carpeta = /^\/src\/pages(\/.+\/)\[[^/]+\]\.astro$/u.exec(ruta)?.[1];
      return carpeta === undefined ? [] : [carpeta];
    }),
  );
  const conPagina = nombrados.filter(({ elemento }) => {
    const [pagina = ''] = direccionDe(elemento).split('#');
    return carpetas.has(pagina.replace(/[^/]+\/$/u, ''));
  });
  const elementos = new Set(conPagina.map(({ elemento }) => elemento));
  return conPagina.map((nombrado) => ({
    ...nombrado,
    explica: nombrado.explica.filter((termino) => elementos.has(termino)),
  }));
}
