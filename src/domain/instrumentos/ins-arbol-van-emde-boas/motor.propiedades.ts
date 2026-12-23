import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { UNIVERSO } from './arbol.ts';
import { mesaDelArbolDeVanEmdeBoas } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Accion } from './motor.ts';

const numeros = fc.integer({ min: 0, max: UNIVERSO - 1 });
const acciones: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 4, arbitrary: fc.constant({ tipo: 'seguir' as const }) },
  {
    weight: 6,
    arbitrary: fc.record({ tipo: fc.constantFrom('meter' as const, 'sacar', 'buscar'), x: numeros }),
  },
);

probarAccionesDelLector(mesaDelArbolDeVanEmdeBoas, acciones);

describe('con cualquier conjunto', () => {
  test.prop([fc.uniqueArray(numeros), numeros])('el array y el árbol dicen lo mismo', (guardados, x) => {
    const [array, arbol] = (['array', 'arbol'] as const).map((forma) =>
      motor.iniciar({ forma, numeros: guardados, x }),
    );
    expect(arbol?.sale).toBe(array?.sale);
  });
});
