import { readFile } from 'node:fs/promises';
import { describe, expect, it, vi } from 'vitest';
import { datosDeLamina } from '#ui/anatomia/registro.ts';
import { grabadoPequeno, PEQUENO } from './grabado-pequeno.ts';

// En las pruebas, Vitest deja vacías las hojas de estilo.
const { leer } = vi.hoisted(() => ({
  leer: async (hoja: string) => ({
    default: await readFile(new URL(`../${hoja}`, import.meta.url), 'utf8'),
  }),
}));
vi.mock('#ui/estilo/tokens.css?raw', () => leer('estilo/tokens.css'));
vi.mock('#ui/libro/estampa.css?raw', () => leer('libro/estampa.css'));

const CELDA = datosDeLamina('lam-celda-sram-de-seis-transistores');

describe('el grabado pequeño', () => {
  const claro = grabadoPequeno(CELDA, 'claro', 1) ?? '';
  const oscuro = grabadoPequeno(CELDA, 'oscuro', 1) ?? '';

  it('lleva dentro sus colores, porque a una imagen no le llegan los de la página', () => {
    expect(claro).toContain(`width="${PEQUENO.ancho}" height="${PEQUENO.alto}"`);
    for (const nombre of ['--papel', '--tinta', '--acento', '--tono', '--croma'])
      expect(claro).toMatch(new RegExp(`[{;]${nombre}:[^;}]+[;}]`, 'u'));
    expect(claro).toContain('color-scheme:light');
    expect(oscuro).toContain('color-scheme:dark');
  });

  it('es el mismo dibujo en los dos papeles', () => {
    const sinEstilo = (svg: string): string =>
      svg.replace(/<style>[\s\S]*<\/style>/u, '').replace(/data-tema="\w+"/u, '');
    expect(sinEstilo(oscuro)).toBe(sinEstilo(claro));
  });

  it('se tiñe del color de su volumen', () => {
    expect(grabadoPequeno(CELDA, 'claro', 2)).not.toBe(claro);
  });

  it('es XML: el CSS lleva «&» y va donde no molesta', () => {
    expect(claro).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" [^>]*><style><!\[CDATA\[/u);
    const sinCss = claro.replace(/<!\[CDATA\[[\s\S]*?\]\]>/u, '');
    expect(sinCss).not.toMatch(/&(?!(?:amp|lt|gt|quot|#\d+);)/u);
  });

  it('solo lleva letra que se pueda leer', () => {
    const cuerpos = [...claro.matchAll(/<text [^>]*matrix\(([^)]*)\)/gu)].map(([, matriz = '']) => {
      const [a = 0, b = 0, c = 0, d = 0] = matriz.split(' ').map(Number);
      return 100 * Math.min(Math.hypot(a, b), Math.hypot(c, d));
    });
    expect(cuerpos.filter((cuerpo) => cuerpo < 5)).toEqual([]);
  });
});
