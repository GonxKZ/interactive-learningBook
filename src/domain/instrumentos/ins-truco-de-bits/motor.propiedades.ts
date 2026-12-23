/** Con cualquier palabra, los trucos dan lo que se cuenta mirando los bits de uno en uno. */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { motor } from './motor.ts';
import { aCero, deUnoEnUno, marcados } from './trucos.ts';
import type { Truco } from './trucos.ts';

const hastaElFinal = (truco: Truco, palabra: number): number => {
  let estado = motor.iniciar({ truco, palabra });
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
    ({ estado } = motor.reducir(estado, accion));
  return estado.renglones.at(-1) ?? 0;
};

/** Al azar, un byte a cero o a uno sale una vez de cada 256. Aquí salen a menudo. */
const byte = fc.oneof(fc.constantFrom(0, 1, 0x7f, 0x80, 0x81, 0xff), fc.integer({ min: 0, max: 255 }));
const palabra = fc
  .tuple(byte, byte, byte, byte)
  .map((bytes) => bytes.reduce((valor, uno) => valor * 256 + uno, 0));

test.prop([fc.constantFrom<Truco>('quitar', 'aislar', 'potencia'), palabra])(
  'quitar, aislar y subir de potencia',
  (truco, x) => {
    expect(hastaElFinal(truco, x)).toBe(deUnoEnUno(truco, x));
  },
);

test.prop([palabra])(
  'el primer byte marcado es el primero a cero, y ninguno a cero se queda sin marca',
  (x) => {
    const marcas = marcados(hastaElFinal('byte-a-cero', x));
    expect(marcas[0]).toBe(aCero(x)[0]);
    expect(marcas).toEqual(expect.arrayContaining([...aCero(x)]));
  },
);
