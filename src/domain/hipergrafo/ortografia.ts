/**
 * El invariante de la ortografía del grafo (ADR 0003).
 *
 * El grafo original está escrito sin tildes. La corrección vive en `datos/ortografia/grafo.es.json` y
 * solo puede añadir una tilde a una vocal, la virgulilla a una n, la diéresis a una vocal y los signos de
 * apertura «¿» y «¡». Todo lo demás, letra a letra, tiene que seguir igual, incluidas las marcas que el
 * original ya tenía.
 *
 * La lista es cerrada a propósito: con «cualquier marca combinante» pasarían cambios de contenido, porque
 * «≮» es «<» seguido de U+0338 y «≠» es «=» seguido de la misma marca.
 */

const AGUDA = '́';
const VIRGULILLA = '̃';
const DIERESIS = '̈';
const VOCALES = new Set('aeiouAEIOU');
const SIGNOS_DE_APERTURA = /[¿¡]/gu;
const MARCA = /^\p{M}$/u;

/** Una letra con sus marcas, en NFD: «á» es «a» y U+0301. */
interface Grupo {
  readonly base: string;
  readonly marcas: string;
}

/** Una marca al principio del texto, sin letra a la que acompañar, forma un grupo propio. */
function grupos(texto: string): readonly Grupo[] {
  const resultado: { base: string; marcas: string }[] = [];
  for (const caracter of texto.replace(SIGNOS_DE_APERTURA, '').normalize('NFD')) {
    const ultimo = resultado.at(-1);
    if (ultimo !== undefined && MARCA.test(caracter)) ultimo.marcas += caracter;
    else resultado.push({ base: caracter, marcas: '' });
  }
  return resultado;
}

function marcaPermitida(base: string, marca: string): boolean {
  if (marca === AGUDA || marca === DIERESIS) return VOCALES.has(base);
  return marca === VIRGULILLA && (base === 'n' || base === 'N');
}

/** Si `corregido` es `original` con tildes, eñes, diéresis o signos de apertura añadidos, y nada más. */
export function respetaElOriginal(original: string, corregido: string): boolean {
  const antes = grupos(original);
  const despues = grupos(corregido);
  if (antes.length !== despues.length) return false;
  return antes.every((grupo, i) => {
    const nuevo = despues[i];
    if (nuevo?.base !== grupo.base) return false;
    return nuevo.marcas === grupo.marcas || (grupo.marcas === '' && marcaPermitida(grupo.base, nuevo.marcas));
  });
}
