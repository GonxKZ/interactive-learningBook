import { frase } from './frases.ts';
import type { Lectura } from './tipos.ts';
import { contarX86, escribirAtt } from './x86-escribir.ts';
import { leerX86 } from './x86-leer.ts';

const MAXIMO = 15;
/** Los que el manual de Intel marca como no válidos en el modo de 64 bits. */
const DE_32_BITS = new Set([
  0x06, 0x07, 0x0e, 0x16, 0x17, 0x1e, 0x1f, 0x27, 0x2f, 0x37, 0x3f, 0x60, 0x61, 0x82, 0x9a, 0xce, 0xd4, 0xd5,
  0xd6, 0xea,
]);

const SIN_LEER =
  'No es ninguna de las que sabe leer este decodificador, que en x86-64 llega a las cuentas con enteros, los saltos, la memoria y la pila.';

export function decodificarX86(bytes: readonly number[], direccion: bigint): Lectura {
  const { largo, campos, instruccion } = leerX86(bytes, direccion);
  if (largo > MAXIMO && bytes.length >= MAXIMO) {
    return { tipo: 'desconocida', motivo: 'Mide más de 15 bytes, y el procesador se niega a ejecutarla.' };
  }
  if (largo > bytes.length) {
    const quedan = bytes.length === 1 ? 'queda 1' : `quedan ${bytes.length}`;
    return { tipo: 'incompleta', motivo: `Hacen falta por lo menos ${largo} bytes, y aquí ${quedan}.` };
  }
  const [primero = 0] = bytes;
  if (DE_32_BITS.has(primero)) {
    const escrito = primero.toString(16).toUpperCase().padStart(2, '0');
    return {
      tipo: 'desconocida',
      motivo: `El byte ${escrito} era una instrucción en los x86 de 32 bits y en el modo de 64 dejó de serlo.`,
    };
  }
  if (instruccion === null) return { tipo: 'desconocida', motivo: SIN_LEER };
  return {
    tipo: 'instruccion',
    largo,
    texto: escribirAtt(instruccion),
    hace: frase(contarX86(instruccion, direccion + BigInt(largo))),
    campos,
  };
}
