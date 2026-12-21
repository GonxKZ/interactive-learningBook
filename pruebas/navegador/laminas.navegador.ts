/**
 * Todas las láminas del libro, en cada situación en la que un lector puede ponerlas: cada pieza elegida,
 * cada vista abierta y cada paso de cada recorrido, en los seis anchos y los dos temas. No mira con qué
 * están dibujadas: le pregunta al dibujo qué se ve y comprueba que nada se pisa, se corta, se queda sin
 * leer ni se tapa, y que tocar un nombre lleva a su pieza.
 */
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { defectosALaVista } from '#dominio/anatomia/visto.ts';
import type { LoQueSeVe } from '#dominio/anatomia/visto.ts';
import { componerLamina } from '#ui/anatomia/componer-lamina.ts';
import { LaminaViva } from '#ui/anatomia/LaminaViva.tsx';
import { abrirConModulos } from './modulos.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const CARPETA = join(RAIZ, 'contenido/laminas');
const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;

async function porDefecto(ruta: string): Promise<unknown> {
  const modulo: unknown = await import(ruta);
  return typeof modulo === 'object' && modulo !== null && 'default' in modulo ? modulo.default : null;
}
const esLamina = (dato: unknown): dato is Lamina =>
  typeof dato === 'object' && dato !== null && 'piezas' in dato && 'recorridos' in dato;
const esDibujo = (dato: unknown): dato is () => ReactNode => typeof dato === 'function';

const conDibujo = readdirSync(CARPETA, { withFileTypes: true })
  .filter((entrada) => entrada.isDirectory())
  .map(({ name }) => name)
  .filter((id) => readdirSync(join(CARPETA, id)).includes('dibujo.tsx'));

interface Situacion {
  readonly nombre: string;
  readonly visto: LoQueSeVe;
  /** Nombres que se leen en la vista y no llevan a su pieza al tocarlos. */
  readonly intocables: readonly string[];
}

/** Recorre la lámina entera como lo haría un lector y anota lo que se ve en cada situación. */
function recorrerLaLamina(): Promise<readonly Situacion[]> {
  const viva = document.querySelector('anatomia-viva');
  const figura = document.querySelector<HTMLElement>('.lamina');
  if (viva === null || figura === null) return Promise.resolve([]);
  /** Un fotograma, y lo que quede pendiente detrás de él. */
  const asentarse = (): Promise<void> =>
    new Promise((listo) => {
      requestAnimationFrame(() => setTimeout(listo));
    });
  const pulsar = (selector: string): boolean => {
    const boton = figura.querySelector<HTMLButtonElement>(selector);
    if (boton === null || boton.hidden || boton.disabled) return false;
    boton.click();
    return true;
  };
  const intocablesDe = (visto: LoQueSeVe): readonly string[] => {
    const tocables = new Set(
      [...figura.querySelectorAll<HTMLElement>('.lamina__dibujo [tabindex]')].map(
        (boton) => boton.dataset['toca'] ?? boton.dataset['pieza'],
      ),
    );
    return visto.rotulos.flatMap(({ pieza, caja, texto }) => {
      const punto = { x: caja.x + caja.ancho / 2, y: caja.y + caja.alto / 2 };
      const asoma = punto.x > 0 && punto.x < innerWidth && punto.y > 0 && punto.y < innerHeight;
      const sitio = figura.querySelector('.lamina__dibujo')?.getBoundingClientRect();
      const cortado = sitio === undefined || punto.x < sitio.left || punto.x > sitio.right;
      if (pieza === null || !tocables.has(pieza) || !asoma || cortado) return [];
      return viva.tocaria(punto) === pieza ? [] : [texto];
    });
  };
  const situaciones: Situacion[] = [];
  const anotar = async (nombre: string, conToques = false): Promise<void> => {
    await asentarse();
    const { visto } = viva;
    if (visto !== null) situaciones.push({ nombre, visto, intocables: conToques ? intocablesDe(visto) : [] });
  };
  const ids = [...figura.querySelectorAll<HTMLElement>('.ficha')].map(
    (ficha) => ficha.dataset['pieza'] ?? '',
  );
  const recorridos = [...figura.querySelectorAll<HTMLElement>('[data-mando="recorrer"]')].map(
    (boton) => boton.dataset['recorrido'] ?? '',
  );

  return (async () => {
    await anotar('al llegar', true);
    for (const id of ids) {
      figura.querySelector<HTMLElement>(`.ficha[data-pieza="${id}"] .ficha__titulo`)?.click();
      await anotar(`con «${id}» elegida`);
      if (pulsar(`.ficha[data-pieza="${id}"] [data-mando="abrir"]`)) await anotar(`dentro de «${id}»`);
      if (pulsar('[data-mando="cerrar"]')) await anotar(`en la vista de «${id}» sin ficha`, true);
    }
    for (const id of recorridos) {
      pulsar(`[data-mando="recorrer"][data-recorrido="${id}"]`);
      let paso = 1;
      do {
        await anotar(`en el paso ${String(paso)} de «${id}»`);
        paso += 1;
      } while (pulsar('[data-mando="siguiente"]'));
      pulsar('[data-mando="terminar"]');
      pulsar('[data-mando="cerrar"]');
    }
    while (pulsar('[data-mando="salir"]')) await asentarse();
    pulsar('[data-mando="cerrar"]');
    return situaciones;
  })();
}

async function abrirLamina(pagina: Page, id: string, enLienzo: boolean): Promise<Lamina> {
  const [lamina, Dibujo] = await Promise.all(
    ['lamina.ts', 'dibujo.tsx'].map((archivo) => porDefecto(join(CARPETA, id, archivo))),
  );
  if (!esLamina(lamina) || !esDibujo(Dibujo)) throw new Error(`A ${id} le falta su lámina o su dibujo`);
  const { compuesta } = componerLamina(lamina, createElement(Dibujo), [lamina]);
  const html = renderToStaticMarkup(
    createElement(LaminaViva, { compuesta, modo: 'pagina', raiz: '/', ajenas: new Map() }),
  );
  const estilos = await Promise.all(
    ['ui/estilo/letra.css', 'ui/estilo/tokens.css', 'ui/dibujo/dibujo.css', 'ui/anatomia/lamina.css'].map(
      (ruta) => readFile(join(RAIZ, 'src', ruta), 'utf8'),
    ),
  );
  const relevo = enLienzo
    ? `import { crearLienzo } from '/src/ui/anatomia/_pruebas/lienzo.ts';
       await document.querySelector('anatomia-viva').usar(crearLienzo);`
    : '';
  await abrirConModulos(
    pagina,
    `<style>${estilos.join('\n')}\n${compuesta.estampa?.estilos ?? ''}
      body { margin: 0; padding: 1rem; background: var(--papel); color: var(--tinta); }</style>
    <main><anatomia-viva data-lamina="${id}" data-modo="pagina">${html}</anatomia-viva></main>
    <script type="module">
      import '#ui/anatomia/anatomia-viva.ts';
      import '#ui/anatomia/camara-del-svg.ts';
      ${relevo}
      document.body.dataset.lista = '';
    </script>`,
  );
  await pagina.waitForSelector('body[data-lista]');
  return lamina;
}

const casos = [
  ...conDibujo.map((id) => ({ id, enLienzo: false })),
  { id: 'lam-linea-de-cache', enLienzo: true },
];

for (const { id, enLienzo } of casos) {
  for (const tema of ['light', 'dark'] as const) {
    test(`${id}${enLienzo ? ' en un lienzo' : ''} no tiene defectos (${tema})`, async ({ browser }) => {
      test.setTimeout(90_000);
      const contexto = await browser.newContext({ colorScheme: tema, reducedMotion: 'reduce' });
      const pagina = await contexto.newPage();
      const indice = indexarAnatomia(await abrirLamina(pagina, id, enLienzo));
      const defectos: string[] = [];
      for (const ancho of ANCHOS) {
        await pagina.setViewportSize({ width: ancho, height: 900 });
        const situaciones = await pagina.evaluate(recorrerLaLamina);
        expect(situaciones.length).toBeGreaterThan(indice.partes(null).length);
        for (const { nombre, visto, intocables } of situaciones) {
          const suyos = [
            ...defectosALaVista(visto, indice),
            ...intocables.map((texto) => `Tocar «${texto}» no lleva a su pieza`),
          ];
          defectos.push(...suyos.map((defecto) => `A ${String(ancho)} px, ${nombre}: ${defecto}`));
        }
        const desborda = await pagina.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
        );
        if (desborda) defectos.push(`A ${String(ancho)} px la página se desliza de lado`);
      }
      expect(defectos).toEqual([]);
      await contexto.close();
    });
  }
}

test('un rótulo que se ha movido encima de otro se descubre', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  const indice = indexarAnatomia(await abrirLamina(page, 'lam-linea-de-cache', false));
  const vistoAhora = (): Promise<LoQueSeVe | null> =>
    page.evaluate(() => document.querySelector('anatomia-viva')?.visto ?? null);
  const antes = await vistoAhora();
  expect(antes?.rotulos.length).toBeGreaterThan(8);
  if (antes !== null) expect(defectosALaVista(antes, indice)).toEqual([]);
  await page.addStyleTag({
    content: '.dibujo .rotulo--nombre[data-para="indice"] { transform: translate(180px, 6px); }',
  });
  const despues = await vistoAhora();
  if (despues !== null) {
    const defectos = defectosALaVista(despues, indice);
    expect(defectos).toContain('«Índice» está escrito encima de la pieza «desplazamiento»');
    expect(defectos).toContain('«Índice» y «Desplazamiento» se pisan');
  }
});
