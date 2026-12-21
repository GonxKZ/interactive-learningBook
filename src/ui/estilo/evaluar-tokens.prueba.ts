import { describe, expect, it } from 'vitest';
import { evaluarTokens } from './evaluar-tokens.ts';

const CSS = `
/* Un comentario con { llaves } que no cuentan. */
@layer base, otra;
@layer base {
  :root {
    --tono: 265;
    --croma: 0.04;
    --papel: light-dark(oklch(0.98 0 0), oklch(0.2 0 0));
    --tinta: light-dark(oklch(0.3 0 0), oklch(0.9 0 0));
    --sin-color: 3rem;
    --heredada: oklch(0.5 0.1 var(--tono));
  }
  [data-volumen='2'] {
    --tono: 30;
    --croma: 0.12;
  }
  :root,
  [data-volumen] {
    --acento: light-dark(oklch(0.47 var(--croma) var(--tono)), oklch(0.8 0.1 var(--tono)));
  }
  :root[data-tema='claro'] {
    color-scheme: light;
  }
}
`;

describe('evaluar los tokens de color', () => {
  it('elige la rama de light-dark según el tema', () => {
    const claro = evaluarTokens(CSS, 'claro', null);
    const oscuro = evaluarTokens(CSS, 'oscuro', null);
    expect(claro.get('papel')).toEqual({ l: 0.98, c: 0, h: 0 });
    expect(oscuro.get('papel')).toEqual({ l: 0.2, c: 0, h: 0 });
    expect(claro.has('sin-color')).toBe(false);
  });

  it('dentro de un volumen, recalcula lo que se declara en el volumen con su tono', () => {
    expect(evaluarTokens(CSS, 'claro', null).get('acento')).toEqual({ l: 0.47, c: 0.04, h: 265 });
    expect(evaluarTokens(CSS, 'claro', 2).get('acento')).toEqual({ l: 0.47, c: 0.12, h: 30 });
    expect(evaluarTokens(CSS, 'oscuro', 2).get('acento')).toEqual({ l: 0.8, c: 0.1, h: 30 });
  });

  it('lo que solo se declara en la raíz se hereda ya calculado, con el tono de la raíz', () => {
    expect(evaluarTokens(CSS, 'claro', 2).get('heredada')).toEqual({ l: 0.5, c: 0.1, h: 265 });
  });

  it('no inventa nada si un token usa otro que no existe', () => {
    expect(() => evaluarTokens(':root { --a: oklch(0.5 0.1 var(--b)); }', 'claro', null)).toThrow(/--b/u);
  });
});
