import { describe, expect, it } from 'vitest';
import { LADO, ruedaDe } from './rueda.ts';
import type { Punto } from './rueda.ts';

/** Lo que queda entre dos cuadrados derechos. Con menos de cero, se pisan. */
const entre = (uno: Punto, otro: Punto, lados: number): number =>
  Math.max(Math.abs(uno.x - otro.x), Math.abs(uno.y - otro.y)) - lados / 2;
const elMenor = (unos: readonly Punto[], otros: readonly Punto[], lados: number): number =>
  Math.min(
    ...unos.flatMap((uno, i) =>
      otros.flatMap((otro, j) => (unos === otros && i === j ? [] : [entre(uno, otro, lados)])),
    ),
  );

/** Un píxel, con la letra más pequeña a la que se dibuja la rueda. */
const PIXEL = 1 / 16;

describe.each([7, 8, 13, 19] as const)('una rueda de %i casillas', (cuantas) => {
  const una = ruedaDe(cuantas, false);
  const con = ruedaDe(cuantas, true);

  it('no se sale de su sitio', () => {
    for (const { x, y } of una.casillas)
      expect(Math.max(Math.abs(x), Math.abs(y)) + una.grande / 2).toBeLessThanOrEqual(LADO / 2 + 1e-9);
  });

  it('no tiene dos cuadrados que se pisen', () => {
    const { grande, chica, casillas, viejas } = con;
    expect(elMenor(casillas, casillas, 2 * grande)).toBeGreaterThanOrEqual(PIXEL);
    expect(elMenor(viejas, viejas, 2 * chica)).toBeGreaterThanOrEqual(PIXEL);
    expect(elMenor(casillas, viejas, grande + chica)).toBeGreaterThanOrEqual(PIXEL);
  });

  it('no pone el cerco encima de la letra', () => {
    const { grande, chica, cerco } = con;
    // El borde, el cerco y un píxel de aire.
    const hondo = (1 + cerco + 1) * PIXEL;
    // En la grande hay dos renglones de 1,05, de 0,6875 y 0,8125 em, y las cifras empiezan 0,11 por debajo.
    expect((grande - (0.6875 + 0.8125) * 1.05) / 2 + 0.11).toBeGreaterThanOrEqual(hondo);
    // En la chica, dos letras de 0,6875 em, que de ancho no llegan a 1,05 cada dos.
    expect((chica - 0.6875 * 1.05) / 2).toBeGreaterThanOrEqual(hondo);
  });

  it('deja las puntas de la lista fuera de los cuadrados', () => {
    const redondel = 0.3;
    for (const [i, punta] of una.puntas.entries())
      expect(elMenor([punta], una.casillas, una.grande + 2 * redondel), String(i)).toBeGreaterThan(0);
    for (const [i, punta] of con.puntas.entries())
      expect(elMenor([punta], con.viejas, con.chica + 2 * redondel), String(i)).toBeGreaterThan(0);
  });

  it('deja en el centro un cuadrado que no llega a ninguno', () => {
    const centro = { x: 0, y: 0 };
    expect(elMenor([centro], una.casillas, una.grande + 2 * una.libre)).toBeGreaterThan(0);
    expect(elMenor([centro], con.viejas, con.chica + 2 * con.libre)).toBeGreaterThan(0);
    // Ahí se escribe la cuenta de lo que ha cambiado, en tres renglones.
    expect(2 * con.libre).toBeGreaterThan(4);
  });
});
