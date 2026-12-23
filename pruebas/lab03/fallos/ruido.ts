/**
 * Lo que la máquina cambia por su cuenta mientras corre el contraste.
 *
 * El motor contesta siempre lo mismo, así que un error suyo sale cada vez que se repite la secuencia. Con la
 * máquina cargada también hay diferencias que salen una vez y no vuelven, y todas las vistas tienen una de estas
 * tres formas. Cualquier otra cuenta como diferencia, aunque no se repita.
 */
const CAMPOS = ['=', 'menores', 'mayores', 'leido', 'rssA', 'pssA', 'rssB', 'pssB', 'cache'] as const;
type Campo = (typeof CAMPOS)[number];
const KIB_POR_PAGINA = 4;

/**
 * - `un-menor-de-mas`: Linux apunta un fallo menor más, y todo lo demás coincide. Lo más probable es que acabe de
 *   mover una página de marco. Puede ser del propio `linux.c`, porque también sale en órdenes que no usan ninguna
 *   de las que se comparan, como `madvise`.
 * - `pss-mayor`: solo cambia el Pss, que sale mayor sin pasar del Rss. Encaja con una página que se está moviendo
 *   mientras se lee `smaps`, y eso no se ha comprobado.
 * - `faltan-del-archivo`: ya no están en la RAM una o varias páginas del archivo, y no sobra ninguna. Linux las ha
 *   quitado para hacer sitio, y si algún proceso las tenía en su tabla, también de allí: su Rss y su Pss bajan con
 *   ellas.
 */
export type ClaseDeRuido = 'un-menor-de-mas' | 'pss-mayor' | 'faltan-del-archivo';

/** Qué páginas dice el campo `cache`, que lleva un bit por cada una. */
const paginasDe = (cache: string): readonly number[] => {
  const bits = Number.parseInt(cache, 16).toString(2);
  return Array.from({ length: bits.length }, (_, pagina) => pagina).filter(
    (pagina) => bits.at(-1 - pagina) === '1',
  );
};

export function claseDeRuido(linux: string, mesa: string): ClaseDeRuido | null {
  const [suyos, nuestros] = [linux.split(' '), mesa.split(' ')];
  if (suyos.length !== CAMPOS.length || nuestros.length !== CAMPOS.length) return null;
  const de = (valores: readonly string[], campo: Campo): string => valores[CAMPOS.indexOf(campo)] ?? '';
  const distintos = CAMPOS.filter((campo) => de(suyos, campo) !== de(nuestros, campo));
  const solo = (...estos: readonly Campo[]): boolean =>
    distintos.length > 0 && distintos.every((campo) => estos.includes(campo));
  if (solo('menores')) {
    return Number(de(suyos, 'menores')) === Number(de(nuestros, 'menores')) + 1 ? 'un-menor-de-mas' : null;
  }
  if (solo('pssA', 'pssB')) {
    const crece = (pss: Campo, rss: Campo): boolean =>
      Number(de(suyos, pss)) >= Number(de(nuestros, pss)) && Number(de(suyos, pss)) <= Number(de(suyos, rss));
    return crece('pssA', 'rssA') && crece('pssB', 'rssB') ? 'pss-mayor' : null;
  }
  if (distintos.includes('cache') && solo('cache', 'rssA', 'pssA', 'rssB', 'pssB')) {
    const [hay, habria] = [suyos, nuestros].map((valores) => paginasDe(de(valores, 'cache')));
    const faltan = habria?.filter((pagina) => hay?.includes(pagina) === false).length ?? 0;
    const sobran = hay?.some((pagina) => habria?.includes(pagina) === false) === true;
    const baja = (campo: Campo): number => Number(de(nuestros, campo)) - Number(de(suyos, campo));
    /** Nada si el proceso no las tenía. Si las tenía, el Rss baja una página por cada una, y el Pss, su parte. */
    const cuadra = (rss: Campo, pss: Campo): boolean => {
      if (baja(rss) === 0) return baja(pss) === 0;
      const paginas = baja(rss) / KIB_POR_PAGINA;
      const caben = Number.isInteger(paginas) && paginas > 0 && paginas <= faltan;
      return caben && baja(pss) > 0 && baja(pss) <= baja(rss);
    };
    return !sobran && cuadra('rssA', 'pssA') && cuadra('rssB', 'pssB') ? 'faltan-del-archivo' : null;
  }
  return null;
}
