/**
 * Un reparto de los mensajes para cada regla que se quita. Con los de `quitar.py`, el programa del capítulo, se llega a dos
 * valores elegidos. Aquí el que pregunta con el 3 es otra vez Ana, que tiene que haber dejado antes el 1.
 */
import type { Maquina, Quitada } from './paxos.ts';

export type Paso =
  | { readonly tipo: 'entrega'; readonly numero: number; readonly maquina: Maquina }
  | { readonly tipo: 'apaga'; readonly maquina: Maquina };

/** «1a» entrega lo que haya del 1 para la A. «apaga a» la apaga y la vuelve a encender. */
const pasos = (escritos: string): readonly Paso[] =>
  Array.from(escritos.matchAll(/(apaga )?(\d*)([abc])/gu), ([, apaga, numero, letra]): Paso => {
    const maquina: Maquina = letra === 'a' ? 'a' : letra === 'b' ? 'b' : 'c';
    return apaga === undefined
      ? { tipo: 'entrega', numero: Number(numero), maquina }
      : { tipo: 'apaga', maquina };
  });

/** Ana tiene ya un voto cuando Bea pregunta, y a Bea se lo cuentan. */
const BEA_SE_ENTERA = '1a, 2a, 1b, 1b, 2b, 1c, 2a, 2b';

export const HISTORIAS: Readonly<Record<Quitada, readonly Paso[]>> = {
  ninguna: pasos(BEA_SE_ENTERA),
  'no-prepara': pasos('1a, 1b, 2a, 2b'),
  'propone-lo-suyo': pasos(BEA_SE_ENTERA),
  'acepta-siempre': pasos('1a, 1b, 2a, 2b, 2a, 2b, 1a, 1b'),
  // La C no ha prometido nada cuando acepta el azul, y luego lo cambia por un rojo más viejo.
  'al-aceptar-no-promete': pasos('1a, 2a, 1b, 2b, 1a, 3a, 2b, 2c, 1c, 3c, 3a, 3b'),
  olvida: pasos('1a, 2a, apaga a, 1b, 2b, 1a, 1c, 2a, 2b'),
};
