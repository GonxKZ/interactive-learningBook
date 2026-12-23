import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import { componerPorId, idsDeLaminas } from './registro.ts';
import { LaminaViva } from './LaminaViva.tsx';

describe('LaminaViva en HTML estático', () => {
  it('dibuja en modo página con <h1>, anclas directas, las piezas y los hilos', () => {
    const { compuesta, problemas } = componerPorId('lam-linea-de-cache');
    expect(problemas).toEqual([]);
    expect(compuesta.estampa?.anchoMinimo).toBeGreaterThan(0);

    const html = renderToStaticMarkup(
      createElement(LaminaViva, {
        compuesta,
        modo: 'pagina',
        raiz: '/',
        ajenas: new Map(),
        obras: new Map(),
      }),
    );
    expect(html).toContain('<h1 class="lamina__titulo"');
    expect(html).toContain('id="indice"');
    expect(html).toContain('data-mando="quitar"');
    expect(html).toContain('>Si faltara.</button> La L1 tendría que comparar');
    expect(html).toContain('<span class="hilo__texto">Una coincide: se lee solo esa vía.</span>');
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
        obras: new Map([['amd-2023-sog-zen4-57647', { titulo: 'Guía de Zen 4' }]]),
      }),
    );
    expect(html).not.toContain('<h1');
    expect(html).toContain('<span class="lamina__titulo"');
    expect(html).toContain('id="lam-linea-de-cache--indice"');
    expect(html).toContain('href="/estratos/biblioteca/amd-2023-sog-zen4-57647/"><cite>Guía de Zen 4</cite>');
    expect(html).not.toMatch(/>[^<]*amd-2023-sog-zen4-57647[^<]*</u);
  });

  it('sin dibujo enseña el texto de las piezas: entero en su página, plegado dentro de un capítulo', () => {
    const { compuesta } = componerPorId('lam-linea-de-cache');
    const [enPagina, incrustada] = (['pagina', 'incrustada'] as const).map((modo) =>
      renderToStaticMarkup(
        createElement(LaminaViva, {
          compuesta: { ...compuesta, estampa: null },
          modo,
          raiz: '/',
          ajenas: new Map(),
          obras: new Map(),
        }),
      ),
    );
    for (const html of [enPagina, incrustada]) {
      expect(html).toContain('Esta lámina todavía no está dibujada.');
      expect(html).toContain('Una carga que encuentra su línea');
      expect(html).not.toContain('class="lamina__dibujo"');
    }
    expect(enPagina).not.toContain('<details');
    expect(incrustada).toContain('<details class="lamina__plegada"');
  });

  it('escribe lo que cabe en una pieza y lo que ocupa, para leerlo y para dibujarlo', () => {
    const { compuesta } = componerPorId('lam-linea-de-cache');
    const [primera, ...resto] = compuesta.lamina.piezas;
    if (primera === undefined) throw new Error('La lámina no tiene piezas');
    const pieza = {
      ...primera,
      cabida: [
        { cuantos: 16384, de: 'líneas' },
        { cuantos: 64, de: 'bytes' },
      ],
      ocupa: { regla: 'bits de la dirección', desde: 0, hasta: '0x3f' },
    } as const;
    const html = renderToStaticMarkup(
      createElement(LaminaViva, {
        compuesta: { ...compuesta, lamina: { ...compuesta.lamina, piezas: [pieza, ...resto] } },
        modo: 'pagina',
        raiz: '/',
        ajenas: new Map(),
        obras: new Map(),
      }),
    );
    expect(html).toContain('data-cabida="16384 líneas|64 bytes"');
    expect(html).toContain('16\u202F384 líneas × 64 bytes');
    expect(html).toContain('data-regla="bits de la dirección" data-desde="0" data-hasta="0x3f"');
    expect(html).toContain('<dt>Bits de la dirección</dt><dd class="cifra__valor">0 a 0x3f</dd>');
  });

  it('dice dentro de qué está cada pieza y todo lo que le puede pasar', () => {
    const { compuesta } = componerPorId('lam-linea-de-cache');
    const { piezas } = compuesta.lamina;
    const { ancestros } = indexarAnatomia(compuesta.lamina);
    const honda = piezas.find(({ id }) => ancestros(id).length > 1);
    if (honda === undefined) throw new Error('Hace falta una pieza dentro de otra que está dentro de otra');
    const conCaso = {
      ...honda,
      casos: [
        { cuando: 'Está llena', pasa: 'Nadie entra.' },
        { cuando: 'Hay sitio', pasa: 'Entra otra.', recorrido: 'acierto' },
      ],
    };
    const html = renderToStaticMarkup(
      createElement(LaminaViva, {
        compuesta: {
          ...compuesta,
          lamina: { ...compuesta.lamina, piezas: piezas.map((una) => (una === honda ? conCaso : una)) },
        },
        modo: 'pagina',
        raiz: '/',
        ajenas: new Map(),
        obras: new Map(),
      }),
    );
    const ficha = html.slice(html.indexOf(`id="${honda.id}"`));
    const camino = [...ficha.slice(0, ficha.indexOf('</p>')).matchAll(/href="#([^"]+)"/gu)];
    expect(camino.map(([, id]) => id)).toEqual(
      ancestros(honda.id)
        .map(({ id }) => id)
        .toReversed(),
    );
    expect(ficha).toContain('<dt>Está llena</dt><dd>Nadie entra.');
    expect(ficha).toContain(
      '<dt><button type="button" data-mando="caso" data-recorrido="acierto">Hay sitio</button></dt><dd>Entra otra.',
    );
  });

  it.each(idsDeLaminas())('de «%s» no enseña ninguna marca sin interpretar', (id) => {
    const { compuesta } = componerPorId(id);
    const html = renderToStaticMarkup(
      createElement(LaminaViva, {
        compuesta,
        modo: 'pagina',
        raiz: '/',
        ajenas: new Map(),
        obras: new Map(),
      }),
    );
    // En el código pueden ser parte del programa: `[[nodiscard]]`.
    expect(html.replace(/<code\b.*?<\/code>/gsu, '')).not.toMatch(/`|\*\*|\[\[/u);
  });
});
