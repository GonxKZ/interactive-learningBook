/**
 * Lo que una página guardada haría nada más abrirse sin que su política de seguridad lo impida.
 *
 * Esa política decide qué se carga, pero Chrome se adelanta: con un `iframe` abre la conexión antes de
 * preguntar si puede, con `rel="prerender"` pide la página entera, y `preconnect` y `dns-prefetch` no pasan
 * por ella. Bastaría con abrir un documento para que un sitio de fuera lo supiera. Aquí se apagan esas
 * etiquetas al servirlas: se cambia la primera letra del atributo que las pone en marcha, y deja de serlo.
 *
 * El texto trae un carácter por byte (`latin1`) y sale con los mismos. Así vale para cualquier juego de
 * caracteres que escriba el ASCII como siempre, y la página mide lo mismo. El archivo del disco no se toca.
 */
const ETIQUETA = /<(link|iframe|frame)(?=[\t\n\f\r />])/giu;
/** Los atributos, como los lee el analizador de HTML: el nombre, y detrás un valor con comillas o sin ellas. */
const NOMBRE = /[\t\n\f\r /]*([^\t\n\f\r />][^\t\n\f\r />=]*)/uy;
const VALOR = /[\t\n\f\r ]*=[\t\n\f\r ]*(?:"[^"]*(?:"|$)|'[^']*(?:'|$)|[^\t\n\f\r >]*)/uy;

const enMarcha = (etiqueta: string, atributo: string): boolean =>
  etiqueta.toLowerCase() === 'link' ? /^rel$/iu.test(atributo) : /^src(?:doc)?$/iu.test(atributo);

/** Dónde empieza cada atributo que hay que apagar. */
function* apagables(pagina: string): Generator<number> {
  for (const { index, 0: abre, 1: etiqueta = '' } of pagina.matchAll(ETIQUETA)) {
    NOMBRE.lastIndex = index + abre.length;
    for (let suyo = NOMBRE.exec(pagina); suyo !== null; suyo = NOMBRE.exec(pagina)) {
      const [, atributo = ''] = suyo;
      const detras = NOMBRE.lastIndex;
      if (enMarcha(etiqueta, atributo)) yield detras - atributo.length;
      VALOR.lastIndex = detras;
      NOMBRE.lastIndex = VALOR.test(pagina) ? VALOR.lastIndex : detras;
    }
  }
}

export function sinAvisos(pagina: string): string {
  let servida = '';
  let desde = 0;
  // Una etiqueta escrita dentro del valor de otra sale dos veces.
  for (const lugar of [...new Set(apagables(pagina))].sort((a, b) => a - b)) {
    servida += `${pagina.slice(desde, lugar)}_`;
    desde = lugar + 1;
  }
  return servida + pagina.slice(desde);
}
