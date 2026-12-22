/** Lo que comparten las simulaciones de una misma página mientras se construye. */

interface EnLaPagina {
  readonly hojas: Set<string>;
  cuantas: number;
}

/** Por el objeto `Astro.locals`, que es uno por página. */
const paginas = new WeakMap<object, EnLaPagina>();

/**
 * El sitio de una simulación en su página: un prefijo que nadie más usa, y si es la primera de su mesa, que es
 * la que lleva la hoja de estilos.
 */
export function situar(
  locales: object,
  mesa: string,
): { readonly prefijo: string; readonly primera: boolean } {
  const pagina = paginas.get(locales) ?? { hojas: new Set<string>(), cuantas: 0 };
  paginas.set(locales, pagina);
  pagina.cuantas += 1;
  const primera = !pagina.hojas.has(mesa);
  pagina.hojas.add(mesa);
  return { prefijo: `banco-${pagina.cuantas}-`, primera };
}
