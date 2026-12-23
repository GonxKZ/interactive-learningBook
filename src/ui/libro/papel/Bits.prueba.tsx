import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { AtributosDePieza } from '#ui/laboratorio/vista.ts';
import { Bits } from './Bits.tsx';
import type { GrupoDeBits } from './bits.ts';

const pieza = (id: string): AtributosDePieza => ({
  'data-pieza': id,
  'data-elegida': undefined,
  'data-senalada': undefined,
  'data-cambiada': id === 'n/bit-1' ? '' : undefined,
  'data-vecina': undefined,
  role: 'button',
  tabIndex: -1,
  'aria-label': `Pieza ${id}`,
});
const dibujar = (grupos: readonly GrupoDeBits[]): string =>
  renderToStaticMarkup(createElement(Bits, { grupos, pieza }));

describe('Bits', () => {
  it('cada bit y cada grupo es una pieza, y cada bit dice cuánto vale en su sitio', () => {
    const html = dibujar([
      {
        id: 'n',
        nombre: 'cifra',
        bits: [
          { id: 'n/bit-1', valor: 1, peso: '−2' },
          { id: 'n/bit-0', valor: 0, peso: '1' },
        ],
        pie: '0x2',
      },
    ]);
    expect([...html.matchAll(/data-pieza="([^"]+)"/gu)].map(([, id]) => id)).toEqual([
      'n',
      'n/bit-1',
      'n/bit-0',
    ]);
    expect(html).toContain('aria-label="Pieza n/bit-1" aria-description="En este sitio vale −2"');
    expect([...html.matchAll(/data-bit="([^"]+)"/gu)].map(([, valor]) => valor)).toEqual(['1', '0']);
    expect(html).toContain('0x2');
  });

  it('un bit sin escribir deja su casilla con un punto', () => {
    const html = dibujar([{ id: null, nombre: null, bits: [{ id: 'x', valor: null, peso: null }] }]);
    expect(html).toContain('data-bit="vacio"');
    expect(html).toContain('<b data-valor="true">·</b>');
    expect(html).toContain('aria-label="Pieza x"');
    expect(html).not.toContain('aria-description');
    expect(html).not.toContain('bits__nombre');
    expect(html).not.toContain('bits__pie');
  });

  it('en cinta no lleva pesos: los pone quien la coloca', () => {
    const grupos = [{ id: null, nombre: null, bits: [{ id: 'x', valor: 1, peso: '1' }] }] as const;
    const html = renderToStaticMarkup(createElement(Bits, { grupos, pieza, forma: 'cinta' }));
    expect(html).toContain('data-forma="cinta"');
    expect(html).not.toContain('bits__peso');
  });

  it('en una larga, cada ocho bits dicen lo que vale el primero', () => {
    const bits = Array.from({ length: 23 }, (_, lugar) => {
      const k = 22 - lugar;
      return { id: `f/bit-${String(k)}`, valor: 0, peso: `2^${String(k)}` } as const;
    });
    const html = dibujar([{ id: 'f', nombre: 'fracción', bits }]);
    expect([...html.matchAll(/bits__desde"[^>]*>([^<]*)</gu)].map(([, peso]) => peso)).toEqual([
      '2^22',
      '2^15',
      '2^7',
    ]);
    expect(html).not.toContain('bits__peso');
    expect(html).toContain('aria-label="Pieza f/bit-3" aria-description="En este sitio vale 2^3"');
  });
});
