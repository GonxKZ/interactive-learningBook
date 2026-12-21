import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { apartado } from '../montaje/despiece.ts';
import { acercar, mandosEn, paradaCercana, piezaPresentada } from './avance.ts';

describe('mandosEn', () => {
  it('en 0 es la página impresa y en 1 está levantado y entero', () => {
    expect(mandosEn(0, 6)).toEqual({ levanta: 0, materia: 0, despiece: 0 });
    expect(mandosEn(1, 6)).toEqual({ levanta: 1, materia: 1, despiece: 0 });
    expect(mandosEn(7, 6)).toEqual({ levanta: 1, materia: 1, despiece: 1 });
  });

  it('en cada parada, la pieza que toca ha llegado y la siguiente no ha salido', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 40 }), fc.nat(39), (cuantas, k) => {
        fc.pre(k < cuantas);
        const { despiece } = mandosEn(k + 2, cuantas);
        expect(apartado(despiece, k, cuantas)).toBeCloseTo(1, 6);
        expect(apartado(despiece, k + 1, cuantas)).toBeCloseTo(0, 6);
        expect(piezaPresentada(k + 2, cuantas)).toBe(k);
      }),
    );
  });

  it('nunca retrocede al avanzar', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 7, noNaN: true }),
        fc.double({ min: 0, max: 7, noNaN: true }),
        (a, b) => {
          const [antes, despues] = [mandosEn(Math.min(a, b), 6), mandosEn(Math.max(a, b), 6)];
          expect(despues.levanta).toBeGreaterThanOrEqual(antes.levanta);
          expect(despues.materia).toBeGreaterThanOrEqual(antes.materia);
          expect(despues.despiece).toBeGreaterThanOrEqual(antes.despiece);
        },
      ),
    );
  });
});

describe('acercar', () => {
  const llegar = (desde: number, hacia: number): { ms: number; pasada: boolean } => {
    let marcha = { avance: desde, velocidad: 0 };
    let ms = 0;
    let pasada = false;
    while (marcha.avance !== hacia && ms < 20_000) {
      marcha = acercar(marcha, hacia, 16);
      ms += 16;
      pasada ||= Math.sign(marcha.avance - hacia) === Math.sign(hacia - desde) && marcha.avance !== hacia;
    }
    return { ms, pasada };
  };

  it('llega siempre, no se pasa y no hace esperar por muchas piezas que haya', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 30 }), fc.integer({ min: 0, max: 30 }), (desde, hacia) => {
        fc.pre(desde !== hacia);
        const { ms, pasada } = llegar(desde, hacia);
        expect(pasada).toBe(false);
        expect(ms).toBeLessThan(3000);
      }),
    );
  });

  it('al cambiar de idea a mitad de camino no da un tirón: la velocidad cambia poco a poco', () => {
    let marcha = { avance: 0, velocidad: 0 };
    for (let i = 0; i < 20; i += 1) marcha = acercar(marcha, 6, 16);
    const vuelta = acercar(marcha, 0, 16);
    expect(vuelta.velocidad).toBeGreaterThan(0);
    expect(vuelta.velocidad).toBeLessThan(marcha.velocidad);
  });
});

describe('paradaCercana', () => {
  it('al soltar el mando se va a la parada más próxima, y nunca se queda a medio levantar', () => {
    expect(paradaCercana(0.3, 6)).toBe(0);
    expect(paradaCercana(0.6, 6)).toBe(1);
    expect(paradaCercana(3.4, 6)).toBe(3);
    expect(paradaCercana(99, 6)).toBe(7);
  });
});
