/**
 * Tres capítulos del libro, página a página: lo que está cerrado va entero en una, abrirlo no mueve la hoja
 * que se lee, un título no se queda sin lo que titula y la dirección de cada página vuelve a ella.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const CAPITULOS = ['v1/dram', 'v2/ambito-y-vida', 'v2/memoria-virtual'] as const;
const VENTANAS = [
  { width: 1366, height: 768 },
  { width: 1024, height: 768 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
] as const;

test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  const textos = await Promise.all(
    CAPITULOS.map(
      async (ruta) =>
        [`${ruta}.mdx`, await readFile(new URL(`contenido/${ruta}.mdx`, RAIZ), 'utf8')] as const,
    ),
  );
  const { bien, avisos } = await construir('paginas', Object.fromEntries(textos));
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/paginas/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

interface Medida {
  /** Lo cerrado que ocupa más de una página. */
  readonly partidas: readonly string[];
  /** Los títulos que se quedan en una página con su tabla en la siguiente. */
  readonly solos: readonly string[];
  /** Los rótulos que cambian de sitio al abrir lo que nombran. */
  readonly movidas: readonly string[];
}

const medir = (page: Page): Promise<Medida> =>
  page.evaluate(async () => {
    const paginas = document.querySelector<HTMLElement>('.hojas > .paginas');
    const libro = document.querySelector('[data-libro]');
    if (paginas === null || libro === null) throw new Error('No hay libro');
    const ancho = paginas.clientWidth / Number(getComputedStyle(libro).getPropertyValue('--hojas'));
    const hojasDe = (cosa: Element): readonly number[] => {
      const origen = paginas.getBoundingClientRect().left - paginas.scrollLeft;
      const cajas = [...cosa.getClientRects()].filter(({ height }) => height > 1);
      return [...new Set(cajas.map(({ left, width }) => Math.floor((left + width / 2 - origen) / ancho)))];
    };
    const nombre = (cosa: Element): string =>
      `${cosa.textContent?.trim().replace(/\s+/gu, ' ').slice(0, 40) ?? ''} (${hojasDe(cosa).join(', ')})`;
    const quieta = (): Promise<unknown> =>
      new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo)));

    const cerradas = [...paginas.querySelectorAll('details:not([open])')].filter(
      (cosa) => hojasDe(cosa).length > 0,
    );
    const partidas = cerradas.filter((cosa) => hojasDe(cosa).length > 1).map(nombre);
    const solos = [...paginas.querySelectorAll('.ed-comparativa-marco')].flatMap((marco) => {
      const titulo = marco.parentElement?.querySelector('.ed-comparativa-titulo') ?? marco;
      return hojasDe(titulo)[0] === hojasDe(marco)[0] ? [] : [nombre(titulo)];
    });
    const movidas: string[] = [];
    for (const cosa of cerradas) {
      const rotulo = cosa.querySelector('summary');
      if (rotulo === null) continue;
      const sitio = (): string =>
        `${String(hojasDe(rotulo)[0])}:${String(Math.round(rotulo.getBoundingClientRect().top))}`;
      const antes = sitio();
      cosa.toggleAttribute('open', true);
      await quieta();
      if (sitio() !== antes) movidas.push(`${nombre(cosa)}: de ${antes} a ${sitio()}`);
      cosa.toggleAttribute('open', false);
      await quieta();
    }
    return { partidas, solos, movidas };
  });

for (const ruta of CAPITULOS) {
  const direccion = `/libro/${ruta.slice(3)}/`;

  test(`${ruta}: nada cerrado cae en dos páginas, y abrirlo no mueve la hoja`, async ({ page }) => {
    test.setTimeout(240_000);
    for (const ventana of VENTANAS) {
      await page.setViewportSize(ventana);
      await page.goto(servidor.origen + direccion);
      await page.evaluate(() => document.fonts.ready);
      expect(await medir(page), `a ${ventana.width} × ${ventana.height}`).toEqual({
        partidas: [],
        solos: [],
        movidas: [],
      });
    }
  });

  test(`${ruta}: la dirección de cada página vuelve a ella`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(servidor.origen + direccion);
    await page.waitForFunction(() =>
      /de \d{2,}$/u.test(document.querySelector('[data-aviso]')?.textContent ?? ''),
    );
    const { ida, vuelta } = await page.evaluate(() => {
      const leer = () => document.querySelector('[data-aviso]')?.textContent ?? '';
      const total = Number(/\d+$/u.exec(leer())?.[0]);
      const ida: (readonly [direccion: string, pagina: string])[] = [];
      for (let i = 2; i < total; i += 1) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        ida.push([location.hash, leer()]);
      }
      const vuelta = ida.map(([suya]) => {
        history.replaceState(null, '', location.pathname + suya);
        dispatchEvent(new PopStateEvent('popstate'));
        return [suya, leer()] as const;
      });
      return { ida, vuelta };
    });
    expect(ida.length).toBeGreaterThan(40);
    expect(vuelta).toEqual(ida);
  });
}
