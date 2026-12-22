import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sitioAlMargen, sitioDeLaNota } from './sitio-de-la-nota.ts';

const lamina = { alto: 600, hoja: { desde: 80, hasta: 430 }, aLaVista: { desde: -100, hasta: 800 } };

describe('dónde se pega la nota de una pieza', () => {
  it('encima de la leyenda, que es lo que menos falta hace', () => {
    expect(sitioDeLaNota({ ...lamina, nota: 200, pieza: { desde: 120, hasta: 160 } })).toBe(400);
  });

  it('arriba, si abajo taparía la pieza', () => {
    expect(sitioDeLaNota({ ...lamina, nota: 200, pieza: { desde: 380, hasta: 420 } })).toBe(80);
  });

  it('en la pantalla en la que se ha tocado, si la lámina es más alta', () => {
    const larga = { alto: 1500, hoja: { desde: 300, hasta: 1200 }, nota: 200 };
    const enPantalla = (desde: number) => ({ desde, hasta: desde + 700 });
    const pieza = { desde: 420, hasta: 460 };
    expect(sitioDeLaNota({ ...larga, aLaVista: enPantalla(350), pieza })).toBe(850);
    expect(sitioDeLaNota({ ...larga, aLaVista: enPantalla(500), pieza: { desde: 1050, hasta: 1090 } })).toBe(
      500,
    );
  });

  it('justo debajo, asomando, si en la pantalla no cabe sin taparla', () => {
    const baja = { ...lamina, alto: 1000, aLaVista: { desde: 100, hasta: 500 } };
    expect(sitioDeLaNota({ ...baja, nota: 320, pieza: { desde: 250, hasta: 290 } })).toBe(290);
  });

  it('en el lado con más sitio, si no cabe en ninguno sin tapar nada', () => {
    expect(sitioDeLaNota({ ...lamina, nota: 380, pieza: { desde: 300, hasta: 340 } })).toBe(0);
    expect(sitioDeLaNota({ ...lamina, nota: 500, pieza: { desde: 100, hasta: 140 } })).toBe(100);
  });

  test.prop([
    fc.integer({ min: 20, max: 700 }),
    fc.integer({ min: 0, max: 560 }),
    fc.integer({ min: 1, max: 200 }),
  ])('no se sale de la lámina si cabe en ella, y si puede no tapa la pieza', (nota, desde, mide) => {
    const pieza = { desde, hasta: Math.min(lamina.alto, desde + mide) };
    const arriba = sitioDeLaNota({ ...lamina, nota, pieza });
    if (nota <= lamina.alto) {
      expect(arriba).toBeGreaterThanOrEqual(0);
      expect(arriba + nota).toBeLessThanOrEqual(lamina.alto);
    } else expect(arriba).toBe(0);
    const cabe = lamina.alto - nota >= pieza.hasta || nota <= pieza.desde;
    const tapa = arriba < pieza.hasta && pieza.desde < arriba + nota;
    if (cabe) expect(tapa).toBe(false);
  });
});

describe('dónde se pega al margen', () => {
  it('nunca encima de la rueda, si hay sitio: debajo o, si no, arriba', () => {
    expect(sitioAlMargen({ alto: 600, nota: 200, rueda: { desde: 120, hasta: 204 } })).toBe(400);
    expect(sitioAlMargen({ alto: 600, nota: 250, rueda: { desde: 330, hasta: 414 } })).toBe(80);
    expect(sitioAlMargen({ alto: 600, nota: 500, rueda: { desde: 330, hasta: 414 } })).toBe(0);
  });
});
