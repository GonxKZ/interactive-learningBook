import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { pasoDe, pasosDe, recorridoDe, saltoLargo, sitioDe, valorAlTirar, valorDe } from './recorrido.ts';
import type { Tira } from './recorrido.ts';

/** Tiras como las del libro: pasos de 1, 2 o 5 por una potencia de diez, y hasta un millón de ellos. */
const tira: fc.Arbitrary<Tira> = fc
  .record({
    unidad: fc.constantFrom(1, 2, 5),
    orden: fc.integer({ min: -6, max: 6 }),
    desde: fc.integer({ min: -500, max: 500 }),
    pasos: fc.oneof(fc.integer({ min: 1, max: 300 }), fc.integer({ min: 1, max: 1_000_000 })),
    logaritmica: fc.boolean(),
  })
  .map(({ unidad, orden, desde, pasos, logaritmica }) => {
    const paso = Number(`${unidad}e${orden}`);
    const de = (cuantos: number) => Number((cuantos * paso).toFixed(Math.max(0, -orden)));
    const primero = logaritmica ? Math.abs(desde) + 1 : desde;
    return {
      minimo: de(primero),
      maximo: de(primero + pasos),
      paso,
      escala: logaritmica ? 'logaritmica' : 'lineal',
    };
  });
const parte = fc.double({ min: 0, max: 1, noNaN: true });

test.prop([tira, parte])('la flecha llega a todos los pasos, y cada uno es distinto', (una, donde) => {
  const paso = Math.floor(donde * pasosDe(una));
  expect(pasoDe(una, valorDe(una, paso))).toBe(paso);
  if (paso > 0) expect(valorDe(una, paso)).toBeGreaterThan(valorDe(una, paso - 1));
});

test.prop([tira, parte, fc.constantFrom(1 / 100, 1 / 300, 1 / 900)])(
  'al tirar se cae siempre en un paso, y cerca del dedo',
  (una, donde, dedo) => {
    const valor = valorAlTirar(una, donde, dedo);
    expect(valorDe(una, pasoDe(una, valor))).toBe(valor);
    const alPaso = valorDe(una, pasoDe(una, valor) + (sitioDe(una, valor) < donde ? 1 : -1));
    // O está debajo del dedo, o es el paso más cercano, o una potencia redonda que estaba al lado.
    const lejos = Math.abs(sitioDe(una, valor) - donde);
    expect(lejos).toBeLessThanOrEqual(
      Math.max(dedo / 2 + 1e-9, 1 / 120 + 1e-9, Math.abs(sitioDe(una, alPaso) - donde) + 1e-9),
    );
  },
);

test.prop([tira, parte, fc.constantFrom(1 as const, -1 as const)])(
  'un salto largo se mueve hacia donde dice, salvo en la punta',
  (una, donde, hacia) => {
    const desde = valorDe(una, Math.round(donde * pasosDe(una)));
    const llega = saltoLargo(una, desde, hacia);
    expect(valorDe(una, pasoDe(una, llega))).toBe(llega);
    if (desde === (hacia === 1 ? una.maximo : una.minimo)) expect(llega).toBe(desde);
    else expect(Math.sign(llega - desde)).toBe(hacia);
  },
);

test.prop([tira])('la curva va de una punta a la otra, sin volver atrás', (una) => {
  const recorrido = recorridoDe(una);
  expect(recorrido[0]).toBe(una.minimo);
  expect(recorrido.at(-1)).toBe(una.maximo);
  expect(recorrido.every((valor, lugar) => lugar === 0 || valor > (recorrido[lugar - 1] ?? valor))).toBe(
    true,
  );
});
