/**
 * Dónde se puede partir una palabra al final del renglón, con las reglas de la Ortografía de la RAE.
 *
 * En un texto a la medida de la página, sin partir palabras quedan huecos blancos entre ellas. El
 * navegador sabe partirlas si tiene el diccionario del idioma, que en Chrome llega aparte y a veces no
 * está. Así el libro se compone igual en todos.
 */

/** Una marca que no se ve: el navegador parte por ella si le hace falta, y entonces pone el guion. */
export const GUION_BLANDO = '\u00AD';

const VOCAL = /[aeiouáéíóúü]/u;
/** Una consonante o un par que no se separa nunca: `ch`, `ll`, `rr`, o una muda con `l` o con `r`. */
const ATAQUE = /(?:ch|ll|rr|[pbcgf][lr]|[td]r|[^aeiouáéíóúü])$/u;

/** Lo que no se escribe así en español: se deja entero, o que lo parta quien sepa su idioma. */
const DE_OTRO_IDIOMA =
  /[kw]|(?:[tp]|(?<!^de)s)h|ff|ss|tt|pp|gg|mm|bb|dd|zz|^s[^aeiouáéíóúü]|[^aeiouáéíóúünsrldzxjy]$/u;
/** `subrutina` y `sublista` son `sub-` más otra palabra. `sublime` y `sublevar`, no. */
const CON_SUB = /^sub(?=r|l(?!im|ev))/u;
/** Trozos que nadie quiere al principio de un renglón: `cál-culo`, `com-putador`, `sa-cerdote`. */
const MALSONANTE = /^(?:culos?$|puta|cerdo|pedos?$|cag|mear)/u;

const MINIMA = 6;
const ANTES = 2;
const DESPUES = 3;

/** Cuántas letras tiene la palabra a la izquierda de cada corte posible. */
export function cortesDe(palabra: string): readonly number[] {
  const letras = palabra.toLowerCase();
  if (letras.length < MINIMA || palabra === palabra.toUpperCase() || DE_OTRO_IDIOMA.test(letras)) return [];
  const cortes: number[] = [];
  let vocal = -1;
  for (let i = 0; i < letras.length; i += 1) {
    // Una `y` sin vocal detrás suena como una `i`.
    const suena = letras[i] === 'y' ? !VOCAL.test(letras[i + 1] ?? '') : VOCAL.test(letras[i] ?? '');
    if (!suena) continue;
    const entreVocales = letras.slice(vocal + 1, i);
    // Dos vocales seguidas no se separan, sean diptongo o no, y una `h` en medio no cuenta: `prohi-bir`.
    if (vocal !== -1 && entreVocales !== '' && entreVocales !== 'h') {
      cortes.push(i - (ATAQUE.exec(entreVocales)?.[0].length ?? 1));
    }
    vocal = i;
  }
  const trasSub = CON_SUB.test(letras) ? cortes.map((corte) => (corte === 2 ? 3 : corte)) : cortes;
  return trasSub.filter(
    (corte) => corte >= ANTES && letras.length - corte >= DESPUES && !MALSONANTE.test(letras.slice(corte)),
  );
}

/** El mismo texto con las marcas puestas. Quitándolas queda igual que estaba. */
export function conGuionesBlandos(texto: string): string {
  return texto.replace(/\p{L}+/gu, (palabra) => {
    const cortes = [0, ...cortesDe(palabra)];
    return cortes.map((corte, i) => palabra.slice(corte, cortes[i + 1])).join(GUION_BLANDO);
  });
}

export function sinGuionesBlandos(texto: string): string {
  return texto.replaceAll(GUION_BLANDO, '');
}
