/**
 * Frases y palabras de un texto ya tapado (véase `lectura.ts`). Basta con acertar en la prosa corriente
 * del libro: puntos, abreviaturas, iniciales y números con decimales.
 */
import type { Tramo } from './lectura.ts';

const TERMINADOR = /[.?!…]+[»”’"')\]]*/gu;
const COMIENZO_DE_FRASE = /[\p{Lu}\p{N}¿¡«"“'‘([]/u;
const COMIENZO_SIN_DUDA = /[\p{Lu}¿¡]/u;
const PALABRA = /[\p{L}\p{N}]+(?:[.,'’·-][\p{L}\p{N}]+)*/gu;
const ULTIMA_PALABRA = /[\p{L}\p{N}]+$/u;
const PRIMERA_PALABRA = /^\p{L}+/u;
/** Una letra que va sola, como la de «C. Lattner», y no la última de «K&R». */
const LETRA_SUELTA = /(?<![^\s([«“-])\p{Lu}$/u;
const OTRA_INICIAL = /^\p{Lu}\./u;
const CON_SU_ARTICULO = /(?<![\p{L}\p{N}])(?:el|la|los|las|un|una)\s+\p{Lu}$/iu;

/** Las abreviaturas que en el libro van seguidas de algo que empieza por mayúscula o por número. */
const ABREVIATURAS: ReadonlySet<string> = new Set([
  'apdo',
  'aprox',
  'art',
  'cap',
  'caps',
  'cf',
  'dr',
  'dra',
  'ed',
  'ee',
  'fig',
  'figs',
  'ibíd',
  'núm',
  'op',
  'pág',
  'págs',
  'prof',
  'sr',
  'sra',
  'srta',
  'tel',
  'uu',
  'vol',
  'vols',
  'vs',
]);

/**
 * Con lo que empieza una frase y no un apellido. Detrás de «C.» distingue «C. Lattner» de «el otro está escrito en C.
 * Los dos funcionan», donde C es el lenguaje.
 */
const NINGUN_APELLIDO: ReadonlySet<string> = new Set(
  [
    'el la los las lo un una unos unas al del este esta esto estos estas ese esa eso esos esas aquel aquella aquello',
    'su sus cada todo toda todos todas otro otra otros otras algún alguna algunos algunas ningún ninguna cualquier',
    'varios varias muchos muchas mucho mucha pocos pocas ambos ambas dos tres cuatro cinco',
    'a ante bajo con contra de desde durante en entre hacia hasta para por según sin sobre tras',
    'y e o u ni que si pero aunque mientras cuando como donde porque pues',
    'se le les me te nos él ella ellos ellas quien quienes nadie nada algo alguien',
    'qué quién quiénes cómo cuándo dónde cuál cuáles cuánto cuánta cuántos cuántas',
    'no sí ya también tampoco solo así aquí ahí allí ahora antes después luego entonces siempre nunca además casi',
    'más menos todavía aún es son era eran fue está están hay tiene tienen',
  ].flatMap((renglon) => renglon.split(' ')),
);

function saltarBlancos(texto: string, desde: number): number {
  let posicion = desde;
  while (posicion < texto.length && /\s/u.test(texto.charAt(posicion))) posicion += 1;
  return posicion;
}

/** Dónde empieza la frase de detrás. La cita que va entera entre dos, `Calló. «No lo sé.» Y se fue`, no es de ninguna. */
function comienzo(texto: string, original: string, desde: number): number {
  const visible = saltarBlancos(texto, desde);
  return COMIENZO_SIN_DUDA.test(texto.charAt(visible)) ? visible : saltarBlancos(original, desde);
}

/** Si una letra con su punto es la inicial de un nombre. Detrás va el apellido, u otra inicial. */
function esInicial(antes: string, despues: string): boolean {
  const palabra = PRIMERA_PALABRA.exec(despues)?.[0];
  if (palabra === undefined || CON_SU_ARTICULO.test(antes)) return false;
  return OTRA_INICIAL.test(despues) || !NINGUN_APELLIDO.has(palabra.toLowerCase());
}

function esAbreviatura(antes: string, despues: string): boolean {
  if (LETRA_SUELTA.test(antes)) return esInicial(antes, despues);
  return ABREVIATURAS.has((ULTIMA_PALABRA.exec(antes)?.[0] ?? '').toLowerCase());
}

/**
 * Las frases de un texto. En `texto` van tapados el código y las citas, y en `original` se ven: una frase puede empezar
 * por cualquiera de los dos, «Falla en la primera. `malloc` devuelve cero», y no por eso es la misma que la de antes.
 */
export function frases(texto: string, original = texto): Tramo[] {
  const termina = (signos: string, inicio: number, fin: number): boolean => {
    const siguiente = saltarBlancos(original, fin);
    if (siguiente === original.length) return true;
    const primero = texto.charAt(siguiente);
    // Donde el texto está tapado empieza un código o una cita.
    if (siguiente === fin || !(/\s/u.test(primero) || COMIENZO_DE_FRASE.test(primero))) return false;
    if (!signos.startsWith('.') || signos.startsWith('..')) return true;
    return !esAbreviatura(texto.slice(0, inicio), texto.slice(siguiente));
  };
  const tramos: Tramo[] = [];
  let inicio = comienzo(texto, original, 0);
  for (const terminador of texto.matchAll(TERMINADOR)) {
    const fin = terminador.index + terminador[0].length;
    if (terminador.index >= inicio && termina(terminador[0], terminador.index, fin)) {
      tramos.push({ inicio, fin });
      inicio = comienzo(texto, original, fin);
    }
  }
  if (texto.slice(inicio).trim() !== '') tramos.push({ inicio, fin: original.trimEnd().length });
  return tramos;
}

export function palabras(texto: string): Tramo[] {
  return [...texto.matchAll(PALABRA)].map((palabra) => ({
    inicio: palabra.index,
    fin: palabra.index + palabra[0].length,
  }));
}
