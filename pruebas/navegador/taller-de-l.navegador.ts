/**
 * El taller de L en Chrome: se escribe y todo cambia a la vez, las partículas se mueven, un error se arregla
 * donde está, y se lee igual sin JavaScript, en papel y en un teléfono.
 */
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { createViteServer } from 'vitest/node';
import { abrirBanco } from '../editorial/banco.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const HOJAS = ['src/ui/estilo/tokens.css', 'src/ui/lenguaje-l/taller/taller.css'];
const PAGINA = `body { margin: 0; background: var(--papel); color: var(--tinta); }
  main { box-sizing: border-box; max-inline-size: 75rem; margin: auto; padding: 1rem 5px; }`;

let servidor: Awaited<ReturnType<typeof createViteServer>> | null = null;
let cache = '';
let direccion = '';
let html = '';

const taller = (pagina: Page): Locator => pagina.locator('estratos-taller').first();

test.describe.configure({ mode: 'serial' });
test.beforeAll(async ({ browser }) => {
  test.setTimeout(180_000);
  const banco = await abrirBanco();
  const dibujo = await banco.dibujar('/src/ui/lenguaje-l/taller/Taller.muestra.astro');
  await banco.cerrar();
  const estilos = await Promise.all(HOJAS.map((hoja) => readFile(join(RAIZ, hoja), 'utf8')));
  html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Taller</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${estilos.join('\n')}${PAGINA}</style><main><h1>Muestra</h1>${dibujo.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, '')}</main>
<script type="module" src="/src/ui/lenguaje-l/taller/cliente.ts"></script></html>`;
  cache = await mkdtemp(join(tmpdir(), 'estratos-taller-'));
  servidor = await createViteServer({
    root: RAIZ,
    configFile: false,
    cacheDir: cache,
    logLevel: 'error',
    appType: 'custom',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    optimizeDeps: { include: ['react', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'] },
    plugins: [
      {
        name: 'muestra-del-taller',
        configureServer: ({ middlewares }) => {
          middlewares.use('/muestra', (_, respuesta) => {
            respuesta.setHeader('content-type', 'text/html; charset=utf-8');
            respuesta.end(html);
          });
        },
      },
    ],
  });
  await servidor.listen();
  direccion = `${servidor.resolvedUrls?.local[0] ?? ''}muestra`;

  // La primera vez hay que traducir todos los módulos, y con la máquina ocupada tarda más que una prueba.
  const pagina = await browser.newPage();
  await pagina.goto(direccion);
  await expect(taller(pagina)).toHaveAttribute('data-vivo', '', { timeout: 150_000 });
  await pagina.close();
});
test.afterAll(async () => {
  await servidor?.close();
  await rm(cache, { recursive: true, force: true });
});

async function abrir(pagina: Page, ancho = 1280): Promise<string[]> {
  const fallos: string[] = [];
  pagina.on('pageerror', (error) => fallos.push(error.message));
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error') fallos.push(mensaje.text());
  });
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await pagina.goto(direccion);
  await expect(taller(pagina)).toHaveAttribute('data-vivo', '');
  return fallos;
}
const dato = (pagina: Page, campo: string): Locator =>
  taller(pagina).locator('.tl-datos tr', {
    has: pagina.getByRole('rowheader', { name: campo, exact: true }),
  });

test('al escribir cambian a la vez todas las etapas, y un error no detiene nada', async ({ page }) => {
  const fallos = await abrir(page);
  const campo = taller(page).locator('.tl-campo');
  const etapa = (cual: string): Locator => taller(page).locator(`[data-hoja="${cual}"]`);
  await expect(etapa('pila')).toContainText('MUL_N');
  await campo.evaluate((nodo) => {
    if (!(nodo instanceof HTMLTextAreaElement)) return;
    const lugar = nodo.value.indexOf('G * dt') + 2;
    nodo.focus();
    nodo.setSelectionRange(lugar, lugar + 1);
  });
  await page.keyboard.type('/');
  await expect(etapa('pila')).toContainText('DIV_N');
  await expect(etapa('procesador')).toContainText('divsd');
  await expect(etapa('navegador')).toContainText('f64.div');

  await page.keyboard.type('/');
  const avisos = taller(page).locator('.tl-avisos');
  await expect(avisos).toContainText('línea 5');
  await expect(avisos).toContainText('la caja sigue con el último programa que estaba bien');
  await expect(campo).toHaveAttribute('aria-invalid', 'true');
  await expect(etapa('pila')).toContainText('DIV_N');
  await page.keyboard.press('Backspace');
  await expect(avisos).toBeHidden();
  expect(fallos).toEqual([]);
});

test('las partículas se mueven, se paran y vuelven al principio', async ({ page }) => {
  const fallos = await abrir(page);
  const altura = dato(page, 'y');
  const alPrincipio = await altura.innerText();
  await taller(page).getByRole('button', { name: 'un paso' }).click();
  await expect(altura).not.toHaveText(alPrincipio);
  await taller(page).getByRole('button', { name: 'desde el principio' }).click();
  await expect.poll(() => altura.innerText()).toBe(alPrincipio);

  const marcha = taller(page).getByRole('button', { name: 'Poner en marcha' });
  await marcha.click();
  await expect(marcha).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => altura.innerText()).not.toBe(alPrincipio);
  await marcha.click();
  const parada = await altura.innerText();
  await page.waitForTimeout(400);
  expect(await altura.innerText()).toBe(parada);
  expect(fallos).toEqual([]);
});

test('en el árbol se elige otro trozo con el teclado, y una etapa se abre a toda la página', async ({
  page,
}) => {
  await abrir(page);
  const elegido = taller(page).locator('.tl-trozo code');
  await expect(elegido).toHaveText('p.vy - G * dt');
  await taller(page).locator('[data-hoja="arbol"] .tl-pieza', { hasText: '*' }).press('Enter');
  await expect(elegido).toHaveText('G * dt');
  await taller(page).locator('.tl-trozo').press('Enter');
  await expect(elegido).toHaveText('p.vy - G * dt');

  // Abierta, cada línea dice al lado lo que hace, y se pasa de hoja si no caben todas.
  await taller(page).getByRole('button', { name: 'Viento' }).click();
  const titulo = taller(page).getByRole('button', { name: 'x86-64' });
  await titulo.press('Enter');
  await expect(taller(page).locator('.tl-tira')).toHaveCount(1);
  const lineas = taller(page).locator('.tl-tira .tl-linea');
  await expect(lineas).toHaveCount(12);
  await expect(lineas.first()).toContainText('Trae el dato de memoria');
  await taller(page).getByRole('button', { name: 'Líneas siguientes' }).press('Enter');
  await expect(taller(page).locator('.tl-tira .tl-folio')).toContainText('13–23 de 23');
  await titulo.press('Enter');
  await expect(taller(page).locator('.tl-tira')).toHaveCount(6);
});

test('el listado se pasa por renglones enteros', async ({ page }) => {
  await abrir(page);
  const ventana = taller(page).locator('.tl-ventana');
  await taller(page).getByRole('button', { name: 'Renglones siguientes' }).click();
  await expect(taller(page).locator('.tl-listado .tl-folio')).toContainText('de 30');
  const cortados = (): Promise<number> =>
    ventana.evaluate((nodo) => {
      const { top, bottom } = nodo.getBoundingClientRect();
      return Array.from(nodo.querySelectorAll('.tl-renglon'), (fila) => fila.getBoundingClientRect()).filter(
        (fila) =>
          (fila.top < top - 1 && fila.bottom > top + 1) ||
          (fila.top < bottom - 1 && fila.bottom > bottom + 1),
      ).length;
    });
  await expect.poll(cortados).toBe(0);
  // Una rueda de ratón lo deja donde cae, y se cuadra al soltarla.
  await ventana.hover();
  await page.mouse.wheel(0, -37);
  await expect.poll(cortados).toBe(0);
});

test('la caja es cuadrada también en una pantalla de móvil', async ({ browser }) => {
  // 150 píxeles al doble son 300, lo que mide de ancho un lienzo que nadie ha tocado.
  const contexto = await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 320, height: 800 } });
  const pagina = await contexto.newPage();
  await pagina.goto(direccion);
  await expect(taller(pagina)).toHaveAttribute('data-vivo', '');
  const estaCuadrada = (): Promise<boolean> =>
    taller(pagina)
      .locator('canvas')
      .evaluate(
        (nodo) =>
          nodo instanceof HTMLCanvasElement &&
          nodo.width === nodo.height &&
          Math.abs(nodo.width - 2 * nodo.clientWidth) <= 1,
      );
  for (const ancho of [320, 390, 700]) {
    await pagina.setViewportSize({ width: ancho, height: 800 });
    await expect.poll(estaCuadrada, `a ${ancho} px`).toBe(true);
  }
  await contexto.close();
});

test('una regla que falla dice cuántas partículas se han quedado quietas y por qué', async ({ page }) => {
  await abrir(page);
  await taller(page).getByRole('button', { name: 'Se paran' }).click();
  await taller(page).getByRole('button', { name: 'un paso' }).click();
  await expect(taller(page).locator('.tl-avisos')).toContainText('200 partículas se han quedado quietas');
});

test('cabe en todos los anchos', async ({ page }) => {
  for (const ancho of [320, 390, 768, 1024, 1440]) {
    await abrir(page, ancho);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra, `a ${ancho} px`).toBeLessThanOrEqual(0);
  }
});

for (const colorScheme of ['light', 'dark'] as const)
  test(`no tiene fallos de accesibilidad en el tema ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await abrir(page);
    const { violations } = await new AxeBuilder({ page }).include('estratos-taller').analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([]);
  });

test('sin JavaScript y en papel quedan el programa, el grabado y lo que da el trozo elegido', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.goto(direccion);
  for (const media of ['screen', 'print'] as const) {
    await pagina.emulateMedia({ media });
    await expect(taller(pagina).locator('.tl-impreso')).toContainText('regla cae');
    await expect(taller(pagina).locator('.tl-grabado')).toBeVisible();
    await expect(taller(pagina).locator('[data-hoja="pila"]')).toContainText('RESTA_N');
  }
  await contexto.close();
});
