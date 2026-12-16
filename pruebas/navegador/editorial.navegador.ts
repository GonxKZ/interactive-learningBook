/**
 * Las fichas editoriales en Chrome: se abren junto a su palabra sin taparla ni salirse de la pantalla, se
 * apilan, se cierran con Escape o pulsando fuera, y el foco vuelve siempre a donde estaba.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

// Dibujar la muestra levanta un servidor de Vite: una vez por archivo, y las pruebas en fila.
test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  cuerpo = await escaparate('/src/ui/editorial/en-linea/EnLinea.muestra.astro');
});

const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;

async function abrirMuestra(pagina: Page, ancho = 1024): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await abrirConModulos(pagina, cuerpo);
  await pagina.waitForFunction(() => customElements.get('ed-visor') !== undefined);
}

const panel = (pagina: Page) => pagina.locator('[data-ed-panel]');
const tituloEnfocado = (pagina: Page) =>
  pagina.evaluate(() => {
    const activo = document.activeElement;
    return activo instanceof HTMLElement && activo.matches('[data-ficha-titulo]')
      ? activo.textContent.trim()
      : null;
  });

/** Dónde ha quedado el panel respecto a la ventana y a la palabra que lo abrió. */
async function sitioDelPanel(pagina: Page, ancla: Locator) {
  const caja = await panel(pagina).boundingBox();
  const palabra = await ancla.boundingBox();
  const ventana = pagina.viewportSize();
  if (caja === null || palabra === null || ventana === null)
    throw new Error('El panel o su palabra no se ven');
  const tapa =
    caja.x < palabra.x + palabra.width &&
    palabra.x < caja.x + caja.width &&
    caja.y < palabra.y + palabra.height &&
    palabra.y < caja.y + caja.height;
  const dentro =
    caja.x >= 0 &&
    caja.y >= 0 &&
    caja.x + caja.width <= ventana.width &&
    caja.y + caja.height <= ventana.height;
  return { tapa, dentro };
}

test('cada clase de ficha se abre junto a su palabra, sin taparla ni salirse, a cualquier ancho', async ({
  page,
}) => {
  const disparadores = [
    'a[data-abre="termino:ambito"]',
    'a[data-abre="termino:duracion-de-almacenamiento"]',
    'a.ed-f',
    'a[data-abre^="hito:"]',
    'button[data-abre="categoria:ilustracion"]',
  ];
  for (const ancho of ANCHOS) {
    await abrirMuestra(page, ancho);
    for (const selector of disparadores) {
      const ancla = page.locator(selector).first();
      await ancla.click();
      await expect(panel(page)).toBeVisible();
      expect(await sitioDelPanel(page, ancla), `${selector} a ${ancho} px`).toEqual({
        tapa: false,
        dentro: true,
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
      await page.keyboard.press('Escape');
      await expect(panel(page)).toBeHidden();
    }
  }
});

test('el foco va al título de la ficha y, al cerrarla con Escape, vuelve a la palabra', async ({ page }) => {
  await abrirMuestra(page, 390);
  const ambito = page.locator('a[data-abre="termino:ambito"]').first();
  await ambito.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => tituloEnfocado(page)).toBe('ámbito');
  await expect(page.locator('[data-ed-volver]')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(ambito).toBeFocused();
});

test('desde una ficha se abre otra, y «Volver» o Escape llevan a la anterior', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a[data-abre="termino:ambito"]').first().click();
  await panel(page).getByText('Con qué se relaciona').click();
  await panel(page).locator('a[data-abre="termino:nombre"]').first().click();
  await expect.poll(() => tituloEnfocado(page)).toBe('nombre');
  await expect(page.locator('[data-ed-volver]')).toHaveText('Volver a «ámbito»');
  await page.keyboard.press('Escape');
  await expect.poll(() => tituloEnfocado(page)).toBe('ámbito');
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(page.locator('a[data-abre="termino:ambito"]').first()).toBeFocused();
});

test('una llamada abre la obra en el cajón con el lugar exacto de la cita', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a.ed-f').first().click();
  await expect(panel(page).locator('[data-citado-aqui]')).toHaveText(
    'Lo que se cita aquí está en §6.2.1, párr. 2 a 4.',
  );
  await expect(panel(page).locator('[data-cita]')).toContainText(
    'Final Public Working Draft N3220, §6.2.1, párr. 2 a 4.',
  );
  await expect(panel(page).getByRole('link', { name: /Abrir el documento/u })).toHaveAttribute(
    'href',
    /^\/documentos\/07_c_y_cpp/u,
  );
});

test('la etiqueta de una afirmación abre su explicación y, pulsada otra vez, la cierra', async ({ page }) => {
  await abrirMuestra(page);
  const etiqueta = page.locator('button[data-abre="categoria:norma"]');
  await expect(etiqueta).toBeEnabled();
  await etiqueta.click();
  await expect.poll(() => tituloEnfocado(page)).toBe('Norma ISO o especificación oficial');
  await etiqueta.click();
  await expect(panel(page)).toBeHidden();
});

test('pulsar fuera de la ficha la cierra', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a[data-abre="termino:objeto"]').first().click();
  await expect(panel(page)).toBeVisible();
  await page.locator('h2').first().click();
  await expect(panel(page)).toBeHidden();
});

test('señalar un término lo ilumina en todos los sitios en que aparece', async ({ page }) => {
  await abrirMuestra(page);
  await page.locator('a[data-abre="termino:duracion-de-almacenamiento"]').first().hover();
  await expect(page.locator('.ed-senalado')).toHaveCount(2);
});

test('sin fallos de accesibilidad, con y sin ficha abierta, en los dos temas', async ({ page }) => {
  // La página de prueba no tiene idioma ni título principal: eso lo pone la página de lectura.
  const revisar = async () =>
    (await new AxeBuilder({ page }).disableRules(['html-has-lang', 'page-has-heading-one']).analyze())
      .violations;
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await abrirMuestra(page);
    expect(await revisar()).toEqual([]);
    for (const selector of [
      'a.ed-f',
      'a[data-abre="termino:ambito"]',
      'a[data-abre^="hito:"]',
      'button[data-abre^="categoria:"]',
    ]) {
      await page.locator(selector).first().click();
      // Al abrirse, el panel aparece con un fundido: se mide cuando ya ha terminado.
      await expect(panel(page)).toHaveCSS('opacity', '1');
      for (const pliegue of await panel(page).locator('details').all())
        await pliegue.evaluate((uno) => uno.setAttribute('open', ''));
      expect(await revisar(), selector).toEqual([]);
      await page.keyboard.press('Escape');
    }
  }
});
