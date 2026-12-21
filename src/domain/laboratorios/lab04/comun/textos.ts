/**
 * Cómo se leen los números de este laboratorio: hasta cuatro cifras, juntas; a partir de cinco, en
 * grupos de tres con un espacio fino que no se parte; los decimales, con coma; las direcciones, en
 * hexadecimal y en grupos de cuatro.
 */
const FINO = '\u202f';
const KIB = 1024;

const agrupar = (cifras: string, cuantas: number): string =>
  cifras.replace(new RegExp(`\\B(?=(?:[0-9a-f]{${cuantas}})+$)`, 'gu'), FINO);

/** «4096», «16 777 216», «−5». */
export function numero(entero: number): string {
  const cifras = String(Math.abs(Math.trunc(entero)));
  return `${entero < 0 ? '−' : ''}${cifras.length > 4 ? agrupar(cifras, 3) : cifras}`;
}

/** Con `decimales` cifras tras la coma como mucho: «15,3», «12». */
export function decimal(valor: number, decimales: number): string {
  const [entera = '0', fraccion = ''] = valor.toFixed(decimales).split('.');
  const sinCeros = fraccion.replace(/0+$/u, '');
  return sinCeros === '' ? numero(Number(entera)) : `${numero(Number(entera))},${sinCeros}`;
}

/** «1 byte», «8 bytes». */
export const cantidad = (cuantos: number, uno: string, varios: string): string =>
  `${numero(cuantos)} ${cuantos === 1 ? uno : varios}`;

const UNIDADES = [
  { bytes: KIB ** 3, nombre: 'GiB' },
  { bytes: KIB ** 2, nombre: 'MiB' },
  { bytes: KIB, nombre: 'KiB' },
] as const;

/** Un tamaño en la unidad en la que mejor se lee: «24 bytes», «132 KiB», «38,1 MiB». */
export function tamano(bytes: number): string {
  const unidad = UNIDADES.find((una) => bytes >= una.bytes);
  return unidad === undefined
    ? cantidad(bytes, 'byte', 'bytes')
    : `${decimal(bytes / unidad.bytes, 1)} ${unidad.nombre}`;
}

/** «0x5555 5555 6000». */
export const hexadecimal = (direccion: number): string => `0x${agrupar(direccion.toString(16), 4)}`;

/** «a, b y c», con «e» delante de una palabra que empieza por el sonido i. */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  if (partes.length === 1) return ultima;
  const y = /^(?:i|hi(?!e))/iu.test(ultima) ? 'e' : 'y';
  return `${partes.slice(0, -1).join(', ')} ${y} ${ultima}`;
}
