/** La letra de los letreros, sobre los colores de verdad de la página: en los dos temas y en los ocho volúmenes. */
import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import {
  colorDeLetra,
  colorDeLetraEnCss,
  colorDelHuecoEnCss,
  CRUCE,
  tamanoDeLetra,
  TINTE_DE_LA_LUZ,
} from '#dominio/grabado/letra.ts';
import { desdeOklch, luminancia, wcag } from './contraste.ts';
import { evaluarTokens } from './evaluar-tokens.ts';
import type { Tema } from './evaluar-tokens.ts';

type Rgb = readonly [number, number, number];

const CSS = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const TEMAS: readonly Tema[] = ['claro', 'oscuro'];
const VOLUMENES = [1, 2, 3, 4, 5, 6, 7, 8];
const EXTREMOS: Readonly<Record<'black' | 'white', Rgb>> = { black: [0, 0, 0], white: [1, 1, 1] };

const mezclar = ([a, b, c]: Rgb, [x, y, z]: Rgb, t: number): Rgb => [
  a + (x - a) * t,
  b + (y - b) * t,
  c + (z - c) * t,
];

function leer(tema: Tema, volumen: number): (token: string) => Rgb {
  const tokens = evaluarTokens(CSS, tema, volumen);
  return (token) => {
    const color = tokens.get(token) ?? tokens.get(token.slice(2));
    if (color === undefined) throw new Error(`No está ${token}`);
    const [r, g, b] = desdeOklch(color).map((x) => Math.min(1, Math.max(0, x)));
    return [r ?? 0, g ?? 0, b ?? 0];
  };
}

/** El contraste de la letra con la cara en la que va, y el mejor que se puede tener en esa cara. */
function contrastes(luz: number, tema: Tema, volumen: number): { suyo: number; mejor: number } {
  const token = leer(tema, volumen);
  const cara = mezclar(token('--papel'), token('--acento'), luz * TINTE_DE_LA_LUZ);
  const color = colorDeLetra(luz, tema);
  const letra = mezclar(token(color.token), EXTREMOS[color.hacia], color.cuanto);
  return {
    suyo: wcag(letra, cara),
    mejor: luminancia(cara) > 0.179 ? wcag([0, 0, 0], cara) : wcag([1, 1, 1], cara),
  };
}

describe('la letra de una pieza encendida', () => {
  it.each(TEMAS)('se lee con cualquiera de las luces que se usan, en %s', (tema) => {
    const luces = [0, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 1];
    const peor = Math.min(...VOLUMENES.flatMap((v) => luces.map((luz) => contrastes(luz, tema, v).suyo)));
    expect(peor).toBeGreaterThanOrEqual(4.5);
  });

  test.prop([
    fc.double({ min: 0, max: 1, noNaN: true }),
    fc.constantFrom(...TEMAS),
    fc.constantFrom(...VOLUMENES),
  ])(
    'mientras se enciende llega a 4,5, o se queda a un paso de lo mejor que permite la cara',
    (luz, tema, v) => {
      const { suyo, mejor } = contrastes(luz, tema, v);
      expect(suyo).toBeGreaterThanOrEqual(Math.min(4.5, mejor - 0.3));
    },
  );

  it('sin luz va en la tinta de la página, y encendida del todo, en la que va sobre el acento', () => {
    expect(colorDeLetraEnCss(0)).toBe('var(--tinta)');
    expect(colorDeLetraEnCss(1)).toBe('var(--sobre-acento)');
  });

  it('a medias, en claro va al negro y en oscuro al blanco', () => {
    expect(colorDeLetraEnCss(0.5)).toBe(
      'light-dark(var(--tinta), color-mix(in srgb, white 93%, var(--tinta)))',
    );
    expect(colorDeLetraEnCss(0.7)).toBe(
      'light-dark(color-mix(in srgb, black 47%, var(--tinta)), color-mix(in srgb, black 6%, var(--sobre-acento)))',
    );
  });

  it('el hueco de la letra es del color liso de su cara, y sin luz solo hace falta en oscuro', () => {
    expect(colorDelHuecoEnCss(0)).toBe('light-dark(transparent, var(--papel))');
    expect(colorDelHuecoEnCss(0.5)).toBe('color-mix(in srgb, var(--acento) 46%, var(--papel))');
    expect(colorDelHuecoEnCss(1)).toBe('color-mix(in srgb, var(--acento) 92%, var(--papel))');
  });

  it('la letra del color del acento y la serigrafía clara lo dejan siempre', () => {
    expect(colorDelHuecoEnCss(0, 'acento')).toBe('var(--papel)');
    expect(colorDelHuecoEnCss(1, 'claro')).toBe('var(--papel)');
  });

  it('cambia de bando una sola vez, en su cruce', () => {
    for (const tema of TEMAS) {
      const bandos = Array.from({ length: 1001 }, (_, i) => colorDeLetra(i / 1000, tema).token);
      expect(bandos.lastIndexOf('--tinta')).toBe(Math.floor(CRUCE[tema] * 1000));
      expect(bandos.indexOf('--sobre-acento')).toBe(Math.floor(CRUCE[tema] * 1000) + 1);
    }
  });
});

it('para que la letra mida 9 píxeles, el renglón tiene que medir casi 10,5', () => {
  expect(tamanoDeLetra(9)).toBeCloseTo(7.74, 12);
  expect(tamanoDeLetra(10.47)).toBeGreaterThan(9);
});
