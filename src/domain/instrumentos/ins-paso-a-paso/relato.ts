import { frase } from '../ins-decodificador/frases.ts';
import { contarX86 } from '../ins-decodificador/x86-escribir.ts';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import type { Ancho } from '../ins-decodificador/x86-tipos.ts';
import type { Banderas } from './cuentas.ts';
import type { Cambio, Final, Paso } from './maquina.ts';
import { comoDireccion, deHex, enDecimal } from './numeros.ts';
import { comoSeLlama } from './programa.ts';
import type { Programa } from './programa.ts';

/** Contar con frases lo que ha hecho una instrucción. */

const PEQUENO = 1n << 20n;

/** Un número corriente se lee en decimal, y una dirección, en hexadecimal. */
export function legible(valor: bigint): string {
  const conSigno = BigInt.asIntN(64, valor);
  return conSigno > -PEQUENO && conSigno < PEQUENO
    ? enDecimal(valor)
    : comoDireccion(BigInt.asUintN(64, valor));
}

/** Las cuatro banderas de los saltos, como las cuenta el capítulo. */
export const CUATRO = [
  ['zf', 'ZF'],
  ['sf', 'SF'],
  ['cf', 'CF'],
  ['of', 'OF'],
] as const satisfies readonly (readonly [keyof Banderas, string])[];

const enBit = (valor: boolean): string => (valor ? '1' : '0');

function deBanderas(antes: Banderas, ahora: Banderas): string {
  const distintas = CUATRO.filter(([cual]) => antes[cual] !== ahora[cual]);
  if (distintas.length === 0) return '';
  const escritas = distintas.map(([cual, nombre]) => `${nombre} vale ${enBit(ahora[cual])}`);
  const ultima = escritas.at(-1) ?? '';
  const primeras = escritas.slice(0, -1);
  return `Ahora ${primeras.length === 0 ? ultima : `${primeras.join(', ')} y ${ultima}`}.`;
}

export function deFinal(final: Final): string {
  switch (final.tipo) {
    case 'termina':
      return `El programa termina con el código ${final.codigo}.`;
    case 'muere':
      return `${final.motivo}. El sistema operativo lo mata con \`${final.senal}\`.`;
    case 'no-sabe':
      return `${final.motivo}. La simulación se para aquí.`;
  }
}

const numeroDe = (bytes: readonly number[]): bigint =>
  bytes.reduce((suma, byte, lugar) => suma + (BigInt(byte) << BigInt(8 * lugar)), 0n);

/** Al escribir 1 o 2 bytes, lo que había por encima se queda. En hexadecimal se ve qué parte ha cambiado. */
function deRegistro(cifrasDeAntes: string, cifrasDeAhora: string, ancho: Ancho): string {
  const [antes, ahora] = [deHex(cifrasDeAntes), deHex(cifrasDeAhora)];
  const queda = ancho < 4 && antes >> BigInt(8 * ancho) !== 0n;
  const escribir = queda ? comoDireccion : legible;
  return `pasa de ${escribir(antes)} a ${escribir(ahora)}`;
}

function deCambio(cambio: Cambio, programa: Programa, ancho: Ancho): string {
  switch (cambio.tipo) {
    case 'registro':
      return `\`${registro64(cambio.numero)}\` ${deRegistro(cambio.antes, cambio.ahora, ancho)}.`;
    case 'banderas':
      return deBanderas(cambio.antes, cambio.ahora);
    case 'memoria':
      return cambio.ahora.length > 8
        ? `Escribe ${cambio.ahora.length} bytes a partir de ${comoDireccion(deHex(cambio.direccion))}.`
        : `En ${comoDireccion(deHex(cambio.direccion))} queda ${legible(numeroDe(cambio.ahora))}.`;
    case 'salto': {
      const a = comoSeLlama(programa, deHex(cambio.a));
      if (cambio.clase === 'sigue') return 'La condición no se cumple y sigue por la línea de abajo.';
      if (cambio.clase === 'vuelve') return `Vuelve a ${comoDireccion(deHex(cambio.a))}.`;
      return cambio.clase === 'llama' ? `Entra en ${a}.` : `Salta a ${a}.`;
    }
    case 'entrada':
      return cambio.cuantos === 0
        ? 'No queda nada por leer.'
        : `${cambio.cuantos === 1 ? 'Llega 1 byte' : `Llegan ${cambio.cuantos} bytes`} de la entrada.`;
    case 'salida':
      return `${cambio.cuantos === 1 ? 'Sale 1 byte' : `Salen ${cambio.cuantos} bytes`} por la pantalla.`;
    case 'final':
      return deFinal(cambio.final);
  }
}

/** Primero qué hace la instrucción y después qué ha cambiado. `siguiente` es la dirección de la que va detrás. */
export function relatar({ instruccion, cambios }: Paso, programa: Programa, siguiente: bigint): string {
  const que = instruccion === null ? '' : frase(contarX86(instruccion, siguiente));
  return [que, ...cambios.map((cambio) => deCambio(cambio, programa, instruccion?.ancho ?? 8))]
    .filter((una) => una !== '')
    .join(' ');
}
