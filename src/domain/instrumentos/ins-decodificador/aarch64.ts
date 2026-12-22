import { cuentasConInmediato } from './aarch64-inmediatos.ts';
import { memoria } from './aarch64-memoria.ts';
import { palabraCon } from './aarch64-palabra.ts';
import type { Escrita, Palabra } from './aarch64-palabra.ts';
import { cuentasConRegistros } from './aarch64-registros.ts';
import { saltos } from './aarch64-saltos.ts';
import { palabraDe } from './bits.ts';
import { frase } from './frases.ts';
import type { Lectura } from './tipos.ts';

/** AArch64 para enteros: cuentas, saltos y memoria. Sin vectoriales, sin sistema y sin extensiones. */

const SIN_LEER =
  'No es ninguna de las que sabe leer este decodificador, que en AArch64 llega a las cuentas con enteros, los saltos y los accesos a memoria.';

/** Los bits 28 a 25 reparten todas las instrucciones en familias. */
function leerFamilia(palabra: Palabra): Escrita | null {
  const familia = palabra.p(28, 25);
  if (familia >> 1 === 0b100) return cuentasConInmediato(palabra);
  if (familia >> 1 === 0b101) return saltos(palabra);
  if ((familia & 0b101) === 0b100) return memoria(palabra);
  return (familia & 0b111) === 0b101 ? cuentasConRegistros(palabra) : null;
}

export function decodificarAarch64(todos: readonly number[], direccion: bigint): Lectura {
  if (todos.length < 4) {
    return {
      tipo: 'incompleta',
      motivo: `Una instrucción de AArch64 mide 4 bytes y aquí quedan ${todos.length}.`,
    };
  }
  const bytes = todos.slice(0, 4);
  const escrita = leerFamilia(palabraCon(bytes, palabraDe(bytes), direccion));
  if (escrita === null) return { tipo: 'desconocida', motivo: SIN_LEER };
  return {
    tipo: 'instruccion',
    largo: 4,
    texto: escrita.texto,
    hace: frase(escrita.hace),
    campos: escrita.campos,
  };
}
