/** Cómo se cuenta con palabras lo que hace una instrucción, igual en las tres ISA. */

const contraer = (frase: string): string =>
  frase.replaceAll(/\ba el byte\b/gu, 'al byte').replaceAll(/\bde el byte\b/gu, 'del byte');

export const frase = (texto: string): string => `${contraer(texto)}.`;

/** Un número en una frase lleva el signo menos de verdad, y no un guion. */
export const enFrase = (numero: number): string => (numero < 0 ? `−${-numero}` : String(numero));

export const conMayuscula = (texto: string): string => texto.slice(0, 1).toUpperCase() + texto.slice(1);
export const conMinuscula = (texto: string): string => texto.slice(0, 1).toLowerCase() + texto.slice(1);

/** «Con 32 bits y sin signo, divide a0 entre a1». */
export const conMatices = (matices: readonly string[], texto: string): string =>
  matices.length === 0 ? texto : `${conMayuscula(matices.join(' y '))}, ${conMinuscula(texto)}`;

export const enMemoria = (bytes: number, direccion: string): string =>
  bytes === 1
    ? `el byte que hay en la dirección ${direccion}`
    : `los ${bytes} bytes que hay en la dirección ${direccion}`;

/** Una dirección escrita como suma: «sp + 16», «x0 − 8». */
export function mas(base: string, distancia: number): string {
  if (distancia === 0) return base;
  return `${base} ${distancia < 0 ? '−' : '+'} ${Math.abs(distancia)}`;
}

/** «Suma 8 a x0» o «Resta 8 a x0», según el signo. */
export const sumarNumero = (cuanto: number, a: string): string =>
  cuanto < 0 ? `resta ${-cuanto} a ${a}` : `suma ${cuanto} a ${a}`;

export type Cuenta =
  | 'suma'
  | 'resta'
  | 'y'
  | 'o'
  | 'o-exclusiva'
  | 'y-no'
  | 'o-no'
  | 'o-exclusiva-no'
  | 'izquierda'
  | 'derecha'
  | 'derecha-signo'
  | 'giro'
  | 'producto'
  | 'cociente'
  | 'resto';

const LOGICAS: Partial<Record<Cuenta, string>> = {
  y: 'la Y lógica',
  o: 'la O lógica',
  'o-exclusiva': 'la O exclusiva',
};
const LOGICAS_NEGADAS: Partial<Record<Cuenta, string>> = {
  'y-no': 'la Y lógica',
  'o-no': 'la O lógica',
  'o-exclusiva-no': 'la O exclusiva',
};
const DESPLAZAMIENTOS: Partial<Record<Cuenta, string>> = {
  izquierda: 'a la izquierda',
  derecha: 'a la derecha, y rellena con ceros',
  'derecha-signo': 'a la derecha, y rellena con el bit de signo',
  giro: 'a la derecha, y mete por la izquierda los que se salen',
};

const bitsQue = (cuantos: string): string =>
  /^\d+$/u.test(cuantos)
    ? `${cuantos} ${cuantos === '1' ? 'bit' : 'bits'}`
    : `tantos bits como diga ${cuantos}`;

/** Una cuenta con dos operandos: `destino = a op b`. */
export function cuenta(que: Cuenta, destino: string, a: string, b: string): string {
  const mismo = destino === a;
  const guarda = mismo ? '' : ` y guarda el resultado en ${destino}`;
  const donde = mismo && /^(?:los|el) /u.test(destino) ? 'ahí mismo' : `en ${destino}`;
  const logica = LOGICAS[que];
  if (logica !== undefined) return `Hace ${logica} de ${a} y ${b}, y guarda el resultado ${donde}`;
  const negada = LOGICAS_NEGADAS[que];
  if (negada !== undefined) {
    return `Hace ${negada} de ${a} y ${b} con sus bits al revés, y guarda el resultado ${donde}`;
  }
  const desplaza = DESPLAZAMIENTOS[que];
  if (desplaza !== undefined) {
    return `Desplaza ${a} ${bitsQue(b)} ${desplaza}${mismo ? '' : `. Guarda el resultado en ${destino}`}`;
  }
  if (que === 'resta') return `Resta ${b} a ${a}${guarda}`;
  if (que === 'producto') return `Multiplica ${a} por ${b}${guarda}`;
  if (que === 'cociente') return `Divide ${a} entre ${b} y guarda el cociente en ${destino}`;
  if (que === 'resto') return `Divide ${a} entre ${b} y guarda el resto en ${destino}`;
  if (mismo) return b.startsWith('los ') || b.startsWith('el ') ? `Suma a ${a} ${b}` : `Suma ${b} a ${a}`;
  return `Suma ${a} y ${b}${guarda}`;
}

export const saltaSi = (destino: string, condicion: string): string =>
  `Salta a la dirección ${destino} si ${condicion}`;
