import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { codificarPng, decodificarPng } from './png.ts';
import type { Imagen } from './png.ts';

const imagenes: fc.Arbitrary<Imagen> = fc
  .tuple(fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 12 }))
  .chain(([ancho, alto]) =>
    fc
      .uint8Array({ minLength: ancho * alto * 4, maxLength: ancho * alto * 4 })
      .map((datos) => ({ ancho, alto, datos })),
  );

describe('PNG', () => {
  test.prop([imagenes])('lo que se codifica se decodifica igual, píxel a píxel', (imagen) => {
    const vuelta = decodificarPng(codificarPng(imagen));
    expect({ ...vuelta, datos: [...vuelta.datos] }).toEqual({ ...imagen, datos: [...imagen.datos] });
  });
});
