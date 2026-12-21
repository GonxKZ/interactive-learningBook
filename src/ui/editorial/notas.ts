/** Lo más largo que se lee bien en el margen: unas doce líneas al lado de dos o tres párrafos. */
const PALABRAS_EN_EL_MARGEN = 80;

/** Si una nota ya dibujada cabe en el margen: es corta y no lleva nada que pida ancho. */
export function cabeEnElMargen(html: string): boolean {
  if (/<(?:pre|table|figure|ol|ul)\b/iu.test(html)) return false;
  const aLaVista = html.replace(/<(span|sup)\b[^>]*(?:ed-oculto|aria-hidden)[^>]*>[^<]*<\/\1>/gu, '');
  const palabras = aLaVista.replace(/<[^>]*>/gu, ' ').match(/\S+/gu) ?? [];
  return palabras.length <= PALABRAS_EN_EL_MARGEN;
}
