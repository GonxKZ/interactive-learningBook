/** Lo que se lee: cómo se llama cada letra, qué pasa cuando llega y qué queda al cortar. */
import { numeroEscrito } from '../../texto/numeros.ts';
import { cortar, guardar, LENGUAJES, puntosDe, sePara } from './guardar.ts';
import type { Lenguaje } from './guardar.ts';

export const MAXIMO_DE_LETRAS = 16;

export const NOMBRES: Readonly<Record<Lenguaje, string>> = { java: 'Java', python: 'Python', rust: 'Rust' };
export const CUANTOS = ['ninguno', 'uno', 'dos', 'tres', 'cuatro'] as const;

export const escribir = (puntos: readonly number[]): string => String.fromCodePoint(...puntos);
export const enHexadecimal = (numero: number): string => numero.toString(16).padStart(2, '0');
/** Entre acentos graves. Si el lector escribe uno, se cambia por otro igual que no los cierre. */
export const enCodigo = (texto: string): string => `\`${texto.replaceAll('`', 'ˋ')}\``;

/** Una marca se dibuja encima de la letra de al lado, y lo invisible no se ve: de esos se dice su número. */
export function nombrar(punto: number): string {
  const letra = escribir([punto]);
  if (letra === ' ') return 'el espacio';
  if (/\p{M}/u.test(letra)) return `la marca \`${enHexadecimal(punto)}\``;
  if (/[\p{C}\p{Z}]/u.test(letra)) return `el carácter invisible \`${enHexadecimal(punto)}\``;
  return enCodigo(letra);
}
export const alEmpezar = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

/** El texto que ha escrito el lector, o por qué no vale. */
export function leer(texto: string): { readonly texto: string } | { readonly error: string } {
  const puntos = puntosDe(texto);
  if (puntos.length === 0) return { error: 'Escribe algo.' };
  if (/\p{Cc}/u.test(texto)) return { error: 'Tiene que ir en un solo renglón.' };
  if (puntos.length > MAXIMO_DE_LETRAS)
    return { error: `Caben ${MAXIMO_DE_LETRAS} letras, y aquí hay ${puntos.length}.` };
  if (/\p{Cs}/u.test(texto)) return { error: 'Hay medio carácter suelto.' };
  return { texto };
}

/** Lo que hacen Java y Python con una letra que ya no cabe en un byte. */
function siNoCabeEnUno(antes: readonly number[], punto: number): string {
  const ahora = [...antes, punto];
  const esPar = punto > 0xffff;
  const python = guardar('python', ahora).ancho;
  if (antes.length === 0)
    return esPar
      ? 'No cabe en dos bytes. En Java ocupa dos posiciones. Python usa cuatro.'
      : 'No cabe en un byte, y Java y Python usan dos.';
  if (guardar('java', antes).ancho === 1)
    return esPar
      ? 'No cabe en dos bytes. Java pasa todo el texto a dos bytes por posición y a ella le da dos posiciones. Python lo pasa a cuatro por letra.'
      : 'No cabe en un byte, y Java y Python pasan todo el texto a dos por letra.';
  if (guardar('python', antes).ancho !== python)
    return 'No cabe en dos bytes. En Java ocupa dos posiciones. Python pasa todo el texto a cuatro por letra.';
  if (esPar) return 'En Java ocupa dos posiciones, y en Python, cuatro bytes, como todas.';
  return python === 4
    ? 'En Java son dos bytes, y en Python, cuatro, como todas.'
    : 'En Java y en Python son dos bytes, como todas.';
}

export function contarLetra(antes: readonly number[], punto: number): string {
  const ahora = [...antes, punto];
  const quien = `${alEmpezar(nombrar(punto))} es el ${numeroEscrito(punto)}`;
  const { bytes } = guardar('rust', [punto]);
  if (guardar('java', ahora).ancho === 1)
    return bytes === 1
      ? `${quien} y cabe en un byte en los tres.`
      : `${quien}. En Java y en Python cabe en un byte. En Rust son dos.`;
  const cambia = antes.length > 0 && guardar('python', antes).ancho !== guardar('python', ahora).ancho;
  const rust = `En Rust ${bytes === 1 ? 'es uno' : `son ${CUANTOS[bytes] ?? bytes}`}`;
  return `${quien}. ${siNoCabeEnUno(antes, punto)} ${rust}${cambia ? ', y lo de antes no cambia' : ''}.`;
}

/** Lo que da cada uno al pedirle las primeras posiciones. `null` si se para con un error. */
export function loQueDa(lenguaje: Lenguaje, puntos: readonly number[], hasta: number): string | null {
  const corte = cortar(guardar(lenguaje, puntos), hasta);
  if (sePara(lenguaje, corte)) return null;
  // Media letra no es ningún carácter, y al escribirla sale una interrogación.
  return escribir(puntos.slice(0, corte.enteras)) + (corte.partida === null ? '' : '?');
}

const LOS_TRES = LENGUAJES.length;

export function contarCorte(puntos: readonly number[], hasta: number): string {
  const iguales = new Map<string, Lenguaje[]>();
  const aparte = new Map<Lenguaje, string>();
  for (const lenguaje of LENGUAJES) {
    const guardado = guardar(lenguaje, puntos);
    const corte = cortar(guardado, hasta);
    const { enteras, partida } = corte;
    const quien = NOMBRES[lenguaje];
    if (partida !== null) {
      const cual = nombrar(puntos[partida] ?? 0);
      aparte.set(
        lenguaje,
        sePara(lenguaje, corte)
          ? `${quien} se para, porque el byte ${hasta} está dentro de ${cual}.`
          : `${quien} parte ${cual} y sigue.`,
      );
    } else if (sePara(lenguaje, corte)) {
      aparte.set(lenguaje, `${quien} se para, porque solo tiene ${guardado.longitud}.`);
    } else {
      const da = enteras === puntos.length ? 'el texto entero' : enCodigo(escribir(puntos.slice(0, enteras)));
      iguales.set(da, [...(iguales.get(da) ?? []), lenguaje]);
    }
  }
  const dan = [...iguales].map(([da, quienes]) => {
    if (quienes.length === LOS_TRES) return `Los tres dan ${da}.`;
    return `${quienes.map((lenguaje) => NOMBRES[lenguaje]).join(' y ')} ${quienes.length === 1 ? 'da' : 'dan'} ${da}.`;
  });
  const pide = hasta === 1 ? 'Se pide el primero.' : `Se piden los ${hasta} primeros.`;
  return [pide, aparte.get('java'), ...dan, aparte.get('rust')]
    .filter((frase) => frase !== undefined)
    .join(' ');
}
