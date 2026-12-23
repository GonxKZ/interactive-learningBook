/** `<Medicion>` en Chrome, con las mediciones del libro. */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { abrirBanco } from '../editorial/banco.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial', timeout: 90_000 });
let cuerpo = '';

test.beforeAll(async () => {
  test.setTimeout(150_000);
  const banco = await abrirBanco();
  const dibujo = await banco.dibujar('/src/ui/evidencia/Medicion.muestra.astro');
  await banco.cerrar();
  const hojas = await Promise.all(
    ['tokens', 'tramas'].map((hoja) => readFile(`src/ui/estilo/${hoja}.css`, 'utf8')),
  );
  cuerpo =
    `<style>${hojas.join('\n')} body { margin: 0; background: var(--papel); color: var(--tinta); }` +
    ` main { box-sizing: border-box; max-width: 36rem; margin: auto; padding: 1rem; }</style>` +
    `<main>${dibujo.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, '')}</main>` +
    `<script type="module">import '#ui/evidencia/medicion/cliente.ts';</script>`;
});

async function abrir(pagina: Page, ancho = 900, extra = ''): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 1000 });
  await abrirConModulos(pagina, extra + cuerpo);
  await expect(pagina.locator('es-medicion.con-vida')).toHaveCount(2);
  return pagina.locator('es-medicion').first();
}
const trazos = (una: Locator) =>
  una.locator('.md-medidas').evaluateAll((todos) => todos.map((trazo) => trazo.getAttribute('d')));
const quieta = (una: Locator) =>
  expect
    .poll(async () => {
      const antes = await trazos(una);
      await una.page().waitForTimeout(120);
      return JSON.stringify(antes) === JSON.stringify(await trazos(una));
    })
    .toBe(true);

test('tocar una columna separa sus medidas y dice cuánto es', async ({ page }) => {
  const una = await abrir(page);
  const impresos = await trazos(una);
  await una.locator('.md-columna').nth(4).click();
  await quieta(una);
  await expect(una.locator('.md-frase')).toContainText('Con 16, la mediana es 13,1 ms');
  const abiertos = await trazos(una);
  expect(abiertos.filter((d, i) => d !== impresos[i])).toHaveLength(1);
  const sitios = [...(abiertos[4] ?? '').matchAll(/M([\d.]+)/gu)].map(([, x]) => Number(x));
  expect(new Set(sitios).size).toBe(11);
  expect(sitios).toEqual(sitios.toSorted((menos, mas) => menos - mas));
  // Tocarla otra vez la cierra, y la gráfica vuelve a ser la impresa.
  await una.locator('.md-columna').nth(4).click();
  await quieta(una);
  expect(await trazos(una)).toEqual(impresos);
  await expect(una.locator('.md-frase')).toContainText('La línea une las medianas');
});

test('ninguna columna abierta se sale del papel ni mueve lo de debajo', async ({ page }) => {
  for (const ancho of [360, 900]) {
    await abrir(page, ancho);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const una of await page.locator('es-medicion').all()) {
      const alto = (await una.boundingBox())?.height;
      for (const columna of await una.locator('.md-columna').all()) {
        await columna.click();
        const sitios = (await trazos(una)).flatMap((d) =>
          [...(d ?? '').matchAll(/M([\d.-]+)/gu)].map(([, x]) => Number(x)),
        );
        expect(Math.min(...sitios)).toBeGreaterThanOrEqual(0);
        expect(Math.max(...sitios)).toBeLessThanOrEqual(1000);
        expect((await una.boundingBox())?.height, `a ${ancho}`).toBe(alto);
      }
    }
  }
});

test('con el teclado se recorren las columnas y Escape cierra', async ({ page }) => {
  const una = await abrir(page);
  await una.locator('.md-columna').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(una.locator('.md-columna').nth(1)).toBeFocused();
  await expect(una.locator('.md-frase')).toContainText('Con 2,');
  await page.keyboard.press('End');
  await expect(una.locator('.md-frase')).toContainText('Con 1024,');
  await page.keyboard.press('Escape');
  await expect(una.locator('[aria-pressed="true"]')).toHaveCount(0);
});

test('cabe en todos los anchos, y con la letra al doble', async ({ page }) => {
  for (const [ancho, extra] of [
    [320, ''],
    [390, ''],
    [1440, ''],
    [1280, '<style>html { font-size: 200%; }</style>'],
  ] as const) {
    await abrir(page, ancho, extra);
    await page.locator('.md-detalle > summary').evaluateAll((todos) => {
      for (const uno of todos) if (uno instanceof HTMLElement) uno.click();
    });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    for (const rotulos of await page.locator('.md-rotulos').all()) {
      const cajas = await rotulos.locator('span:visible').evaluateAll((todos) =>
        todos.map((uno) => {
          const { left, right } = uno.getBoundingClientRect();
          return { left, right, centro: (left + right) / 2 };
        }),
      );
      const pisados = cajas.filter(({ left }, i) => left < (cajas[i - 1]?.right ?? -Infinity));
      const pasos = cajas.slice(1).map(({ centro }, i) => centro - (cajas[i]?.centro ?? 0));
      expect(Math.max(...pasos) - Math.min(...pasos), `a ${ancho}`).toBeLessThan(2);
      // Con la letra al doble la gráfica no crece, y los rótulos del eje se eligen al construirla.
      if (extra === '') expect(pisados, `a ${ancho}`).toHaveLength(0);
    }
  }
});

test('entre dos páginas, la gráfica no se separa de su leyenda ni de su frase', async ({ page }) => {
  for (const [ancho, alto] of [
    [340, 500],
    [516, 676],
  ] as const) {
    await abrir(
      page,
      1400,
      `<style>main { --caja-alto: ${alto}px; max-width: none !important; padding: 0 !important; height: ${alto}px; column-width: ${ancho}px; column-fill: auto; }</style>`,
    );
    const detalle = page.locator('.md-detalle > summary').first();
    for (const vez of ['cerrado', 'abierto']) {
      const trozos = await page
        .locator('.md-lamina')
        .evaluateAll((laminas) => laminas.map((lamina) => lamina.getClientRects().length));
      expect(trozos, `a ${ancho} por ${alto}, con lo primero ${vez}`).toEqual([1, 1]);
      await detalle.click();
    }
  }
});

test('las medidas se pueden leer una a una, también sin JavaScript y en papel', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.setContent(cuerpo);
  const una = page.locator('es-medicion').first();
  await una.getByText('Las 121 medidas, una a una').click();
  await expect(una.locator('td.md-todas').first()).toContainText(/30,9\s· 32,6\s· 31,6/u);
  await expect(una.locator('.md-condiciones')).toContainText('No se anotó a qué frecuencia iba');
  await page.emulateMedia({ media: 'print' });
  await expect(una.locator('tbody tr')).toHaveCount(11);
  await expect(page.locator('es-medicion').nth(1).locator('td.md-todas').last()).toBeVisible();
  await contexto.close();
});
