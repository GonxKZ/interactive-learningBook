/**
 * La página de un capítulo, construida de verdad y abierta en Chrome: se lee y se navega sin JavaScript,
 * recuerda el tema, sigue la lectura en el índice, reparte bien el margen y no se desborda nunca.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const CAPITULO = '/libro/procesos/';
const CON_NOMBRES = 'Un procesador x86-64 lee UTF-8, igual que uno RISC-V o un Cortex-M4. '.repeat(8).trim();
const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;

// Construir el sitio tarda unos segundos: una vez, y las pruebas en fila.
test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  const { bien, avisos } = await construir('lectura', {
    'v2/procesos.mdx': await readFile(new URL('pruebas/pagina/v2/procesos.mdx', RAIZ), 'utf8'),
    'v2/hilos.mdx': `Un proceso puede tener varios hilos.\n\n${CON_NOMBRES}\n\n| Con guion |\n|---|\n| ${CON_NOMBRES} |`,
  });
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(new URL('.cache/construccion/lectura/dist/', RAIZ)));
});
test.afterAll(() => servidor.cerrar());

async function abrir(pagina: Page, ancho: number, ruta = CAPITULO): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(servidor.origen + ruta);
}

const seDesborda = (pagina: Page) =>
  pagina.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test('sin JavaScript se lee, se navega y no queda ningún botón que no haga nada', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await abrir(pagina, 1440);
  await expect(pagina.getByRole('heading', { level: 1 })).toHaveText('Un programa en marcha');
  await expect(pagina.getByRole('navigation', { name: 'En este capítulo' })).toContainText(
    'Estados de un proceso',
  );
  await expect(pagina.locator('[data-mando]')).toBeHidden();

  const vecinos = pagina.getByRole('navigation', { name: 'Capítulos vecinos' });
  await expect(vecinos).toContainText('Aún sin escribir');
  await vecinos.getByRole('link').click();
  await expect(pagina).toHaveURL(/\/libro\/hilos\/$/u);
  await pagina.getByRole('link', { name: /Volumen II/u }).click();
  await expect(pagina).toHaveURL(/\/volumenes\/2\/$/u);
  await expect(pagina.getByRole('link', { name: 'Un programa en marcha' })).toBeVisible();
  await contexto.close();
});

test('un nombre con guion no queda partido entre dos líneas, y se busca y se copia con su guion', async ({
  page,
}) => {
  const partidos = () =>
    page
      .locator('.sin-partir')
      .evaluateAll((nombres) => nombres.filter((nombre) => nombre.getClientRects().length > 1).length);
  let seHabrianPartido = 0;
  for (const ancho of ANCHOS) {
    await abrir(page, ancho, '/libro/hilos/');
    await expect(page.locator('.sin-partir')).toHaveCount(64);
    expect(await partidos(), `a ${ancho} px`).toBe(0);
    expect(await seDesborda(page), `a ${ancho} px`).toBe(false);
    await page.addStyleTag({ content: '.sin-partir { white-space: normal !important }' });
    seHabrianPartido += await partidos();
  }
  // Si no se partiera ninguno sin la regla, lo de arriba no probaría nada.
  expect(seHabrianPartido).toBeGreaterThan(0);

  // Lo que hace Ctrl+F, y lo que se llevaría quien copiase lo encontrado.
  expect(await page.evaluate<unknown>("window.find('procesador x86-64 lee')")).toBe(true);
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('procesador x86-64 lee');
});

test('el tema elegido se recuerda y se pone antes de pintar', async ({ page }) => {
  await abrir(page, 1024);
  const fondo = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  const claro = await fondo();
  await page.getByRole('button', { name: /tema/u }).click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'oscuro');
  expect(await fondo()).not.toBe(claro);

  // El tema ya está puesto cuando el navegador llega al cuerpo de la página siguiente.
  await page.addInitScript(() => {
    new MutationObserver((_, vigia) => {
      if (document.querySelector('body') === null) return;
      document.documentElement.dataset['alLlegar'] = document.documentElement.dataset['tema'] ?? 'ninguno';
      vigia.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-al-llegar', 'oscuro');
  await page.keyboard.press('t');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'claro');
});

test('el índice marca el apartado que se tiene delante, también el último', async ({ page }) => {
  await abrir(page, 1440);
  const marcado = page.locator('.indice [aria-current="location"]');
  await expect(marcado).toHaveCount(0);
  await page.getByRole('link', { name: 'Estados de un proceso' }).click();
  await expect(marcado).toHaveText('Estados de un proceso');
  // Con el ratón encima del índice, la rueda sigue moviendo la página.
  await page.locator('.indice').hover();
  await page.mouse.wheel(0, 20_000);
  await expect(marcado).toHaveText('Cuando un proceso cruza al núcleo');
});

test('con el teclado, lo primero es saltar al texto', async ({ page }) => {
  await abrir(page, 390);
  await page.keyboard.press('Tab');
  const salto = page.getByRole('link', { name: 'Ir al texto' });
  await expect(salto).toBeFocused();
  await expect(salto).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('las notas van al margen si cabe, sin tocar el texto, y entre los párrafos si no', async ({ page }) => {
  const nota = page.locator('.ed-nota');
  const parrafo = page.locator('.prosa > .ed-nota + p');
  for (const [ancho, alMargen] of [
    [1440, true],
    [1920, true],
    [1024, false],
    [390, false],
  ] as const) {
    await abrir(page, ancho);
    const [suya, texto] = [await nota.boundingBox(), await parrafo.boundingBox()];
    if (suya === null || texto === null) throw new Error('La nota o su párrafo no se ven');
    if (alMargen) {
      expect(suya.x - (texto.x + texto.width), `a ${ancho} px`).toBeGreaterThanOrEqual(24);
      expect(Math.abs(suya.y - texto.y), `a ${ancho} px`).toBeLessThan(40);
    } else {
      expect(suya.y + suya.height, `a ${ancho} px`).toBeLessThanOrEqual(texto.y);
    }
  }
});

test('nada se sale de la pantalla, tampoco con la letra al 200 %', async ({ page }) => {
  for (const ancho of ANCHOS) {
    for (const ruta of [CAPITULO, '/volumenes/', '/volumenes/2/', '/glosario/ambito/']) {
      await abrir(page, ancho, ruta);
      expect(await seDesborda(page), `${ruta} a ${ancho} px`).toBe(false);
      await page.addStyleTag({ content: 'html { font-size: 200% }' });
      expect(await seDesborda(page), `${ruta} a ${ancho} px y 200 %`).toBe(false);
    }
  }
});

for (const tema of ['light', 'dark'] as const) {
  test(`cumple las reglas de accesibilidad que se pueden comprobar solas (${tema})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    for (const ruta of [CAPITULO, '/volumenes/2/', '/glosario/ambito/']) {
      await abrir(page, 1440, ruta);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${ruta} ${id}: ${nodes[0]?.html}`)).toEqual([]);
    }
  });
}
