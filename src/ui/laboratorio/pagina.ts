/** Lo que comparten las simulaciones de una misma página mientras se construye. */

interface EnLaPagina {
  readonly hojas: Set<string>;
  cuantas: number;
}

/** Por el objeto `Astro.locals`, que es uno por página. */
const paginas = new WeakMap<object, EnLaPagina>();

/**
 * El sitio de una simulación en su página: un prefijo que nadie más usa y las hojas de estilos que le toca llevar.
 * La común va con la primera de todas y la de cada mesa, con la primera suya: un capítulo sin simulaciones no carga
 * ninguna.
 */
export function situar(
  locales: object,
  mesa: string,
): { readonly prefijo: string; readonly hojaComun: boolean; readonly hojaSuya: boolean } {
  const pagina = paginas.get(locales) ?? { hojas: new Set<string>(), cuantas: 0 };
  paginas.set(locales, pagina);
  pagina.cuantas += 1;
  const hojaSuya = !pagina.hojas.has(mesa);
  pagina.hojas.add(mesa);
  return { prefijo: `banco-${pagina.cuantas}-`, hojaComun: pagina.cuantas === 1, hojaSuya };
}
