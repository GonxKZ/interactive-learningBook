/**
 * Expresiones regulares escritas como frases. Las reglas guardan listas de frases legibles y aquí se
 * convierten en búsquedas que respetan las palabras del español: «año» no se encuentra dentro de «daño».
 */

const LIMITE_ANTES = '(?<![\\p{L}\\p{N}])';
const LIMITE_DESPUES = '(?![\\p{L}\\p{N}])';

/** Un espacio de la frase admite cualquier blanco, saltos de línea incluidos. */
const unir = (frases: readonly string[]): string =>
  frases.map((frase) => frase.replaceAll(' ', '\\s+')).join('|');

/** Una frase que empieza por un signo, como «, destacando», puede ir pegada a la palabra anterior. */
const EMPIEZA_POR_SIGNO = /^[,;:.¿¡«"“]/u;

/**
 * Busca cualquiera de las frases, sin distinguir mayúsculas. Dentro de una frase vale la sintaxis de las
 * expresiones regulares: «cabe (destacar|señalar)», «es (muy )?importante». Un espacio admite cualquier
 * blanco, saltos de línea incluidos.
 */
export function expresion(frases: readonly string[]): RegExp {
  const conLimite = unir(
    frases.map((frase) => (EMPIEZA_POR_SIGNO.test(frase) ? frase : `${LIMITE_ANTES}${frase}`)),
  );
  return new RegExp(`(?:${conLimite})${LIMITE_DESPUES}`, 'giu');
}

/**
 * Como `expresion`, pero solo al principio del texto. Delante puede haber signos de apertura, que no
 * forman parte de lo encontrado.
 */
export function alEmpezar(frases: readonly string[]): RegExp {
  return new RegExp(`(?<=^[¿¡«"“'‘(]*)(?:${unir(frases)})${LIMITE_DESPUES}`, 'iu');
}

const TERMINACIONES_AR = [
  'a',
  'an',
  'ó',
  'aron',
  'aba',
  'aban',
  'ará',
  'arán',
  'aría',
  'arían',
  'e',
  'en',
  'ando',
  'ado',
  'ada',
  'ados',
  'adas',
  'ar',
  'ara',
  'aran',
];
const TERMINACIONES_ER = [
  'e',
  'en',
  'ió',
  'ieron',
  'ía',
  'ían',
  'erá',
  'erán',
  'ería',
  'erían',
  'a',
  'an',
  'iendo',
  'ido',
  'ida',
  'idos',
  'idas',
  'er',
  'iera',
  'ieran',
];
const TERMINACIONES_IR = TERMINACIONES_ER.map((terminacion) => terminacion.replace(/^er/u, 'ir'));

/**
 * Las formas de un verbo regular que salen en las frases hechas: tercera persona, gerundio, participio
 * e infinitivo. Las irregulares se añaden a mano: `formas('jugar', 'juega', 'juegan')`.
 */
export function formas(infinitivo: string, ...irregulares: readonly string[]): string {
  const raiz = infinitivo.slice(0, -2);
  const terminaciones = infinitivo.endsWith('ar')
    ? TERMINACIONES_AR
    : infinitivo.endsWith('er')
      ? TERMINACIONES_ER
      : TERMINACIONES_IR;
  return `(?:${[...irregulares, ...terminaciones.map((terminacion) => raiz + terminacion)].join('|')})`;
}

/** Las formas de un adjetivo o de un nombre: «rápido» da «rápida», «rápidos» y «rápidas». */
export function flexiones(lema: string): readonly string[] {
  if (lema.endsWith('o')) return [lema, `${lema.slice(0, -1)}a`, `${lema}s`, `${lema.slice(0, -1)}as`];
  if (lema.endsWith('or')) return [lema, `${lema}a`, `${lema}es`, `${lema}as`];
  if (lema.endsWith('z')) return [lema, `${lema.slice(0, -1)}ces`];
  if (/[aeiouáéíóú]$/u.test(lema)) return [lema, `${lema}s`];
  return [lema, `${lema}es`];
}
