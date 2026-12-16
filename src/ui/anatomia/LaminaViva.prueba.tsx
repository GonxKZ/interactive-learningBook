import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { componerPorId } from './registro.ts';
import { anchoMinimoDe, LaminaViva } from './LaminaViva.tsx';

describe('LaminaViva en HTML estático', () => {
  it('dibuja en modo página con <h1>, anclas directas, mandos, leyenda y recorridos', () => {
    const { compuesta, problemas } = componerPorId('lam-linea-de-cache');
    expect(problemas).toEqual([]);
    expect(anchoMinimoDe(compuesta.escena)).toBeGreaterThan(0);

    const html = renderToStaticMarkup(
      createElement(LaminaViva, {
        compuesta,
        modo: 'pagina',
        raiz: '/',
        ajenas: new Map(),
      }),
    );
    expect(html).toContain('<h1 class="lamina__titulo"');
    expect(html).toContain('id="indice"');
    expect(html).toContain('data-mando="quitar"');
    expect(html).toContain('¿Y si no estuviera?');
    expect(html).toContain('Qué deja fuera');
    expect(html).toContain('Una carga que encuentra su línea');
  });

  it('en modo incrustada usa <span> como título y prefija los identificadores de ancla', () => {
    const { compuesta } = componerPorId('lam-linea-de-cache');
    const html = renderToStaticMarkup(
      createElement(LaminaViva, {
        compuesta,
        modo: 'incrustada',
        raiz: '/estratos/',
        ajenas: new Map(),
      }),
    );
    expect(html).not.toContain('<h1');
    expect(html).toContain('<span class="lamina__titulo"');
    expect(html).toContain('id="lam-linea-de-cache--indice"');
    expect(html).toContain('href="/estratos/biblioteca/amd-2023-sog-zen4-57647/"');
  });
});
