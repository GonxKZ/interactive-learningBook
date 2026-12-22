import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { anadir, empezar, llevaA, MANERAS, ordenar, pedirOtra, quitar } from './caja.ts';
import type { Mundo } from './caja.ts';

const operacion = fc.oneof(
  fc.constant((mundo: Mundo) => anadir(mundo).mundo),
  fc.constant((mundo: Mundo) => ordenar(mundo).mundo),
  fc.constant((mundo: Mundo) => pedirOtra(mundo).mundo),
  fc.nat(15).map((posicion) => (mundo: Mundo) => quitar(mundo, posicion).mundo),
);
const mundos = fc
  .tuple(
    fc.constantFrom('abc', 'abcd', 'abcdef'),
    fc.constantFrom(4, 8),
    fc.array(operacion, { maxLength: 25 }),
  )
  .filter(([letras, cabida]) => letras.length <= cabida)
  .map(([letras, cabida, operaciones]) =>
    operaciones.reduce((mundo, hacer) => hacer(mundo), empezar(letras, cabida)),
  );

const enLaCaja = ({ bloques, caja, cuantas }: Mundo): readonly (string | null)[] =>
  (bloques.find(({ id }) => id === caja)?.casillas ?? []).slice(0, cuantas);

describe('leyes de la caja', () => {
  test.prop([mundos])('el handle lleva a c mientras exista, y si no, lo dice', (mundo) => {
    const { clase, letra } = llevaA(mundo, 'handle');
    expect([clase, letra]).toEqual(enLaCaja(mundo).includes('c') ? ['bien', 'c'] : ['no-esta', null]);
  });

  test.prop([mundos])('nadie dice «bien» si lo que encuentra no es c', (mundo) => {
    for (const manera of MANERAS) {
      const { clase, letra } = llevaA(mundo, manera);
      expect(clase === 'bien').toBe(letra === 'c');
    }
  });

  test.prop([mundos])('los bloques no se pisan ni dejan huecos', ({ bloques }) => {
    let libre = 0x1000;
    for (const { base, casillas } of bloques) {
      expect(base).toBe(libre);
      libre += casillas.length * 8;
    }
  });

  test.prop([mundos])('ninguna partícula se repite ni se pierde de la tabla', (mundo) => {
    const letras = enLaCaja(mundo);
    expect(new Set(letras).size).toBe(letras.length);
    const posiciones = mundo.tabla.flatMap(({ posicion }) => (posicion === null ? [] : [posicion]));
    expect(posiciones.toSorted((a, b) => a - b)).toEqual(letras.map((_, posicion) => posicion));
  });
});
