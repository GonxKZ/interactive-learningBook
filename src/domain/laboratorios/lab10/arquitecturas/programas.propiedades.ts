import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { crearCajaConClases, CUATRO_CLASES, huellaConClases } from '../../../particulas/clases.ts';
import { huellaTras } from '../../../particulas/bufer.ts';
import { huellaCanonico, ladoDeCaja } from '../../../particulas/modelo.ts';
import type { IdPrograma, Mundo } from './disposicion.ts';
import { empujar, ordenDePartida } from './empujones.ts';
import { disponer, PROGRAMAS } from './disposicion.ts';
import { cargar, moverFotograma, particulasDe } from './programas.ts';
import { mundos } from './_pruebas/mundos.ts';

/** Las partículas de un programa después de unos cuantos fotogramas, empujones incluidos. */
function correr(programa: IdPrograma, mundo: Mundo, fotogramas: number) {
  const disposicion = disponer(programa, mundo);
  let memoria = cargar(disposicion, mundo);
  let orden = ordenDePartida(mundo.cuantas);
  for (let k = 0; k < fotogramas; k += 1) {
    const empujado = empujar(disposicion, memoria, orden);
    orden = empujado.orden;
    memoria = moverFotograma(disposicion, empujado.memoria, ladoDeCaja(mundo.cuantas)).memoria;
  }
  return particulasDe(disposicion, memoria);
}

const fotogramas = fc.integer({ min: 0, max: 12 });

describe('los seis programas', () => {
  test.prop([mundos, fotogramas, fc.constantFrom(...PROGRAMAS)], { numRuns: 100 })(
    'dejan las partículas con los mismos bits que el modelo del libro',
    (mundo, cuantos, programa) => {
      const { cuantas, semilla, clases } = mundo;
      const suyas = correr(programa, mundo, cuantos);
      expect(suyas.map(({ id }) => id)).toEqual(suyas.map((_, lugar) => lugar));
      const [primera, ...resto] = CUATRO_CLASES;
      const caja = crearCajaConClases({
        cuantas,
        semilla,
        clases: [primera, ...resto.slice(0, clases - 1)],
        conFuerzas: true,
      });
      expect(huellaCanonico(suyas)).toBe(huellaConClases(caja, cuantos));
    },
  );

  test.prop([mundos, fotogramas, fc.constantFrom(...PROGRAMAS)], { numRuns: 40 })(
    'con una sola clase, mueven la caja de la primera página',
    (mundo, cuantos, programa) => {
      const suyas = correr(programa, { ...mundo, clases: 1 }, cuantos);
      expect(huellaCanonico(suyas)).toBe(huellaTras(mundo.cuantas, cuantos, mundo.semilla));
    },
  );

  test.prop([mundos, fc.constantFrom(...PROGRAMAS)], { numRuns: 60 })(
    'solo tocan memoria suya, y nunca lo que el paso no necesita',
    (mundo, programa) => {
      const disposicion = disponer(programa, mundo);
      const { accesos } = moverFotograma(disposicion, cargar(disposicion, mundo), ladoDeCaja(mundo.cuantas));
      const quietos = new Set(
        disposicion.fichas.flatMap((ficha) => ficha.quietos.map(({ direccion }) => direccion)),
      );
      for (const { direccion, bytes, tipo } of accesos) {
        const suyo = disposicion.bloques.find(
          (bloque) => direccion >= bloque.direccion && direccion + bytes <= bloque.direccion + bloque.bytes,
        );
        expect(suyo).toBeDefined();
        if (tipo === 'escritura') expect(direccion).toBeGreaterThanOrEqual(disposicion.base);
        expect(quietos.has(direccion)).toBe(false);
      }
    },
  );
});
