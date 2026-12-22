import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { componer } from './componer.ts';
import { cuerposDe, Dibujo } from './pintar.tsx';
import { Bloque, Flecha, Lienzo } from './primitivas.tsx';

describe('pintar una escena en SVG', () => {
  it('genera solo las tramas y puntas usadas y expone los datos de cada pieza', () => {
    const { escena, problemas } = componer(
      createElement(
        Lienzo,
        { ancho: 560, alto: 220, titulo: 'Ejemplo SVG', descripcion: 'Dos bloques con flecha' },
        createElement(Bloque, {
          pieza: 'a',
          x: 20,
          y: 30,
          ancho: 180,
          alto: 120,
          rotulo: 'Bloque A',
          trama: 'diagonal',
          linea: 'observacion',
        }),
        createElement(Bloque, {
          pieza: 'b',
          x: 340,
          y: 30,
          ancho: 180,
          alto: 120,
          rotulo: 'Bloque B',
        }),
        createElement(Flecha, {
          puntos: [
            { x: 200, y: 90 },
            { x: 340, y: 90 },
          ],
          linea: 'observacion',
        }),
      ),
      {
        numeros: new Map([
          ['a', 1],
          ['b', 2],
        ]),
      },
    );
    expect(problemas).toEqual([]);
    const html = renderToStaticMarkup(createElement(Dibujo, { escena, prefijo: 'lam-ejemplo' }));
    expect(html).toContain('viewBox="0 0 560 220"');
    expect(html).toContain('id="lam-ejemplo-trama-diagonal"');
    expect(html).not.toContain('lam-ejemplo-trama-ladrillo');
    expect(html).toContain('id="lam-ejemplo-punta-flecha"');
    expect(html).toContain('data-pieza="a"');
    expect(html).toContain('data-caja="20 30 180 120"');
    expect(html).toContain('class="forma__regla"');
    expect(html).toContain('class="trazo__regla"');
    expect(html).toContain('<title id="lam-ejemplo-titulo">Ejemplo SVG</title>');
    expect(cuerposDe(escena)).toEqual([20]);
  });
});
