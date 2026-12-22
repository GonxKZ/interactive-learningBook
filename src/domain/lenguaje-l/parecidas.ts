/**
 * Letras y símbolos que se dibujan como los de L y son otros caracteres: los de los alfabetos cirílico y
 * griego, y los de ancho completo, que se usan al escribir en chino o en japonés.
 */

const POR_ALFABETO = [
  ['АВЕКМНОРСТУХІЈЅаеорсухіјѕԁ', 'ABEKMHOPCTYXIJSaeopcyxijsd'],
  ['ΑΒΕΖΗΙΚΜΝΟΡΤΥΧοι', 'ABEZHIKMNOPTYXoi'],
] as const;

const LATINAS: ReadonlyMap<string, string> = new Map(
  POR_ALFABETO.flatMap(([otras, latinas]) =>
    Array.from(otras, (otra, lugar) => [otra, latinas.charAt(lugar)] as const),
  ),
);

/** De `！` a `～`. La comilla doble de ancho completo se queda fuera: con las de imprenta ya se trata. */
const ANCHO_COMPLETO = '\uFF01\uFF03-\uFF5E';

/** Todas las letras y símbolos que se confunden, para meterlos entre los corchetes de una expresión regular. */
export const PARECIDAS = `${Array.from(LATINAS.keys()).join('')}${ANCHO_COMPLETO}`;

const PARECIDA = new RegExp(`[${PARECIDAS}]`, 'u');

/** El mismo trozo con los caracteres de L. Mide lo mismo, así que las posiciones no cambian. */
export const conLetrasDeL = (trozo: string): string =>
  Array.from(trozo, (letra) => LATINAS.get(letra) ?? letra.normalize('NFKC')).join('');

/** La primera letra de un trozo que no es de L, con la que parece. */
export function primeraParecida(trozo: string): { readonly escrita: string; readonly parece: string } | null {
  const escrita = PARECIDA.exec(trozo)?.[0];
  return escrita === undefined ? null : { escrita, parece: conLetrasDeL(escrita) };
}

/** Cómo se llama la familia a la que pertenece una de esas letras. */
export function decirFamilia(letra: string): string {
  if (/\p{Script=Cyrillic}/u.test(letra)) return 'del alfabeto cirílico';
  if (/\p{Script=Greek}/u.test(letra)) return 'del alfabeto griego';
  return 'de ancho completo, de los que se usan al escribir en chino o en japonés';
}

/** El número de un carácter en Unicode, como se escribe en sus tablas: `U+0430`. */
export const numeroUnicode = (letra: string): string =>
  `U+${(letra.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`;
