import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { ladoDeCaja } from '../../../particulas/modelo.ts';
import { disponer, PROGRAMAS } from './disposicion.ts';
import { pisar, pisada } from './pisada.ts';
import { cargar, moverFotograma } from './programas.ts';
import { mundos } from './_pruebas/mundos.ts';

describe('la pisada de un programa', () => {
  test.prop([mundos, fc.constantFrom(...PROGRAMAS)], { numRuns: 100 })(
    'son las líneas que toca de verdad al mover un fotograma',
    (mundo, programa) => {
      const disposicion = disponer(programa, mundo);
      const { accesos } = moverFotograma(disposicion, cargar(disposicion, mundo), ladoDeCaja(mundo.cuantas));
      const lineas = new Set(accesos.map(({ direccion }) => Math.floor(direccion / 64)));
      const bytes = new Set(
        accesos.flatMap(({ direccion, bytes: cuantos }) =>
          Array.from({ length: cuantos }, (_, k) => direccion + k),
        ),
      );
      expect(pisar(disposicion)).toMatchObject({ lineas: lineas.size, bytes: bytes.size });
    },
  );

  test.prop([mundos, fc.constantFrom(...PROGRAMAS), fc.integer({ min: 1, max: 900 })], { numRuns: 100 })(
    'se cuenta igual por periodos que partícula a partícula',
    (mundo, programa, cuantas) => {
      const grande = { ...mundo, cuantas };
      expect(pisada(programa, grande)).toEqual(pisar(disponer(programa, grande)));
    },
  );
});
