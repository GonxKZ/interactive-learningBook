import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { reparos, sitioDeLaNota } from './sitio-de-la-nota.ts';

/** Una lámina de teléfono: el dibujo, la tira al pie de la hoja, la rueda y la leyenda. */
const lamina = {
  alto: 600,
  aLaVista: { desde: -100, hasta: 800 },
  nota: 150,
  pieza: { desde: 120, hasta: 160 },
  mandos: [
    { desde: 340, hasta: 400 },
    { desde: 430, hasta: 514 },
  ],
};
const sinMandos = { ...lamina, mandos: [] };

describe('dónde se pega la nota de una pieza', () => {
  it('al pie, encima de la leyenda, si allí no estorba', () => {
    expect(sitioDeLaNota(sinMandos)).toBe(450);
    expect(sitioDeLaNota({ ...lamina, nota: 80 })).toBe(520);
  });

  it('encima de la tira, si al pie taparía la rueda', () => {
    expect(sitioDeLaNota(lamina)).toBe(190);
  });

  it('encima de la pieza, si debajo no hay sitio', () => {
    expect(sitioDeLaNota({ ...lamina, pieza: { desde: 220, hasta: 260 } })).toBe(70);
  });

  it('en la pantalla en la que se ha tocado, si la lámina es más alta', () => {
    const larga = { ...sinMandos, alto: 1500, nota: 200 };
    const enPantalla = (desde: number) => ({ desde, hasta: desde + 700 });
    expect(sitioDeLaNota({ ...larga, aLaVista: enPantalla(350), pieza: { desde: 420, hasta: 460 } })).toBe(
      850,
    );
    expect(sitioDeLaNota({ ...larga, aLaVista: enPantalla(500), pieza: { desde: 1050, hasta: 1090 } })).toBe(
      850,
    );
  });

  it('entera en la pantalla aunque tape la tira, si no puede ser todo, y la rueda queda libre', () => {
    expect(sitioDeLaNota({ ...lamina, nota: 230 })).toBe(200);
  });

  it('justo debajo de la pieza, asomando, si en la pantalla no cabe sin taparla', () => {
    const baja = { ...sinMandos, alto: 1000, aLaVista: { desde: 100, hasta: 500 } };
    expect(sitioDeLaNota({ ...baja, nota: 320, pieza: { desde: 250, hasta: 290 } })).toBe(290);
  });

  it('encima de una pieza que ocupa la pantalla entera, antes que donde no se vea', () => {
    const enorme = { ...sinMandos, alto: 2000, aLaVista: { desde: 500, hasta: 1000 } };
    expect(sitioDeLaNota({ ...enorme, pieza: { desde: 200, hasta: 1500 } })).toBe(850);
  });

  it('al margen, donde no hay pieza que tapar, dentro de la pantalla y sin tapar la rueda', () => {
    const margen = { alto: 840, nota: 200, pieza: null, mandos: [{ desde: 430, hasta: 514 }] };
    expect(sitioDeLaNota({ ...margen, aLaVista: { desde: -20, hasta: 840 } })).toBe(640);
    expect(sitioDeLaNota({ ...margen, aLaVista: { desde: -20, hasta: 740 } })).toBe(540);
    expect(sitioDeLaNota({ ...margen, aLaVista: { desde: -20, hasta: 620 } })).toBe(230);
  });

  const tramo = (hasta: number) =>
    fc.tuple(fc.integer({ min: 0, max: hasta }), fc.integer({ min: 1, max: 200 })).map(([desde, mide]) => ({
      desde,
      hasta: desde + mide,
    }));

  test.prop([
    fc.record({
      alto: fc.integer({ min: 100, max: 700 }),
      aLaVista: fc
        .tuple(fc.integer({ min: -400, max: 400 }), fc.integer({ min: 200, max: 900 }))
        .map(([desde, mide]) => ({ desde, hasta: desde + mide })),
      nota: fc.integer({ min: 20, max: 500 }),
      pieza: fc.option(tramo(600)),
      mandos: fc.array(tramo(600), { maxLength: 2 }),
    }),
  ])('no se sale de la lámina, y si hay un sitio perfecto lo encuentra', (cual) => {
    const elegido = sitioDeLaNota(cual);
    const ultimo = Math.max(0, cual.alto - cual.nota);
    expect(elegido).toBeGreaterThanOrEqual(0);
    expect(elegido).toBeLessThanOrEqual(ultimo);
    const perfecto = (arriba: number) => reparos(arriba, cual).every((reparo) => reparo === 0);
    const hay = Array.from({ length: ultimo + 1 }, (_, arriba) => arriba).some(perfecto);
    expect(perfecto(elegido)).toBe(hay);
  });
});
