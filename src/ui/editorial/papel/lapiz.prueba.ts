import { describe, expect, it } from 'vitest';
import { crearResorte, evaluar } from '#dominio/fisica/resorte.ts';
import { aspa, cerco, LADO, semillaDe } from './lapiz.ts';

const puntos = (trazo: string): readonly (readonly [number, number])[] =>
  [...trazo.matchAll(/(-?[\d.]+) (-?[\d.]+)/gu)].map(([, x, y]) => [Number(x), Number(y)]);

describe('lo que se marca a lápiz', () => {
  it('el aspa cruza la casilla con dos trazos, sin irse muy lejos de ella', () => {
    for (let semilla = 0; semilla < 200; semilla += 1) {
      const trazos = aspa(semilla);
      expect(trazos).toHaveLength(2);
      const [baja = [], sube = []] = trazos.map(puntos);
      for (const [x, y] of [...baja, ...sube]) {
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
        expect(Math.max(x, y)).toBeLessThanOrEqual(LADO);
      }
      // Uno va de arriba abajo por la izquierda y el otro por la derecha: siempre se cruzan.
      expect(baja[0]?.[0]).toBeLessThan(LADO / 2);
      expect(baja.at(-1)?.[0]).toBeGreaterThan(LADO / 2);
      expect(sube[0]?.[0]).toBeGreaterThan(LADO / 2);
      expect(sube.at(-1)?.[0]).toBeLessThan(LADO / 2);
    }
  });

  it('la misma casilla se marca siempre igual, y la de al lado, distinta', () => {
    expect(semillaDe('prediccion:a/1')).toBe(semillaDe('prediccion:a/1'));
    expect(semillaDe('prediccion:a/1')).not.toBe(semillaDe('prediccion:a/2'));
    expect(aspa(1)).toEqual(aspa(1));
    expect(aspa(1)).not.toEqual(aspa(2));
    expect(cerco(1)).not.toEqual(cerco(2));
  });

  it('el cerco rodea la casilla entera sin tocarla y se cierra pasándose un poco', () => {
    for (let semilla = 0; semilla < 200; semilla += 1) {
      const vuelta = puntos(cerco(semilla)).map(([x, y]) => [x - LADO / 2, y - LADO / 2] as const);
      // El cuadro impreso llega a 7,5 del centro por los lados y a 10,6 por las esquinas.
      for (const [x, y] of vuelta) expect(Math.hypot(x, y)).toBeGreaterThan(11.5);
      for (const [x, y] of vuelta) expect(Math.hypot(x, y)).toBeLessThan(18);
      const giro = vuelta.slice(1).reduce((suma, [x, y], i) => {
        const [antesX, antesY] = vuelta[i] ?? [0, 0];
        return suma + Math.atan2(antesX * y - antesY * x, antesX * x + antesY * y);
      }, 0);
      expect(giro).toBeGreaterThan(2 * Math.PI);
    }
  });
});

describe('el papel al levantarse', () => {
  it('sigue un resorte: la curva de la hoja de estilos es la de la física', async () => {
    const { readFile } = await import('node:fs/promises');
    const css = await readFile(new URL('./solapa.css', import.meta.url), 'utf8');
    const curva = /--al-levantarse: linear\(([^)]*)\)/u.exec(css)?.[1]?.split(',').map(Number) ?? [];
    expect(curva.length).toBeGreaterThan(10);
    const resorte = crearResorte(0.5);
    // La transición dura 620 ms; al final, la hoja está quieta.
    const esperada = curva.map((_, i) => {
      if (i === curva.length - 1) return 1;
      const { distancia } = evaluar(resorte, { distancia: 1, velocidad: 0 }, (i / (curva.length - 1)) * 0.62);
      return Math.round((1 - distancia) * 1000) / 1000;
    });
    expect(curva).toEqual(esperada);
  });
});
