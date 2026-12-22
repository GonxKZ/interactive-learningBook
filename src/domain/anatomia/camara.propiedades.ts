import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { detalleDe, encuadrar } from './camara.ts';
import type { PiezaEnPantalla } from './camara.ts';

const lado = fc.double({ min: 1, max: 5000, noNaN: true });
const fraccion = fc.double({ min: 0, max: 1, noNaN: true });
/** Una pieza cualquiera dentro de un lienzo cualquiera. */
const escenas = fc
  .tuple(lado, lado, fraccion, fraccion, fraccion, fraccion)
  .map(([ancho, alto, a, b, c, d]) => {
    const pieza = { ancho: Math.max(0.5, ancho * a), alto: Math.max(0.5, alto * b) };
    return {
      lienzo: { ancho, alto },
      pieza: { ...pieza, x: (ancho - pieza.ancho) * c, y: (alto - pieza.alto) * d },
    };
  });

describe('leyes de la cámara', () => {
  test.prop([escenas])(
    'la pieza abierta se ve entera y el dibujo cubre siempre su sitio',
    ({ lienzo, pieza }) => {
      const { x, y, escala } = encuadrar(pieza, lienzo);
      const holgura = 1e-6 * escala * Math.max(lienzo.ancho, lienzo.alto);
      expect(escala).toBeGreaterThanOrEqual(1);
      expect(x + escala * pieza.x).toBeGreaterThanOrEqual(-holgura);
      expect(y + escala * pieza.y).toBeGreaterThanOrEqual(-holgura);
      expect(x + escala * (pieza.x + pieza.ancho)).toBeLessThanOrEqual(lienzo.ancho + holgura);
      expect(y + escala * (pieza.y + pieza.alto)).toBeLessThanOrEqual(lienzo.alto + holgura);
      expect(Math.max(x, y)).toBeLessThanOrEqual(0);
      expect(x + escala * lienzo.ancho).toBeGreaterThanOrEqual(lienzo.ancho - holgura);
      expect(y + escala * lienzo.alto).toBeGreaterThanOrEqual(lienzo.alto - holgura);
    },
  );

  const DETALLES = ['textura', 'forma', 'nombre', 'partes'] as const;
  const piezas = fc.record({ ancho: lado, alto: lado, nombre: fc.record({ ancho: lado, alto: lado }) });
  const acercar = (pieza: PiezaEnPantalla, veces: number): PiezaEnPantalla => ({
    ...pieza,
    ancho: pieza.ancho * veces,
    alto: pieza.alto * veces,
  });

  test.prop([piezas, fc.array(piezas, { maxLength: 4 }), fc.double({ min: 1, max: 100, noNaN: true })])(
    'al acercarse nunca se enseña menos',
    (pieza, partes, veces) => {
      const lejos = detalleDe(pieza, partes);
      const cerca = detalleDe(
        acercar(pieza, veces),
        partes.map((parte) => acercar(parte, veces)),
      );
      expect(DETALLES.indexOf(cerca)).toBeGreaterThanOrEqual(DETALLES.indexOf(lejos));
    },
  );
});
