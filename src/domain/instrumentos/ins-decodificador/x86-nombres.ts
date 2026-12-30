import { de, hexadecimal } from './bits.ts';
import type { Ancho, EnMemoria, EnRegistro } from './x86-tipos.ts';

const PRIMEROS = 'ax cx dx bx sp bp si di'.split(' ');

export function nombreDeRegistro({ numero, ancho, segundoByte }: Omit<EnRegistro, 'tipo'>): string {
  if (numero > 7) return `r${numero}${{ 1: 'b', 2: 'w', 4: 'd', 8: '' }[ancho]}`;
  if (segundoByte) return de(['ah', 'ch', 'dh', 'bh'], numero - 4);
  const raiz = de(PRIMEROS, numero);
  if (ancho === 1) return numero < 4 ? `${raiz.slice(0, 1)}l` : `${raiz}l`;
  return `${{ 2: '', 4: 'e', 8: 'r' }[ancho]}${raiz}`;
}

export const registro64 = (numero: number): string =>
  nombreDeRegistro({ numero, ancho: 8, segundoByte: false });

export const SUFIJOS: Readonly<Record<Ancho, string>> = { 1: 'b', 2: 'w', 4: 'l', 8: 'q' };

export const CONDICIONES = 'o no b ae e ne be a s ns p np l ge le g'.split(' ');

/** Qué bandera mira cada condición, y qué quiere decir después de un `cmp`. */
export const SE_CUMPLE = [
  'la bandera OF vale 1 (hubo desbordamiento)',
  'la bandera OF vale 0 (no hubo desbordamiento)',
  'la bandera CF vale 1 (menor, sin signo)',
  'la bandera CF vale 0 (mayor o igual, sin signo)',
  'la bandera ZF vale 1 (son iguales)',
  'la bandera ZF vale 0 (no son iguales)',
  'CF o ZF vale 1 (menor o igual, sin signo)',
  'CF y ZF valen 0 (mayor, sin signo)',
  'la bandera SF vale 1 (negativo)',
  'la bandera SF vale 0 (cero o positivo)',
  'la bandera PF vale 1 (número par de unos en el byte bajo)',
  'la bandera PF vale 0 (número impar de unos en el byte bajo)',
  'SF y OF son distintas (menor)',
  'SF y OF son iguales (mayor o igual)',
  'ZF vale 1 o SF y OF son distintas (menor o igual)',
  'ZF vale 0 y SF y OF son iguales (mayor)',
];

/** En la primera página de la memoria no hay nada. De ahí en adelante, un número sin base es una dirección. */
const PRIMERA_DIRECCION = 0x1000;
/** «rdi + 8·rcx − 16», y «0x401025 + 8·rdi» si es el sitio de una tabla. */
export function sumaDeDireccion({ base, indice, escala, desplazamiento }: EnMemoria): string {
  const sumandos = [
    ...(base === null ? [] : [registro64(base)]),
    ...(indice === null ? [] : [escala === 1 ? registro64(indice) : `${escala}·${registro64(indice)}`]),
  ];
  if (base === null && (desplazamiento >= PRIMERA_DIRECCION || (indice === null && desplazamiento < 0))) {
    return [hexadecimal(BigInt.asUintN(64, BigInt(desplazamiento))), ...sumandos].join(' + ');
  }
  if (sumandos.length === 0) return String(desplazamiento);
  if (desplazamiento === 0) return sumandos.join(' + ');
  return `${sumandos.join(' + ')} ${desplazamiento < 0 ? '−' : '+'} ${Math.abs(desplazamiento)}`;
}
