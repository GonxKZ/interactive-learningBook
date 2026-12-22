/**
 * Un mito en Chrome: se apuesta, la tira de papel se rasga entre dos palabras y se recompone, y al volver a
 * la página la apuesta sigue ahí. En ningún ancho queda una palabra fuera de su pedazo.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { ALMACEN_DE_JUGUETE, marcasGuardadas } from './almacen.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  cuerpo = (await escaparate('/src/ui/editorial/Mito.muestra.astro')) + ALMACEN_DE_JUGUETE;
});

async function abrir(pagina: Page, ancho = 1024): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 800 });
  await abrirConModulos(pagina, cuerpo);
  const mito = pagina.locator('#mito-10');
  // Si ya se apostó, el botón deja de responder pero no se desactiva: conserva el foco.
  await expect(mito.locator('.ed-apuesta-opcion').first()).not.toHaveAttribute('disabled');
  return mito;
}

/** Las palabras que, tal como se ven, no caen enteras dentro del papel de su pedazo. */
const palabrasFuera = (tira: Locator) =>
  tira.evaluate((papel) => {
    const caras = [...papel.querySelectorAll<SVGGeometryElement>('.ed-tira-cara')];
    return [...papel.querySelectorAll('.ed-tira-palabra')].flatMap((palabra) => {
      const { left, right, top, bottom } = palabra.getBoundingClientRect();
      const altura = (top + bottom) / 2;
      const dentro = (x: number) => {
        const punto = new DOMPoint(x, altura);
        return caras.findIndex((cara) => {
          const matriz = cara.getScreenCTM();
          return matriz !== null && cara.isPointInFill(punto.matrixTransform(matriz.inverse()));
        });
      };
      const [desde, hasta] = [dentro(left + 2), dentro(right - 2)];
      return desde === hasta && desde !== -1 ? [] : [palabra.textContent];
    });
  });

test('al apostar se dice si acierta, se abre lo que hizo el programa y la creencia se rasga', async ({
  page,
}) => {
  const mito = await abrir(page);
  await expect(mito.locator('[data-rota]')).toHaveCount(0);
  await mito.getByRole('button', { name: 'otro' }).click();
  await expect(mito.getByRole('status')).toHaveText('No es esa. Acierta «hola mundo».');
  await expect(mito.locator('details[data-respuesta]')).toHaveAttribute('open');
  await expect(mito.locator('[data-elegida]')).toContainText('Es lo que pasaría si texto fuera otro nombre');

  // Si no estaba a la vista, la tira se rasga al llegar a ella. Partida en palabras, se lee igual.
  const tira = mito.locator('[data-tira]');
  await tira.scrollIntoViewIfNeeded();
  await expect(tira).toHaveAttribute('data-rota');
  await expect(tira).toHaveText('En Java los objetos se pasan por referencia');
  // La verdad va en otra tira, que se queda entera.
  await expect(mito.locator('.ed-tira:not([data-tira])')).toContainText('Java copia siempre el valor');
  expect(await marcasGuardadas(page)).toContain('"elemento":"mito:10","opcion":"otro","acierto":false');
});

test('se ve cómo se rasga: los dos pedazos se mueven hasta quedarse quietos', async ({ page }) => {
  const mito = await abrir(page);
  const tira = mito.locator('[data-tira]').first();
  // Un código con margen propio, como los de la página: al partir la frase en palabras, la tira crece.
  await page.addStyleTag({ content: '.ed-tira-palabra { padding-block: 4px }' });
  await tira.scrollIntoViewIfNeeded();
  // Los pedazos que se están moviendo un par de imágenes después de apostar, y dónde van.
  const enMarcha = await tira.evaluate(async (papel) => {
    papel.closest('ed-mito')?.querySelector<HTMLButtonElement>('.ed-apuesta-opcion')?.click();
    const imagen = () => new Promise(requestAnimationFrame);
    while (papel.dataset['rota'] === undefined) await imagen();
    await imagen();
    await imagen();
    const pedazos = [...papel.querySelectorAll('.ed-tira-pedazo')];
    return pedazos.map((pedazo) => pedazo.getAnimations().map(({ playState }) => playState));
  });
  expect(enMarcha).toEqual([['running'], ['running']]);
  await expect.poll(() => tira.evaluate((papel) => papel.getAnimations({ subtree: true }).length)).toBe(0);
});

test('la apuesta se recuerda sin destripar la respuesta, y se puede volver a apostar', async ({ page }) => {
  let mito = await abrir(page);
  await mito.getByRole('button', { name: 'hola mundo' }).click();
  await expect(mito.getByRole('status')).toHaveText('Aciertas.');

  mito = await abrir(page);
  await expect(mito.getByRole('button', { name: 'hola mundo' })).toHaveAttribute('aria-pressed', 'true');
  await expect(mito.locator('details[data-respuesta]')).not.toHaveAttribute('open');
  await expect(mito.locator('[data-tira]').first()).toHaveAttribute('data-rota');

  await mito.getByText('Lo que hace el programa').click();
  await mito.getByRole('button', { name: 'Borrar lo marcado' }).click();
  await expect(mito.getByRole('button', { name: 'otro' })).toBeFocused();
  await expect(mito.locator('[data-rota]')).toHaveCount(0);
  await expect(mito.locator('.ed-tira-papel')).toHaveCount(0);
  await expect.poll(() => marcasGuardadas(page)).toBe('[]');
});

test('cada palabra queda entera en su pedazo, también si cambian el ancho o la letra', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const mito = await abrir(page, 1440);
  await mito.getByRole('button', { name: 'otro' }).click();
  const tira = mito.locator('[data-tira]').first();
  await tira.scrollIntoViewIfNeeded();
  await expect(tira).toHaveAttribute('data-rota');
  for (const ancho of [1440, 1024, 768, 600, 480, 390, 320]) {
    await page.setViewportSize({ width: ancho, height: 800 });
    await expect.poll(() => palabrasFuera(tira), `a ${String(ancho)} px`).toEqual([]);
  }
  // La letra llega tarde y mide otra cosa: el rasgón se rehace.
  await page.addStyleTag({ content: '.ed-tira-frase { font-family: monospace !important }' });
  await expect.poll(() => palabrasFuera(tira), 'con otra letra').toEqual([]);
});

test('el signo que sigue a un código se queda con él, en el mismo pedazo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const ancho of [320, 1440]) {
    const mito = await abrir(page, ancho);
    const tira = mito.locator('[data-tira]').first();
    await tira.locator('[data-frase]').evaluate((frase) => {
      frase.innerHTML =
        'La memoria «sale» de <code>brk</code>; con <code>new</code>, en C++, de «<code>malloc</code>» y ocupa 4\u00a0KiB';
    });
    await mito.locator('.ed-apuesta-opcion').first().click();
    await tira.scrollIntoViewIfNeeded();
    await expect(tira).toHaveAttribute('data-rota');
    expect(await tira.locator('.ed-tira-palabra').allTextContents()).toEqual(
      'La memoria «sale» de brk; con new, en C++, de «malloc» y ocupa 4\u00a0KiB'.split(' '),
    );
    await expect.poll(() => palabrasFuera(tira), `a ${String(ancho)} px`).toEqual([]);
    await page.evaluate(() => {
      sessionStorage.clear();
    });
  }
});

test('con la letra al doble en un teléfono, la tira cabe en el papel y se rasga', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const mito = await abrir(page, 320);
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addStyleTag({ content: 'html { font-size: 200% }' });
  const tira = mito.locator('[data-tira]').first();
  await tira.locator('[data-frase]').evaluate((frase) => {
    frase.textContent =
      'La memoria virtual es el trozo de disco que el ordenador usa como si fuera RAM, una especie de caché de repuesto que se llena con lo que menos falta hace y que electroencefalográficamente se vacía despacio.';
  });
  await mito.locator('.ed-apuesta-opcion').first().click();
  // Es más alta que la pantalla: nunca se ve entera.
  expect(await tira.evaluate((papel: HTMLElement) => papel.offsetHeight)).toBeGreaterThan(568);
  await tira.evaluate((papel) => {
    papel.scrollIntoView({ block: 'center' });
  });
  await expect(tira).toHaveAttribute('data-rota');
  await expect.poll(() => palabrasFuera(tira)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('cabe en todos los anchos, apostado y abierto del todo', async ({ page }) => {
  for (const ancho of [320, 390, 768, 1024, 1440, 1920]) {
    const mito = await abrir(page, ancho);
    if ((await mito.locator('[data-rota]').count()) === 0)
      await mito.locator('.ed-apuesta-opcion').first().click();
    for (const tira of await mito.locator('[data-tira]').all()) await tira.scrollIntoViewIfNeeded();
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sobra, `a ${String(ancho)} px`).toBeLessThanOrEqual(0);
    await page.evaluate(() => {
      sessionStorage.clear();
    });
  }
});

test('sin fallos de accesibilidad, antes y después de apostar, en los dos temas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    const mito = await abrir(page, 390);
    const analizar = async () => {
      const { violations } = await new AxeBuilder({ page })
        .disableRules(['html-has-lang', 'page-has-heading-one'])
        .analyze();
      expect(violations).toEqual([]);
    };
    await analizar();
    await mito.locator('.ed-apuesta-opcion').first().click();
    await analizar();
    await page.evaluate(() => {
      sessionStorage.clear();
    });
  }
});

test('sin JavaScript se lee entero y se explican todas las opciones', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  const mito = pagina.locator('#mito-10');
  await mito.getByText('Lo que hace el programa').click();
  await expect(mito.getByText('Es lo que pasaría si texto fuera otro nombre')).toBeVisible();
  await expect(mito.getByText('Es lo que pasaría si Java copiara')).toBeVisible();
  await expect(mito.getByRole('button', { name: 'Borrar lo marcado' })).toBeHidden();
  await contexto.close();
});

test('al imprimir sale la respuesta entera, y nada que pulsar', async ({ page }) => {
  const mito = await abrir(page, 768);
  await page.emulateMedia({ media: 'print' });
  await expect(mito.getByText('Java copia siempre el valor')).toBeVisible();
  await expect(mito.getByText('Es lo que pasaría si Java copiara')).toBeVisible();
  await expect(mito.getByRole('button', { name: 'Borrar lo marcado' })).toBeHidden();
});
