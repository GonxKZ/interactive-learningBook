import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VOLUMENES } from '#dominio/compartido/identificadores.ts';
import { cssDeTramas, PASO_DE_TRAMA, svgDeTrama, TRAMAS, urlDeTrama } from './tramas.ts';

describe('tramas de los volúmenes', () => {
  it('hay una por volumen, en orden', () => {
    expect(TRAMAS.map(({ volumen }) => volumen)).toEqual([...VOLUMENES]);
  });

  it('todas se dibujan distinto, con nombre propio y algo que evocan', () => {
    expect(new Set(TRAMAS.map(({ dibujo }) => dibujo)).size).toBe(TRAMAS.length);
    expect(new Set(TRAMAS.map(({ nombre }) => nombre)).size).toBe(TRAMAS.length);
    for (const trama of TRAMAS) expect(trama.evoca.length).toBeGreaterThan(10);
  });

  it('no fijan color: lo pone quien las usa', () => {
    for (const { dibujo } of TRAMAS) {
      expect(dibujo).not.toMatch(/#[0-9a-f]{3,8}\b|rgb|oklch|black|white/iu);
      expect(dibujo).toMatch(/currentColor/u);
    }
  });

  it('cada tesela es un SVG cuadrado del paso de la trama', () => {
    const svg = svgDeTrama(TRAMAS[0] ?? { volumen: 1, nombre: '', evoca: '', dibujo: '' });
    expect(svg).toMatch(
      new RegExp(
        `^<svg xmlns="http://www.w3.org/2000/svg" width="${PASO_DE_TRAMA}" height="${PASO_DE_TRAMA}"`,
        'u',
      ),
    );
    expect(svg.endsWith('</svg>')).toBe(true);
  });

  it('la dirección de datos escapa lo que CSS y las URL no admiten', () => {
    for (const trama of TRAMAS) {
      const url = urlDeTrama(trama);
      expect(url).toMatch(/^url\('data:image\/svg\+xml,[^'"#<>]+'\)$/u);
      expect(decodeURIComponent(url.slice("url('data:image/svg+xml,".length, -2))).toBe(svgDeTrama(trama));
    }
  });
});

describe('tramas.css', () => {
  it('está al día con tramas.ts (si falla, copia en tramas.css lo que imprime cssDeTramas())', () => {
    const css = readFileSync(new URL('./tramas.css', import.meta.url), 'utf8');
    const normalizar = (texto: string): string => texto.replace(/\s+/gu, ' ').trim();
    expect(normalizar(css)).toContain(normalizar(cssDeTramas()));
  });
});
