/**
 * El índice alfabético en el sitio construido y en Chrome: se abre desde cualquier página sin traer nada
 * antes, contesta, lleva a su sitio, se maneja con el teclado y se lee sin JavaScript.
 */
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const SITIO = new URL('.cache/construccion/buscador/dist/', RAIZ);
const CAPITULO = '/libro/procesos/';
const CON_LAMINA = '/libro/cache/';
const VENTANAS = [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
] as const;

// Construir el sitio tarda: una vez, y las pruebas en fila.
test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(240_000);
  const { bien, registro } = await construir('buscador', {
    'v2/procesos.mdx': await readFile(new URL('pruebas/pagina/v2/procesos.mdx', RAIZ), 'utf8'),
    'v1/cache.mdx': await readFile(new URL('contenido/v1/cache.mdx', RAIZ), 'utf8'),
  });
  expect(bien, registro).toBe(true);
  servidor = await servirCarpeta(fileURLToPath(SITIO));
});
test.afterAll(() => servidor.cerrar());

const paleta = (pagina: Page) => pagina.getByRole('dialog', { name: 'Índice alfabético' });
const palabra = (pagina: Page) => pagina.getByRole('combobox', { name: /palabra/u });
const elegido = (pagina: Page) => pagina.locator('[role="option"][aria-selected="true"]');

async function abrirPaleta(pagina: Page, ruta = CAPITULO): Promise<void> {
  await pagina.goto(servidor.origen + ruta);
  await pagina.keyboard.press('Control+k');
  await expect(palabra(pagina)).toBeFocused();
}

/** Las partes del índice que ha pedido la página, en orden. */
function partesPedidas(pagina: Page): readonly string[] {
  const pedidas: string[] = [];
  pagina.on('request', (peticion) => {
    const parte = /nombres-(\d)\.bin$/u.exec(peticion.url())?.[1];
    if (parte !== undefined) pedidas.push(parte);
  });
  return pedidas;
}

test('no trae nada del índice hasta que se abre, y las obras, solo al buscar en la biblioteca', async ({
  page,
}) => {
  const pedidas = partesPedidas(page);
  await page.goto(servidor.origen + CAPITULO);
  await page.waitForLoadState('networkidle');
  expect(pedidas).toEqual([]);

  await page.keyboard.press('Control+k');
  await page.keyboard.type('tomasulo');
  await expect(elegido(page)).toBeVisible();
  await expect.poll(() => pedidas).toEqual(['1', '2']);

  await page.getByRole('option', { name: 'Buscar solo en la biblioteca' }).click();
  await expect(elegido(page)).toHaveAttribute('href', /^\/biblioteca\//u);
  expect(pedidas).toEqual(['1', '2', '3']);
});

test('lo que llevan todas las páginas no llega a 8 KB, y el índice no viene con ellas', async () => {
  const archivos = await readdir(new URL('_astro/', SITIO));
  const comunes = archivos.filter((archivo) => /^page\..+\.js$/u.test(archivo));
  expect(comunes).toHaveLength(1);
  // El guion que abre el índice, el que guarda lo que hace el lector y lo que importan los dos al cargar.
  const guiones = new Set(comunes);
  let peso = 0;
  for (const archivo of guiones) {
    const guion = await readFile(new URL(`_astro/${archivo}`, SITIO));
    peso += gzipSync(guion).length;
    for (const [, otro = ''] of guion.toString().matchAll(/\b(?:from|import)\s*["'`]\.\/([^"'`]+)["'`]/gu))
      guiones.add(otro);
  }
  expect([...guiones].filter((archivo) => archivo.startsWith('buscador.'))).toEqual([]);
  expect(peso).toBeLessThan(8 * 1024);
});

test('se escribe una palabra, se elige con las flechas y se llega a su página', async ({ page }) => {
  await abrirPaleta(page);
  await page.keyboard.type('tlb');
  await expect(elegido(page)).toHaveAttribute('href', '/glosario/tlb/');
  await page.keyboard.press('ArrowDown');
  await expect(elegido(page)).not.toHaveAttribute('href', '/glosario/tlb/');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/glosario\/tlb\/$/u);

  // La próxima vez, lo primero es lo último que se abrió.
  await page.waitForLoadState();
  await page.keyboard.press('Control+k');
  await expect(elegido(page)).toHaveAttribute('href', '/glosario/tlb/');
});

test('una lámina de esta misma página se alcanza sin salir de ella, y sus mandos no se ofrecen', async ({
  page,
}) => {
  await page.goto(`${servidor.origen}${CON_LAMINA}`);
  const lamina = page.locator('[data-lamina="lam-cache-asociativa-por-conjuntos"]').first();
  await expect(lamina).not.toBeInViewport();
  await page.keyboard.press('Control+k');
  await expect(palabra(page)).toBeFocused();
  await expect(page.getByRole('option').first()).toBeVisible();
  await expect(page.getByRole('option', { name: 'Cerrar la ficha' })).toHaveCount(0);

  await page.keyboard.type('una caché de 64 conjuntos y 8 vías');
  await expect(elegido(page)).toHaveAttribute('href', /lam-cache-asociativa-por-conjuntos/u);
  await page.keyboard.press('Enter');
  await expect(paleta(page)).toBeHidden();
  await expect(lamina).toBeInViewport();
  // El libro apunta en la dirección la hoja a la que se ha ido, y el capítulo sigue siendo el mismo.
  expect(new URL(page.url()).pathname).toBe(CON_LAMINA);
});

test('el capítulo siguiente sale en el índice aunque solo lo sepa el libro abierto', async ({ page }) => {
  await page.goto(servidor.origen + CAPITULO);
  await page.evaluate(() => {
    const libro = document.querySelector('[data-libro]') ?? document.querySelector('main');
    libro?.setAttribute('data-libro', '');
    libro?.setAttribute('data-siguiente', '/glosario/tlb/');
  });
  await page.keyboard.press('Control+k');
  await page.getByRole('option', { name: 'Ir al capítulo siguiente' }).click();
  await expect(page).toHaveURL(/\/glosario\/tlb\/$/u);
});

test('en un teléfono se abre desde el índice general, y sin JavaScript lleva a su página', async ({
  browser,
}) => {
  for (const javaScriptEnabled of [true, false]) {
    const contexto = await browser.newContext({
      javaScriptEnabled,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const telefono = await contexto.newPage();
    await telefono.goto(`${servidor.origen}/volumenes/`);
    const enlace = telefono.getByRole('link', { name: 'índice alfabético' });
    await expect(enlace).toBeInViewport();
    // El punto va pegado: el formateador parte la línea y podría dejar un espacio dentro del enlace.
    expect(await enlace.evaluate((uno) => uno.parentElement?.textContent)).toMatch(
      /índice alfabético\.\s*$/u,
    );
    await enlace.tap();
    if (javaScriptEnabled) await expect(palabra(telefono)).toBeFocused();
    else await expect(telefono).toHaveURL(/\/buscar\/$/u);
    await contexto.close();
  }
});

test('lo que se teclea antes de que llegue la paleta no se pierde', async ({ page }) => {
  await page.goto(servidor.origen + CAPITULO);
  await page.route('**/*.js', async (peticion) => {
    await new Promise((seguir) => setTimeout(seguir, 300));
    await peticion.continue();
  });
  await page.keyboard.press('Control+k');
  await page.keyboard.type('memoria');
  await expect(palabra(page)).toHaveValue('memoria');
  await expect(elegido(page)).toBeVisible();
});

test('no quita teclas a quien escribe y ninguna tecla suelta lo abre', async ({ page }) => {
  await page.goto(servidor.origen + CAPITULO);
  await page.keyboard.press('/');
  await page.evaluate(() => {
    const campo = document.createElement('input');
    document.querySelector('main')?.prepend(campo);
    campo.focus();
  });
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(300);
  await expect(page.locator('dialog.buscador')).toHaveCount(0);
});

test('se cierra con Escape, con la combinación y con la cinta, y el foco vuelve a su sitio', async ({
  page,
}) => {
  await abrirPaleta(page);
  await page.keyboard.press('Escape');
  await expect(paleta(page)).toBeHidden();
  const enlace = page.locator('main a').first();
  await enlace.focus();
  await page.keyboard.press('Control+k');
  await expect(paleta(page)).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(paleta(page)).toBeHidden();
  await expect(enlace).toBeFocused();
  await page.keyboard.press('Control+k');
  await page.getByRole('button', { name: /Volver a la página/u }).click();
  await expect(paleta(page)).toBeHidden();
});

test('sin conexión se sigue buscando con lo que ya ha llegado', async ({ page, context }) => {
  await abrirPaleta(page);
  await page.keyboard.type('tlb');
  await expect(elegido(page)).toBeVisible();
  await context.setOffline(true);
  await palabra(page).fill('puntero de pila');
  await expect(elegido(page)).toContainText(/puntero de pila/iu);
  await context.setOffline(false);
});

test('las hojas corren al abrirlo y no queda ninguna; con menos movimiento no hay hojas', async ({
  page,
}) => {
  await abrirPaleta(page);
  // Se escribe desde el primer momento, con las hojas en el aire.
  await page.keyboard.type('tlb');
  await expect(palabra(page)).toHaveValue('tlb');
  await expect(page.locator('.pliego__hoja')).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(servidor.origen + CAPITULO);
  await page.evaluate(() => {
    new MutationObserver((cambios) => {
      if (
        cambios.some(({ addedNodes }) =>
          [...addedNodes].some((nodo) => nodo instanceof HTMLElement && nodo.className === 'pliego__hoja'),
        )
      )
        document.documentElement.dataset['conHojas'] = '';
    }).observe(document, { childList: true, subtree: true });
  });
  await page.keyboard.press('Control+k');
  await expect(palabra(page)).toBeFocused();
  await expect(page.locator('html')).not.toHaveAttribute('data-con-hojas');
});

test('lo que no cabe sigue en la página siguiente, y nada baja ni se sale', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const letra of ['100%', '200%']) {
    await page.goto(`${servidor.origen}/buscar/?q=memoria`);
    await page.addStyleTag({ content: `html { font-size: ${letra} }` });
    for (const [width, height] of VENTANAS) {
      await page.setViewportSize({ width, height });
      await expect(elegido(page)).toBeVisible();
      const como = `a ${width} × ${height} con la letra al ${letra}`;
      const fuera = await page.evaluate(() => {
        const columnas = document.querySelector('[role="listbox"]');
        const { scrollWidth, clientWidth } = document.documentElement;
        const baja = columnas === null || columnas.scrollHeight > columnas.clientHeight + 1;
        return { ancho: scrollWidth > clientWidth, baja };
      });
      expect(fuera, como).toEqual({ ancho: false, baja: false });
    }
  }
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto(`${servidor.origen}/buscar/?q=memoria`);
  await expect(elegido(page)).toBeInViewport();
  await page.getByRole('button', { name: 'Página siguiente del índice' }).click();
  await expect(elegido(page)).not.toBeInViewport();
  await page.getByRole('button', { name: 'Página anterior del índice' }).click();
  await expect(elegido(page)).toBeInViewport();
});

test('sin JavaScript, `/buscar/` es el índice entero y cada letra lleva a su sitio', async ({ browser }) => {
  const contexto = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  });
  const pagina = await contexto.newPage();
  await pagina.goto(`${servidor.origen}/buscar/`);
  await expect(pagina.getByRole('heading', { level: 1 })).toHaveText('Índice alfabético');
  await expect(palabra(pagina)).toBeHidden();
  await pagina.locator('[data-letra="T"]').click();
  const entrada = pagina.locator('.indice-general a[href="/glosario/tlb/"]').first();
  await expect(pagina.getByRole('heading', { level: 2, name: 'T', exact: true })).toBeInViewport();
  await entrada.click();
  await expect(pagina).toHaveURL(/\/glosario\/tlb\/$/u);
  await contexto.close();
});

test('la dirección guarda lo que se busca', async ({ page }) => {
  await page.goto(`${servidor.origen}/buscar/`);
  await expect(page.locator('.indice-general')).toBeVisible();
  await page.keyboard.type('falso compartido');
  await expect(page).toHaveURL(/\?q=falso\+compartido$/u);
  await expect(page.locator('.indice-general')).toBeHidden();
  await page.reload();
  await expect(palabra(page)).toHaveValue('falso compartido');
  await expect(elegido(page)).toBeVisible();
});

for (const tema of ['light', 'dark'] as const) {
  test(`cumple las reglas de accesibilidad que se pueden comprobar solas (${tema})`, async ({ page }) => {
    // El índice entero tiene más de mil renglones, y axe los mira todos.
    test.slow();
    await page.emulateMedia({ colorScheme: tema, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${servidor.origen}/buscar/`);
    await expect(page.locator('.indice-general')).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await abrirPaleta(page);
    await page.keyboard.type('memoria');
    await expect(elegido(page)).toBeVisible();
    expect((await new AxeBuilder({ page }).include('dialog').analyze()).violations).toEqual([]);
  });
}
