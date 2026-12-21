/** Qué páginas se auditan: todas las del sitio construido, o las que pida el filtro. */

/** «libro/tlb/index.html» → «/libro/tlb/». Lo que no es un index.html conserva su nombre. */
export function direccionDeArchivo(relativa: string): string {
  const conBarras = relativa.replaceAll('\\', '/');
  if (conBarras === 'index.html') return '/';
  if (conBarras.endsWith('/index.html')) return `/${conBarras.slice(0, -'index.html'.length)}`;
  return `/${conBarras}`;
}

/**
 * Un filtro que es exactamente la dirección de una página elige solo esa. Si no, vale cualquier
 * dirección que lo contenga: `laminas/lam-proceso` elige la página de la lámina y su muestra en la
 * galería, y `laminas/` todas las láminas.
 */
export function elegirPaginas(todas: readonly string[], filtros: readonly string[]): readonly string[] {
  const ordenadas = [...new Set(todas)].sort();
  if (filtros.length === 0) return ordenadas;
  const coincide = (pagina: string, filtro: string): boolean =>
    ordenadas.includes(filtro) ? pagina === filtro : pagina.includes(filtro);
  for (const filtro of filtros) {
    if (!ordenadas.some((pagina) => coincide(pagina, filtro))) {
      throw new Error(`Ninguna página coincide con «${filtro}»`);
    }
  }
  return ordenadas.filter((pagina) => filtros.some((filtro) => coincide(pagina, filtro)));
}
