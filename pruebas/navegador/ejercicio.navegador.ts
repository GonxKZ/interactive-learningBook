/**
 * Un ejercicio en Chrome: las pistas llegan de una en una, lo que se escribe y si salió se recuerdan al
 * volver, y nada se sale de su sitio.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let muestra = '';
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  muestra = await escaparate('/src/ui/editorial/Ejercicio.muestra.astro');
  // Un almacén de juguete que sobrevive a una recarga, en el sitio del que conecta la página de lectura.
  cuerpo = `${muestra}<script type="module">
    import { conectarProgreso } from '#ui/armazon/progreso.ts';
    const leer = () => JSON.parse(sessionStorage.getItem('marcas') ?? '[]');
    const escribir = (marcas) => sessionStorage.setItem('marcas', JSON.stringify(marcas));
    const otras = (marcas, clase, elemento) =>
      marcas.filter((una) => una.clase !== clase || una.elemento !== elemento);
    conectarProgreso({
      todas: async () => leer(),
      guardar: async (marca) => escribir([...otras(leer(), marca.clase, marca.elemento), marca]),
      quitar: async (clase, elemento) => escribir(otras(leer(), clase, elemento)),
      vaciar: async () => escribir([]),
    });
  </script>`;
});

async function abrir(pagina: Page, ancho = 1024): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await abrirConModulos(pagina, cuerpo);
  await expect(pagina.locator('textarea').first()).toBeEnabled();
}
const marcas = (pagina: Page) => pagina.evaluate(() => sessionStorage.getItem('marcas'));

test('la segunda pista aparece al abrir la primera, y cerrarla no esconde la que ya está abierta', async ({
  page,
}) => {
  await abrir(page);
  const pistas = page.locator('#ejercicio-cuenta-los-objetos .ed-pista');
  const visibles = async () => {
    const todas = await pistas.all();
    return Promise.all(todas.map((pista) => pista.isVisible()));
  };
  expect(await visibles()).toEqual([true, false, false]);
  await pistas.nth(0).locator('summary').click();
  expect(await visibles()).toEqual([true, true, false]);
  await pistas.nth(1).locator('summary').press('Enter');
  expect(await visibles()).toEqual([true, true, true]);
  await pistas.nth(0).locator('summary').click();
  expect(await visibles()).toEqual([true, true, true]);
});

test('cerrar una pista con el teclado no pierde el foco, aunque la anterior esté cerrada', async ({
  page,
}) => {
  await abrir(page);
  const rotulos = page.locator('#ejercicio-cuenta-los-objetos .ed-pista summary');
  await rotulos.nth(0).click();
  await rotulos.nth(1).click();
  await rotulos.nth(0).click();
  await rotulos.nth(1).press('Enter');
  await expect(rotulos.nth(1)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(rotulos.nth(1)).toBeHidden();
});

test('la respuesta y si salió se recuerdan al volver a la página, y se pueden borrar', async ({ page }) => {
  await abrir(page);
  const ejercicio = page.locator('#ejercicio-cuenta-los-objetos');
  const respuesta = ejercicio.getByRole('textbox', { name: 'Tu respuesta' });
  await respuesta.fill('Cuatro');
  await ejercicio.getByText('La solución').click();
  await ejercicio.getByRole('button', { name: 'Todavía no' }).click();
  await expect(ejercicio.locator('[data-estado]')).toHaveText('Para repetir');

  await abrir(page);
  await expect(respuesta).toHaveValue('Cuatro');
  await expect(ejercicio.locator('[data-estado]')).toHaveText('Para repetir');
  // La solución sigue cerrada: volver a un ejercicio no lo destripa.
  await expect(ejercicio.locator('[data-solucion]')).not.toHaveAttribute('open');
  await expect(page.locator('#ejercicio-tres-casillas [data-estado]')).toBeEmpty();

  await ejercicio.getByText('La solución').click();
  await ejercicio.getByRole('button', { name: 'Sí' }).click();
  await expect(ejercicio.locator('[data-estado]')).toHaveText('Te salió');
  await ejercicio.getByRole('button', { name: 'Sí' }).click();
  await expect(ejercicio.locator('[data-estado]')).toBeEmpty();
  await respuesta.fill('');
  await respuesta.blur();
  await expect.poll(() => marcas(page)).toBe('[]');
});

test('lo último que se escribe no se pierde aunque se recargue o se cambie de página enseguida', async ({
  page,
}) => {
  // Con el almacén de verdad: IndexedDB tarda, y es ahí donde se perdía.
  const conAlmacen = `${muestra}<script type="module">
    import { almacenDeProgreso } from '#infra/navegador/progreso.ts';
    import { conectarProgreso } from '#ui/armazon/progreso.ts';
    conectarProgreso(almacenDeProgreso);
  </script>`;
  const caja = page.locator('#ejercicio-dos-contadores textarea');
  await abrirConModulos(page, conAlmacen);
  await caja.fill('');
  await caja.pressSequentially('escribo sin parar');
  await page.reload();
  await expect(caja).toHaveValue('escribo sin parar');
  await caja.press('End');
  await caja.pressSequentially(' y me voy');
  await page.goto('about:blank');
  await page.goBack();
  await expect(caja).toHaveValue('escribo sin parar y me voy');
});

test('lo escrito se guarda sin salir de la caja', async ({ page }) => {
  await abrir(page);
  await page.locator('#ejercicio-dos-contadores textarea').pressSequentially('int n;');
  await expect.poll(() => marcas(page)).toContain('"texto":"int n;"');
});

test('cabe en todos los anchos, abierto del todo', async ({ page }) => {
  for (const ancho of [320, 390, 768, 1024, 1440, 1920]) {
    await abrir(page, ancho);
    await page.evaluate(() => {
      for (const uno of document.querySelectorAll('details')) uno.open = true;
    });
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra, `a ${ancho} px`).toBeLessThanOrEqual(0);
    const alturas = await page
      .locator('#ejercicio-cuenta-los-objetos .ed-veredicto-boton')
      .evaluateAll((botones) => botones.map((boton) => boton.getBoundingClientRect().top));
    expect(new Set(alturas).size, `«Sí» y «Todavía no» van en la misma fila a ${ancho} px`).toBe(1);
  }
});

test('compuesto en páginas, ninguna caja se separa de su rótulo ni se parte entre dos', async ({ page }) => {
  await abrir(page, 1440);
  for (const alto of [560, 600, 640, 680, 720]) {
    const partidos = await page.evaluate((altura) => {
      const hoja = document.querySelector<HTMLElement>('.muestra-editorial');
      if (hoja === null) return ['no está la muestra'];
      hoja.style.cssText = `position: absolute; inset: 0 auto auto 0; width: 1380px; max-width: none; height: ${altura}px; columns: 3 420px; column-gap: 60px; column-fill: auto;`;
      return [...hoja.querySelectorAll('.ed-respuesta, .ed-paso > summary')]
        .filter((pieza) => pieza.getClientRects().length > 1)
        .map((pieza) => pieza.className || pieza.textContent.trim());
    }, alto);
    expect(partidos, `con páginas de ${alto} px`).toEqual([]);
  }
});

test('sin fallos de accesibilidad, cerrado y abierto, en los dos temas', async ({ page }) => {
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page, 390);
    for (const abierto of [false, true]) {
      await page.evaluate((abrirlos) => {
        for (const uno of document.querySelectorAll('details')) uno.open = abrirlos;
      }, abierto);
      const { violations } = await new AxeBuilder({ page })
        .disableRules(['html-has-lang', 'page-has-heading-one'])
        .analyze();
      expect(violations).toEqual([]);
    }
  }
});

test('sin JavaScript se leen el enunciado, las pistas y la solución, y no se ofrece guardar nada', async ({
  browser,
}) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  const ejercicio = pagina.locator('#ejercicio-cuenta-los-objetos');
  await expect(ejercicio.locator('textarea')).toBeHidden();
  await ejercicio.getByText('La solución').click();
  await expect(ejercicio.getByText('En el momento más hondo')).toBeVisible();
  await expect(ejercicio.getByText('¿Te había salido?')).toBeHidden();
  await contexto.close();
});

test('al imprimir solo sale lo que el lector tiene abierto, y nada que pulsar', async ({ page }) => {
  await abrir(page, 768);
  const ejercicio = page.locator('#ejercicio-cuenta-los-objetos');
  const [pista, solucion] = [ejercicio.getByText('Cuenta primero'), ejercicio.getByText('En el momento más')];
  await page.emulateMedia({ media: 'print' });
  await expect(ejercicio.getByText('¿Cuántos viven a la vez')).toBeVisible();
  await expect(pista).toBeHidden();
  await expect(solucion).toBeHidden();
  await expect(ejercicio.getByText('La solución')).toBeHidden();
  await expect(ejercicio.locator('textarea')).toBeHidden();

  await page.emulateMedia({ media: 'screen' });
  await ejercicio.getByText('La solución').click();
  await page.emulateMedia({ media: 'print' });
  await expect(solucion).toBeVisible();
  await expect(pista).toBeHidden();
  await expect(ejercicio.getByRole('button', { name: 'Todavía no' })).toBeHidden();
});
