/**
 * Las conversiones que entre llaves no valen porque pueden perder algo por el camino: de `2.5` a `int`, o de un
 * `long` cualquiera a `int`. N4950 [dcl.init.list] ¶7. Tamaños de x86-64 con Linux.
 */
import type { Expresion } from './arbol.ts';
import { esEntero, esReal } from './conversiones.ts';
import type { Operando } from './conversiones.ts';
import { cvDe } from './tipos.ts';
import type { Tipo } from './tipos.ts';

const REALES = ['float', 'double', 'long double'];
const nivel = (tipo: Tipo): number => (tipo.clase === 'fundamental' ? REALES.indexOf(tipo.nombre) : -1);

/** Los bits de cada entero que guardan valor, y si tiene signo. */
const BITS: Readonly<Record<string, readonly [number, boolean]>> = {
  bool: [1, false],
  char: [7, true],
  'signed char': [7, true],
  'unsigned char': [8, false],
  char8_t: [8, false],
  short: [15, true],
  'unsigned short': [16, false],
  char16_t: [16, false],
  wchar_t: [31, true],
  int: [31, true],
  'unsigned int': [32, false],
  char32_t: [32, false],
  long: [63, true],
  'long long': [63, true],
  'unsigned long': [64, false],
  'unsigned long long': [64, false],
};
const bitsDe = (tipo: Tipo) => (tipo.clase === 'fundamental' ? BITS[tipo.nombre] : undefined);

/** ¿Pueden guardarse todos los valores de un tipo en el otro? */
function caben(desde: Tipo, hacia: Tipo): boolean {
  const [tiene, cabe] = [bitsDe(desde), bitsDe(hacia)];
  if (tiene === undefined || cabe === undefined) return false;
  return tiene[0] <= cabe[0] && (cabe[1] || !tiene[1]);
}

/** El valor de un número escrito tal cual, o `undefined` si puede ser una constante y aquí no se calcula. */
function constante(expresion: Expresion | null, { tipo, categoria }: Operando): number | null | undefined {
  if (expresion?.clase === 'literal' && expresion.forma === 'entero') {
    const cifras = expresion.texto.replaceAll("'", '').replace(/[uUlLzZ]+$/u, '');
    // Con un `0` delante, el número está en base 8: `0377` es 255.
    const valor = Number(cifras.replace(/^0(?=[0-7])/u, '0o'));
    return Number.isNaN(valor) ? undefined : valor;
  }
  // Una variable sin `const` no es una constante, y su valor no cuenta.
  if (expresion?.clase === 'nombre' && categoria === 'lvalue' && !cvDe(tipo).includes('const')) return null;
  return undefined;
}

export function estrecha(
  operando: Operando,
  hacia: Tipo,
  expresion: Expresion | null,
): 'no' | 'sí' | 'no-se-sabe' {
  const { tipo } = operando;
  if (tipo.clase === 'puntero' || tipo.clase === 'miembro')
    return hacia.clase === 'fundamental' && hacia.nombre === 'bool' ? 'sí' : 'no';
  if (esReal(tipo) && esEntero(hacia)) return 'sí';
  if (esReal(tipo) && esReal(hacia) && nivel(tipo) <= nivel(hacia)) return 'no';
  if (esEntero(tipo) && esEntero(hacia) && caben(tipo, hacia)) return 'no';
  const valor = constante(expresion, operando);
  if (valor === null) return 'sí';
  if (valor === undefined || !esEntero(tipo)) return 'no-se-sabe';
  // Hasta 2^24, un `float` guarda todos los enteros.
  if (esReal(hacia)) return valor <= 2 ** 24 ? 'no' : 'no-se-sabe';
  const cabe = bitsDe(hacia);
  return cabe === undefined ? 'no-se-sabe' : valor < 2 ** cabe[0] ? 'no' : 'sí';
}
