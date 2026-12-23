/** `<Lamina>` dibujado de verdad, en los casos que se encuentra un capítulo mientras el libro se escribe. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../pruebas/editorial/banco.ts';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import { OBRAS } from '../../../pruebas/editorial/obras.ts';
import { capitulo, volumen } from '#dominio/curriculo/_pruebas/plan.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const url = 'https://libro.prueba/libro/uno/';
const plan = [volumen(1, capitulo('uno', { laminas: ['lam-por-hacer'] }))];
/** La guía de la que salen las cifras de la lámina que se dibuja. */
const guias = OBRAS.slice(0, 1).map((una) => ({
  ...una,
  id: 'amd-2023-sog-zen4-57647',
  titulo: 'Software Optimization Guide for the AMD Zen4 Microarchitecture',
}));
const libro = {
  ...libroDePrueba,
  contenido: { ...libroDePrueba.contenido, plan },
  biblioteca: {
    ...libroDePrueba.biblioteca,
    recursos: new Map([...OBRAS, ...guias].map((una) => [una.id, una])),
  },
};

/** La lámina dentro de un capítulo que ha abierto `<Editorial>`. */
async function enCapitulo(props: Record<string, unknown>) {
  const locals = {};
  const alcance = await banco.abrirAlcance(locals, '/libro/uno/', {
    libro,
    fuente: {
      archivo: 'contenido/v1/uno.mdx',
      texto: `Una frase.\n\n<Lamina id="${String(props['id'])}" pieza="${String(props['pieza'])}" />`,
    },
  });
  const html = await banco.dibujar('/src/ui/anatomia/Lamina.astro', { locals, props, url });
  return { html, informe: alcance.informe() };
}

describe('<Lamina>', () => {
  // Es la primera en pedirlas, y carga las de todo el libro.
  it('en su propia página, se dibuja con la pieza elegida', { timeout: 60_000 }, async () => {
    const { html, informe } = await enCapitulo({ id: 'lam-linea-de-cache', pieza: 'indice', modo: 'pagina' });
    expect(informe).toBeNull();
    expect(html).toContain('<svg');
    expect(html).toContain('data-pieza-inicial="indice"');
  });

  it('montada y dentro de un capítulo, es la que se levanta', async () => {
    const { html, informe } = await enCapitulo({ id: 'lam-linea-de-cache', pieza: 'indice' });
    expect(informe).toBeNull();
    expect(html).toContain('<section class="levantable" id="lam-linea-de-cache"');
    expect(html).toContain('data-senala="indice"');
    expect(html).not.toContain('<anatomia-viva');
  });

  it('prevista en el plan y sin hacer, deja su sitio y no carga nada más', async () => {
    const { html, informe } = await enCapitulo({ id: 'lam-por-hacer', pieza: 'la-que-sea' });
    expect(informe).toBeNull();
    expect(html).toMatch(/<figure[^>]* data-en-obras[^>]* data-lamina="lam-por-hacer"/u);
    expect(html).toContain('Aquí irá una lámina que todavía se está dibujando.');
    expect(html).not.toMatch(/<script|anatomia-viva|lamina__/u);
  });

  it('si no está ni en el plan, dice el archivo y la línea', async () => {
    const { informe } = await enCapitulo({ id: 'lam-por-acer' });
    expect(informe).toContain('contenido/v1/uno.mdx:3: <Lamina id="lam-por-acer">');
    expect(informe).toContain('El más parecido es «lam-por-hacer».');
  });

  it('en una página sin <Editorial> también se detiene', async () => {
    const dibujada = banco.dibujar('/src/ui/anatomia/Lamina.astro', { url, props: { id: 'lam-por-acer' } });
    await expect(dibujada).rejects.toThrow('/libro/uno/: <Lamina id="lam-por-acer">');
  });

  it('una pieza que no tiene es un error, con su línea', async () => {
    const { informe } = await enCapitulo({ id: 'lam-linea-de-cache', pieza: 'indize' });
    expect(informe).toContain('contenido/v1/uno.mdx:3: <Lamina pieza="indize">');
  });
});
