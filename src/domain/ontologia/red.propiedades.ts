import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { crearRed } from './red.ts';

/** Un vocabulario cualquiera, con ciclos y con palabras sueltas. */
const vocabulario = fc.integer({ min: 1, max: 24 }).chain((cuantas) =>
  fc
    .array(fc.array(fc.nat(cuantas - 1), { maxLength: 4 }), { minLength: cuantas, maxLength: cuantas })
    .map((necesitan) =>
      necesitan.map((otras, i) => ({
        id: `t-${i}`,
        nombre: `t-${i}`,
        vecinos: otras.map((otra) => ({
          termino: `t-${otra}`,
          vinculo: 'presupone' as const,
          explicacion: 'Porque sí.',
        })),
      })),
    ),
);

describe('una red cualquiera', () => {
  test.prop([vocabulario])('necesitar y sostener son la misma relación vista del revés', (terminos) => {
    const { palabras, antes, despues } = crearRed(terminos);
    for (const id of palabras) {
      for (const otra of antes(id)) expect(despues(otra)).toContain(id);
      for (const otra of despues(id)) expect(antes(otra)).toContain(id);
    }
  });

  test.prop([vocabulario])('ninguna palabra está por debajo de lo que necesita', (terminos) => {
    const { palabras, necesita, antes, estrato } = crearRed(terminos);
    for (const id of palabras) {
      for (const otra of necesita(id)) {
        if (antes(otra).includes(id)) expect(estrato(otra)).toBe(estrato(id));
        else expect(estrato(otra)).toBeLessThan(estrato(id));
      }
    }
  });

  test.prop([vocabulario])('no hay estratos vacíos entre medias', (terminos) => {
    const { palabras, estrato } = crearRed(terminos);
    const alturas = new Set(palabras.map(estrato));
    expect(Math.max(...alturas)).toBe(alturas.size - 1);
  });

  test.prop([vocabulario])('el orden de lectura no deja nada para luego, salvo en un ciclo', (terminos) => {
    const { palabras, necesita, antes } = crearRed(terminos);
    for (const id of palabras) {
      const lectura = antes(id);
      expect(new Set(lectura).size).toBe(lectura.length);
      lectura.forEach((una, i) => {
        for (const otra of necesita(una)) {
          if (otra !== id && !antes(otra).includes(una)) expect(lectura.slice(0, i)).toContain(otra);
        }
      });
    }
  });
});
