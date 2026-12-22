import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { MONTON_NUEVO, liberar, pedir, trozoDe, trozosEnUso } from './asignador.ts';
import type { Monton } from './asignador.ts';

/** Todos los trozos del montón, ordenados: los que están en uso, los de la caché del hilo y los libres. */
const trozosDe = (monton: Monton): readonly (readonly [number, number])[] =>
  [
    ...[...Object.entries(trozosEnUso(monton)), ...Object.entries(monton.libres)].map(
      ([donde, mide]) => [Number(donde), mide] as const,
    ),
    ...Object.entries(monton.recientes).flatMap(([mide, lista]) =>
      lista.map((donde) => [donde, Number(mide)] as const),
    ),
  ].sort(([uno], [otro]) => uno - otro);

const racha = fc.record({
  /** Bytes que pide cada vez, o `null` si libera. */
  pide: fc.option(fc.oneof(fc.constantFrom(24, 48), fc.integer({ min: 0, max: 3000 })), { freq: 1 }),
  veces: fc.integer({ min: 1, max: 24 }),
  cual: fc.nat(),
});

test.prop([fc.array(racha, { maxLength: 24, size: 'max' })], { numRuns: 200 })(
  'los trozos cubren el montón sin pisarse ni dejar nada sin dueño',
  (rachas) => {
    let monton = MONTON_NUEVO;
    const vivos: number[] = [];
    for (const { pide, veces, cual } of rachas) {
      for (let vez = 0; vez < veces; vez += 1) {
        if (pide !== null) {
          const entrega = pedir(monton, pide);
          monton = entrega.monton;
          expect(trozosEnUso(monton)[entrega.posicion]).toBeGreaterThanOrEqual(trozoDe(pide));
          vivos.push(entrega.posicion);
        } else if (vivos.length > 0) {
          const [posicion = 0] = vivos.splice((cual + vez * 7) % vivos.length, 1);
          monton = liberar(monton, posicion);
        }
      }
      let final = MONTON_NUEVO.cima;
      for (const [donde, mide] of trozosDe(monton)) {
        expect(donde).toBe(final);
        final += mide;
      }
      expect(final).toBe(monton.cima);
      expect(Object.keys(trozosEnUso(monton))).toHaveLength(vivos.length);
      // Un trozo libre está en una lista o esperando, y nunca en dos sitios.
      const apuntados = [...Object.values(monton.listas).flat(), ...monton.porOrdenar];
      expect(apuntados.toSorted((uno, otro) => uno - otro)).toEqual(Object.keys(monton.libres).map(Number));
    }
  },
);
