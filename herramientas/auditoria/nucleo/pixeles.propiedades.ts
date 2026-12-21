import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { bloque, letra, lienzo } from './_pruebas/lienzos.ts';
import { contraste } from './color.ts';
import { medirContraste } from './pixeles.ts';

const canal = fc.integer({ min: 0, max: 255 });
const colores = fc.record({ r: canal, g: canal, b: canal });

describe('contraste medido en los píxeles', () => {
  test.prop([colores, colores])(
    'sobre un fondo liso, el contraste medido es el de los dos colores',
    (texto, fondo) => {
      // Por debajo de esta diferencia los píxeles de la letra no se distinguen del fondo.
      fc.pre(
        Math.max(Math.abs(texto.r - fondo.r), Math.abs(texto.g - fondo.g), Math.abs(texto.b - fondo.b)) >= 8,
      );
      const b = lienzo(12, 8, () => fondo);
      const a = letra(b, texto, bloque(2, 2, 6, 4));
      const [medida] = medirContraste(a, b, { x: 0, y: 0 }, [
        { indice: 0, tinta: { x: 0, y: 0, ancho: 12, alto: 8 }, color: { ...texto, a: 1 } },
      ]);
      expect(medida?.pixeles).toBe(24);
      expect(medida?.contraste).toBeCloseTo(contraste(texto, fondo), 6);
    },
  );
});
