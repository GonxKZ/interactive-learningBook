import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { crearRed } from '#dominio/ontologia/red.ts';
import { vistasDe } from './alrededor.ts';

/** Palabras que necesitan a otras, con vueltas incluidas. */
const redes = fc
  .array(fc.array(fc.nat({ max: 24 }), { maxLength: 4 }), { minLength: 1, maxLength: 25 })
  .map((necesita) =>
    crearRed(
      necesita.map((otras, i) => ({
        id: `p-${i}`,
        nombre: `p ${i}`,
        vecinos: [...new Set(otras)]
          .filter((otra) => otra < necesita.length && otra !== i)
          .map((otra) => ({ termino: `p-${otra}`, vinculo: 'presupone' as const, explicacion: '' })),
      })),
    ),
  );

test.prop([redes])('cada vista cabe en la anterior, ninguna repite y la última es la palabra sola', (red) => {
  for (const id of red.palabras) {
    const vistas = vistasDe(red, id);
    expect(vistas.at(-1)?.palabras).toEqual([id]);
    for (const [i, { palabras }] of vistas.entries()) {
      expect(palabras[0]).toBe(id);
      expect(new Set(palabras).size).toBe(palabras.length);
      const anterior = vistas[i - 1];
      if (anterior !== undefined) {
        expect(palabras.length).toBeLessThan(anterior.palabras.length);
        expect(palabras.filter((una) => !anterior.palabras.includes(una))).toEqual([]);
      }
    }
  }
});
