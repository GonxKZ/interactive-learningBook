import { fc, test } from '@fast-check/vitest';
import { expect, it } from 'vitest';
import { repartidas } from './cada-dibujo.ts';

test.prop([
  fc.uniqueArray(fc.string(), { maxLength: 60 }),
  fc.uniqueArray(fc.string(), { minLength: 1, maxLength: 8 }),
])(
  'entre todos los archivos miran cada dibujo una vez, y ninguno se queda sin mirar',
  (dibujos, archivos) => {
    const partes = archivos.map((archivo) => repartidas(dibujos, archivo, archivos));
    expect(partes.flat().sort()).toEqual([...dibujos].sort());
    const tamanos = partes.map(({ length }) => length);
    expect(Math.max(...tamanos) - Math.min(...tamanos)).toBeLessThanOrEqual(1);
  },
);

it('un archivo que no se cuenta no puede callarse los suyos', () => {
  expect(() => repartidas(['ins-uno'], 'vistas-9.prueba.ts', ['vistas-1.prueba.ts'])).toThrow(
    'vistas-9.prueba.ts',
  );
});
