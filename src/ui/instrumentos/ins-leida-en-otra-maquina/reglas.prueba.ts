import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import {
  disposicionDe,
  enElFormato,
  MAQUINAS,
} from '#dominio/instrumentos/ins-leida-en-otra-maquina/maquinas.ts';
import { dejaSitio, dondeSeEscribe, partesDe, POR_RENGLON } from './reglas.ts';

test('un tramo que cabe en su renglón no se parte', () => {
  expect(partesDe({ desde: 8, bytes: 8 })).toEqual([{ renglon: 1, desde: 0, hasta: 7 }]);
});

test('el `double` de la máquina de 32 bits pasa de un renglón al siguiente', () => {
  expect(partesDe({ desde: 4, bytes: 8 })).toEqual([
    { renglon: 0, desde: 4, hasta: 7 },
    { renglon: 1, desde: 0, hasta: 3 },
  ]);
});

propiedad.prop([fc.nat(40), fc.integer({ min: 1, max: 30 })])(
  'las partes son los mismos bytes, en orden y sin salirse del renglón',
  (desde, bytes) => {
    const casillas = partesDe({ desde, bytes }).flatMap((parte) => {
      expect(parte.hasta).toBeLessThan(POR_RENGLON);
      return Array.from(
        { length: parte.hasta - parte.desde + 1 },
        (_, i) => parte.renglon * POR_RENGLON + parte.desde + i,
      );
    });
    expect(casillas).toEqual(Array.from({ length: bytes }, (_, i) => desde + i));
  },
);

test('el nombre va en la parte más ancha y, si son iguales, en la primera', () => {
  const dondeVa = (tramos: readonly { readonly desde: number; readonly bytes: number }[]) =>
    tramos.map((tramo) => dondeSeEscribe(partesDe(tramo)));
  expect(dondeVa(enElFormato.tramos)).toEqual([0, 0, 0]);
  expect(dondeVa(disposicionDe(MAQUINAS.i386).tramos)).toEqual([0, 0, 0, 0]);
  expect(dondeSeEscribe(partesDe({ desde: 6, bytes: 8 }))).toBe(1);
});

test('lo que va detrás de un campo de un byte le deja sitio a su nombre', () => {
  const quienesCeden = (tramos: readonly { readonly desde: number; readonly bytes: number }[]) =>
    tramos.map((tramo) => dejaSitio(tramos, tramo));
  expect(quienesCeden(enElFormato.tramos)).toEqual([false, true, false]);
  expect(quienesCeden(disposicionDe(MAQUINAS['x86-64']).tramos)).toEqual([false, true, false, false]);
  // En el renglón siguiente no estorba.
  expect(
    quienesCeden([
      { desde: 7, bytes: 1 },
      { desde: 8, bytes: 8 },
    ]),
  ).toEqual([false, false]);
});
