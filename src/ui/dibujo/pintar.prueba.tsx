import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { componer, medidasDeMarca } from './componer.ts';
import { piezasDe } from './escena.ts';
import { anchoParaSuNumero, cuerposDe, Dibujo } from './pintar.tsx';
import type { VinculoPintado } from './pintar.tsx';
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
    // Lo que queda de cada nombre cuando no se lee: su número, fuera del rótulo que se esconde.
    expect(html).toMatch(
      /<\/g><g class="numero-solo" data-numero-de="a" data-en-vez-de="20" transform="translate\([\d.]+ [\d.]+\)"/u,
    );
    expect(html.match(/class="numero-solo"/gu)).toHaveLength(2);
    expect(html).toContain('--lienzo:560px;--proporcion:2.5455');
  });
});

describe('los vínculos', () => {
  const { escena } = componer(
    createElement(Lienzo, { ancho: 200, alto: 100, titulo: 'Dos líneas', descripcion: 'Se cruzan' }),
    { numeros: new Map() },
  );
  const vinculo = (relacion: number, texto: string): VinculoPintado => ({
    relacion,
    tipo: 'alimenta',
    desde: 'a',
    hacia: 'b',
    vista: null,
    puntos: [
      { x: 0, y: 50 },
      { x: 200, y: 50 },
    ],
    inicio: 'ninguna',
    fin: 'flecha',
    verbo: {
      tipo: 'rotulo',
      clase: 'verbo',
      letra: 'texto',
      peso: 400,
      para: null,
      numero: null,
      cuerpo: 12,
      ancla: 'start',
      caja: { x: 60, y: 40, ancho: 80, alto: 20 },
      renglones: [{ texto, x: 64, base: 54, ancho: 72 }],
      llamada: null,
    },
  });
  const html = renderToStaticMarkup(
    createElement(Dibujo, {
      escena,
      prefijo: 'lam-cruce',
      vinculos: [vinculo(0, 'entrega a'), vinculo(1, 'espera a')],
    }),
  );

  it('pinta todas las líneas antes que el primer verbo, y así ninguna cruza el de otra', () => {
    expect(html.match(/class="vinculo__linea"/gu)).toHaveLength(2);
    expect(html.match(/class="verbo__fondo"/gu)).toHaveLength(2);
    expect(html.lastIndexOf('class="vinculo__linea"')).toBeLessThan(html.indexOf('class="verbo__fondo"'));
  });

  it('el verbo dice de qué vínculo es, para que se encienda con su línea', () => {
    const [linea, verbo] = ['vinculo', 'verbo'].map((clase) =>
      new RegExp(`<g class="${clase} ${clase}--alimenta"([^>]*data-relacion="1"[^>]*)>`, 'u').exec(html),
    );
    expect(linea?.[1]).toBeDefined();
    expect(verbo?.[1]).toBe(linea?.[1]);
  });
});

describe('la anchura desde la que cabe el número de una pieza', () => {
  const { escena } = componer(
    createElement(
      Lienzo,
      {
        ancho: 800,
        alto: 400,
        titulo: 'Una dentro de otra',
        descripcion: 'Una caja con otra pequeña dentro',
      },
      createElement(
        Bloque,
        { pieza: 'grande', x: 40, y: 40, ancho: 600, alto: 300, rotulo: 'La grande' },
        createElement(Bloque, { pieza: 'chica', x: 40, y: 80, ancho: 90, alto: 50, rotulo: 'Chica' }),
      ),
    ),
    {
      numeros: new Map([
        ['grande', 1],
        ['chica', 12],
      ]),
    },
  );
  const [grande, chica] = piezasDe(escena.elementos);

  it('a esa anchura el globo llena lo que queda de la pieza, y ni un punto más', () => {
    const desde = chica === undefined ? null : anchoParaSuNumero(chica, 800);
    const rotulo = chica?.hijos.find((hijo) => hijo.tipo === 'rotulo');
    expect(desde).not.toBeNull();
    const escala = (desde ?? 0) / 800;
    const globo = medidasDeMarca(12, 11);
    const libre = {
      ancho: ((chica?.caja.x ?? 0) + (chica?.caja.ancho ?? 0) - (rotulo?.caja.x ?? 0)) * escala,
      alto: ((chica?.caja.y ?? 0) + (chica?.caja.alto ?? 0) - (rotulo?.caja.y ?? 0)) * escala,
    };
    const sobra = Math.min(libre.ancho - globo.ancho, libre.alto - globo.alto);
    expect(sobra).toBeGreaterThanOrEqual(0);
    expect(sobra).toBeLessThan(0.2);
  });

  it('la de fuera no la necesita, porque nadie puede representarla', () => {
    expect(grande === undefined ? 0 : anchoParaSuNumero(grande, 800)).toBeNull();
    const html = renderToStaticMarkup(createElement(Dibujo, { escena, prefijo: 'lam-dos' }));
    expect(html.match(/data-cabe-desde="\d+"/gu)).toHaveLength(1);
  });
});
