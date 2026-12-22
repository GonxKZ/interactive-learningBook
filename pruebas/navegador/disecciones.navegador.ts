/**
 * Los programas que se tocan, en Chrome: cada pieza de cada disección del libro se puede abrir tocándola,
 * su papelito cabe en la ventana sin taparla, y todo se hace también con el teclado, sin JavaScript y en
 * papel. En los seis anchos y los dos temas.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

// Dibujar la muestra levanta un servidor de Vite: una vez por archivo, y las pruebas en fila.
test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(120_000);
  cuerpo = await escaparate('/src/ui/anatomia/Diseccion.muestra.astro');
});

const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;
const MODULO = `<script type="module">import '#ui/anatomia/diseccion-viva.ts';</script>`;

async function abrir(pagina: Page, ancho = 1024, html = cuerpo): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await abrirConModulos(pagina, `${html}${MODULO}`);
  await pagina.waitForFunction(() => customElements.get('diseccion-viva') !== undefined);
  await pagina.addStyleTag({ content: '.papelito { animation: none !important; }' });
}

const abierto = (pagina: Page) => pagina.locator('.papelito:popover-open');
const bucle = (pagina: Page) => pagina.locator('[data-diseccion="dis-bucle-de-euclides"]');
const trozo = (pagina: Page, pieza: string) =>
  bucle(pagina).locator(`.trozo[data-pieza="${pieza}"]:not([data-repetida])`);
const nombre = (pagina: Page) => abierto(pagina).locator('.papelito__nombre [data-nombre]');

interface Fallo {
  readonly pieza: string;
  readonly problema: string;
}

/** Toca cada pieza por una de sus letras, o por su llave, y mira dónde ha caído el papelito. */
async function tocarlasTodas(pagina: Page): Promise<readonly Fallo[]> {
  return pagina.evaluate(async () => {
    const fallos: Fallo[] = [];
    const cuadro = () =>
      new Promise((listo) => {
        requestAnimationFrame(() => setTimeout(listo));
      });
    /** Un punto en el que la pieza es la más honda de las que hay. */
    const puntoDe = (figura: Element, pieza: string): { x: number; y: number } | null => {
      const suyos = [...figura.querySelectorAll<HTMLElement>('[data-pieza]')].filter(
        (uno) => uno.dataset['pieza'] === pieza,
      );
      for (const uno of suyos) {
        for (const caja of uno.getClientRects()) {
          for (let x = caja.left + 2; x < caja.right; x += 3) {
            const y = caja.top + caja.height / 2;
            const honda = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-pieza]');
            if (honda?.dataset['pieza'] === pieza) return { x, y };
          }
        }
      }
      return null;
    };
    for (const figura of document.querySelectorAll<HTMLElement>('.diseccion[id]')) {
      figura.scrollIntoView({ block: 'center' });
      const piezas = new Set(
        [...figura.querySelectorAll<HTMLElement>('.trozo')].map(({ dataset }) => dataset['pieza'] ?? ''),
      );
      for (const pieza of piezas) {
        const anotar = (problema: string): void => {
          fallos.push({ pieza: `${figura.id}#${pieza}`, problema });
        };
        const marco = figura.querySelector('.diseccion__marco');
        if (marco !== null) marco.scrollLeft = 0;
        let punto = puntoDe(figura, pieza);
        if (punto === null && marco !== null) {
          marco.scrollLeft = marco.scrollWidth;
          punto = puntoDe(figura, pieza);
        }
        if (punto === null) {
          anotar('no hay dónde tocarla');
          continue;
        }
        document
          .elementFromPoint(punto.x, punto.y)
          ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await cuadro();
        const papel = document.querySelector<HTMLElement>('.papelito:popover-open');
        if (papel?.dataset['nota'] !== pieza) {
          anotar(`se ha abierto «${papel?.dataset['nota'] ?? 'nada'}»`);
          continue;
        }
        const suyo = papel.getBoundingClientRect();
        if (suyo.left < 0 || suyo.top < 0 || suyo.right > innerWidth || suyo.bottom > innerHeight)
          anotar('el papelito se sale de la ventana');
        if (papel.scrollWidth > papel.clientWidth) anotar('el papelito se desborda por un lado');
        if (suyo.height < 80 && papel.scrollHeight > papel.clientHeight) anotar('el papelito es una rendija');
        const elegida = figura.querySelector('.trozo[data-elegida]')?.getBoundingClientRect();
        if (elegida !== undefined && suyo.top < elegida.bottom - 1 && elegida.top + 1 < suyo.bottom)
          anotar('el papelito tapa la pieza');
        const siguiente = figura.querySelector<HTMLElement>('.trozo');
        siguiente?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
    }
    if (document.documentElement.scrollWidth > innerWidth)
      fallos.push({ pieza: 'la página', problema: 'se desborda a lo ancho' });
    return fallos;
  });
}

for (const tema of ['light', 'dark'] as const) {
  for (const ancho of ANCHOS) {
    test(`cada pieza se abre al tocarla y su papelito cabe, a ${ancho} px en ${tema}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrir(page, ancho);
      expect(await tocarlasTodas(page)).toEqual([]);
    });
  }
}

test('tocar una pieza la abre, marca las que están unidas a ella y tocarla otra vez la cierra', async ({
  page,
}) => {
  await abrir(page);
  await expect(abierto(page)).toHaveCount(0);
  await trozo(page, 'bucle/while').click();
  await expect(nombre(page)).toHaveText('while');
  await expect(abierto(page)).toContainText('Por qué está. Alguien tiene que decidir');
  await expect(abierto(page)).toContainText('Si faltara. Lo que va entre llaves se haría una sola vez');
  await expect(trozo(page, 'bucle/condicion')).toHaveAttribute('data-unida');
  await expect(trozo(page, 'bucle/llaves')).toHaveAttribute('data-unida');
  await expect(trozo(page, 'bucle/dividir')).not.toHaveAttribute('data-unida');
  await trozo(page, 'bucle/while').click();
  await expect(abierto(page)).toHaveCount(0);
  await expect(bucle(page).locator('[data-elegida], [data-unida]')).toHaveCount(0);
});

test('un vínculo señala su pieza al pasar por él y la abre al tocarlo', async ({ page }) => {
  await abrir(page);
  await trozo(page, 'bucle/while').click();
  const vinculo = abierto(page).locator('[data-vinculo] a').first();
  await vinculo.hover();
  await expect(trozo(page, 'bucle/condicion')).toHaveAttribute('data-mirada');
  await vinculo.click();
  await expect(nombre(page)).toHaveText('La condición, (b != 0)');
  await expect(trozo(page, 'bucle/condicion')).toBeFocused();
  await expect(abierto(page)).toHaveCount(1);
});

test('tocar fuera lo cierra, y tocar dentro del papelito no', async ({ page }) => {
  await abrir(page);
  await trozo(page, 'bucle/while').click();
  await abierto(page).locator('[data-que-es]').click();
  await expect(abierto(page)).toHaveCount(1);
  await bucle(page).locator('.diseccion__titulo').click();
  await expect(abierto(page)).toHaveCount(0);
});

test('un papelito largo se desplaza por dentro y conserva por dónde ibas al mover la página', async ({
  page,
}) => {
  await abrir(page, 320);
  await page.setViewportSize({ width: 320, height: 420 });
  await trozo(page, 'bucle/dividir').click();
  const leido = () => abierto(page).evaluate((nota) => nota.scrollTop);
  await abierto(page).evaluate((nota) => {
    nota.scrollTop = 40;
  });
  await expect.poll(leido).toBe(40);
  await page.evaluate(() => {
    scrollBy({ top: 10, behavior: 'instant' });
  });
  await page.evaluate(
    () => new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo))),
  );
  expect(await leido()).toBe(40);
});

test('los números cuentan la vuelta paso a paso', async ({ page }) => {
  await abrir(page);
  const paradas = bucle(page).locator('.diseccion__hilo').first().locator('.parada');
  await paradas.nth(2).click();
  await expect(abierto(page)).toHaveText(/1071 entre 462 cabe 2 veces/u);
  await expect(trozo(page, 'bucle/dividir')).toHaveAttribute('data-elegida');
  await expect(paradas.nth(2)).toHaveAttribute('aria-current', 'step');
  await page.keyboard.press('ArrowRight');
  await expect(paradas.nth(3)).toBeFocused();
  await expect(abierto(page)).toHaveText(/pasa de 1071 a 462/u);
  await expect(paradas.nth(2)).not.toHaveAttribute('aria-current');
  await page.keyboard.press('Escape');
  await expect(abierto(page)).toHaveCount(0);
  await expect(paradas.nth(3)).toBeFocused();
});

test('el programa es una parada del tabulador y dentro se anda con las flechas', async ({ page }) => {
  await abrir(page);
  await trozo(page, 'bucle').focus();
  await page.keyboard.press('ArrowRight');
  await expect(trozo(page, 'bucle/while')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(trozo(page, 'bucle/condicion')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(nombre(page)).toHaveText('La condición, (b != 0)');
  await page.keyboard.press('ArrowRight');
  await expect(nombre(page)).toHaveText('b');
  await page.keyboard.press('ArrowLeft');
  await expect(nombre(page)).toHaveText('La condición, (b != 0)');
  await page.keyboard.press('Tab');
  await expect(abierto(page).locator('a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trozo(page, 'bucle/condicion')).toBeFocused();
  await page.keyboard.press('Home');
  await expect(trozo(page, 'bucle')).toBeFocused();
  await page.keyboard.press('End');
  await expect(trozo(page, 'bucle/pasar-resto')).toBeFocused();
  await expect(bucle(page).locator('.trozo[tabindex="0"]')).toHaveCount(1);
});

test('una pieza se llama como dice su nota y como está escrita', async ({ page }) => {
  await abrir(page);
  await expect(trozo(page, 'bucle/while')).toHaveAccessibleName('while');
  await expect(trozo(page, 'bucle/condicion')).toHaveAccessibleName('La condición, (b != 0)');
  await expect(trozo(page, 'bucle/pasar-resto')).toHaveAccessibleName(
    'El resto pasa a ser el segundo: b = resto;',
  );
});

test('cerrado y abierto, sin fallos de accesibilidad en los dos temas', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await abrir(page);
    const revisar = () => new AxeBuilder({ page }).include('.diseccion').analyze();
    expect((await revisar()).violations).toEqual([]);
    await trozo(page, 'bucle/condicion').click();
    expect((await revisar()).violations).toEqual([]);
  }
});

test('con la letra al 200 % cada pieza se sigue abriendo entera', async ({ page }) => {
  await abrir(page, 1024);
  await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  expect(await tocarlasTodas(page)).toEqual([]);
});

test('sin JavaScript y en papel, todas las notas se leen debajo del programa', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await abrirConModulos(page, cuerpo);
  const notas = bucle(page).locator('.diseccion__notas > .papelito');
  await expect(notas).toHaveCount(21);
  await expect(notas.nth(1)).toBeVisible();
  await expect(notas.nth(1).locator('.papelito__lugar')).toHaveText('línea 1');
  await expect(notas.nth(0).locator('.papelito__lugar')).toHaveText('líneas 1 a 6');
  await expect(bucle(page).locator('.papelito--paso').first()).toBeVisible();
  await contexto.close();
});

test('al imprimir se cierra el papelito y salen todas las notas', async ({ page }) => {
  await abrir(page);
  await trozo(page, 'bucle/while').click();
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  const notas = bucle(page).locator('.diseccion__notas > .papelito');
  for (const nota of await notas.all()) await expect(nota).toBeVisible();
  expect(await notas.first().evaluate((nota) => nota.getBoundingClientRect().height)).toBeGreaterThan(40);
});

test('el libro recoge el papelito antes de pasar la hoja', async ({ page }) => {
  await abrir(page, 1024, cuerpo.replace('<main>', '<main data-libro>'));
  await trozo(page, 'bucle/while').click();
  await expect(abierto(page)).toHaveCount(1);
  await page.evaluate(() => {
    document.querySelector('[data-libro]')?.dispatchEvent(new CustomEvent('libro:antes-de-pasar'));
  });
  await expect(abierto(page)).toHaveCount(0);
});

test('la que solo está en el plan deja su sitio sin enseñar su identificador', async ({ page }) => {
  await abrir(page);
  const pendiente = page.locator('[data-en-obras]');
  await expect(pendiente).toContainText('Aquí irá un programa para tocar pieza a pieza');
  await expect(pendiente).not.toContainText('dis-');
});
