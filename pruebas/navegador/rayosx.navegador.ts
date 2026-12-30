/** `<RayosX>` en Chrome, con radiografías del libro: lo que hace el lector con las capas y lo que ve sin tocar nada. */
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { abrirBanco } from '../editorial/banco.ts';
import { abrirConModulos } from './modulos.ts';

test.describe.configure({ mode: 'serial', timeout: 60_000 });
let cuerpo = '';

test.beforeAll(async () => {
  test.setTimeout(150_000);
  const banco = await abrirBanco();
  const dibujo = await banco.dibujar('/src/ui/evidencia/RayosX.muestra.astro');
  await banco.cerrar();
  const html = dibujo.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, '');
  const hojas = await Promise.all(
    ['estilo/tokens', 'estilo/tramas', 'editorial/editorial'].map((hoja) =>
      readFile(`src/ui/${hoja}.css`, 'utf8'),
    ),
  );
  cuerpo =
    `<style>${hojas.join('\n')} body { margin: 0; background: var(--papel); color: var(--tinta); }` +
    ` main { box-sizing: border-box; max-width: 38rem; margin: auto; padding: 1rem; }</style>` +
    `<main>${html}</main><script type="module">import '#ui/evidencia/rayosx/cliente.ts';</script>`;
});

async function abrir(pagina: Page, ancho = 900, extra = ''): Promise<void> {
  await pagina.setViewportSize({ width: ancho, height: 1000 });
  await abrirConModulos(pagina, extra + cuerpo);
  await expect(pagina.locator('es-rayosx.con-vida').first()).toBeAttached();
}
const radiografia = (pagina: Page, nombre: string): Locator =>
  pagina.locator('es-rayosx', { has: pagina.locator(`[data-rayosx="rx-${nombre}"]`) });
const trozo = (una: Locator, texto: string): Locator =>
  una.locator('.rx-simbolo[role]').filter({ hasText: texto }).first();
/** El paso de las hojas ha acabado: ninguna gira y solo una se puede tocar. */
const quieta = async (una: Locator, hoja: number): Promise<void> => {
  await expect
    .poll(() =>
      una
        .locator('.rx-tiras, .rx-pagina')
        .evaluateAll((hojas) =>
          hojas.flatMap((nodo, lugar) =>
            nodo instanceof HTMLElement && nodo.style.visibility !== 'hidden' && nodo.style.transform === ''
              ? [lugar]
              : [],
          ),
        ),
    )
    .toEqual([hoja]);
};

test('tocar un trozo enciende en cada capa lo que sale de él', async ({ page }) => {
  await abrir(page);
  const una = radiografia(page, 'misma-funcion-tres-isa');
  await trozo(una, 'v[i]').click();
  await expect(una.locator('[data-frase]')).toContainText('v[i]');
  const encendidas = una.locator('.rx-tira .rx-renglon');
  const elegido = await trozo(una, 'v[i]').getAttribute('data-propio');
  expect(await encendidas.count()).toBeGreaterThan(0);
  for (const linea of await encendidas.all()) {
    expect((await linea.getAttribute('data-enciende'))?.split(' ')).toContain(elegido);
  }
});

test('tocar una línea de una capa enciende su trozo del código', async ({ page }) => {
  await abrir(page);
  const una = radiografia(page, 'dividir-entre-dos');
  const linea = una.locator('.rx-tira .rx-renglon[data-propio]').last();
  const propio = await linea.getAttribute('data-propio');
  await linea.click();
  await expect(una.locator('.rx-simbolo[aria-pressed="true"]')).toHaveAttribute('data-propio', propio ?? '');
});

test('la página impresa y el primer fotograma son el mismo dibujo', async ({ page }) => {
  await abrir(page);
  const una = radiografia(page, 'mayor-sin-saltos');
  await una.scrollIntoViewIfNeeded();
  const sitios = () =>
    una.locator('.rx-fuente, .rx-tira, .rx-renglon:visible, .rx-pie').evaluateAll((nodos) =>
      nodos.map((nodo) => {
        const { x, y, width, height } = nodo.getBoundingClientRect();
        return [x, y, width, height].map(Math.round);
      }),
    );
  const impresa = await sitios();
  const elegido = una.locator('.rx-simbolo[aria-pressed="true"]');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await elegido.click();
  expect(await sitios()).toEqual(impresa);
});

test('bajar por las capas pasa las hojas, y ninguna se corta', async ({ page }) => {
  await abrir(page);
  const una = radiografia(page, 'volatile-en-un-bucle');
  await una.locator('[data-baja]').click();
  await quieta(una, 1);
  await expect(una.locator('.rx-seguir')).toContainText('vuelve a todas las capas');
  const cortadas = await una
    .locator('.rx-pagina')
    .evaluateAll((hojas) =>
      hojas.filter((hoja) => hoja.scrollHeight > hoja.clientHeight || hoja.scrollWidth > hoja.clientWidth),
    );
  expect(cortadas).toHaveLength(0);
  const enHojas = await una.locator('.rx-hoja .rx-renglon').count();
  expect(enHojas).toBe(await una.locator('.rx-capa .rx-renglon').count());
  await page.keyboard.press('Escape');
  await quieta(una, 0);
});

test('con el teclado: el código, las hojas y volver a la página', async ({ page }) => {
  await abrir(page);
  const una = radiografia(page, 'mayor-sin-saltos');
  await una.locator('.rx-simbolo[tabindex="0"]').focus();
  await page.keyboard.press('ArrowRight');
  const enfocado = una.locator('.rx-simbolo:focus');
  const propio = await enfocado.getAttribute('data-propio');
  await page.keyboard.press('Enter');
  await expect(una.locator('.rx-simbolo[aria-pressed="true"]')).toHaveAttribute('data-propio', propio ?? '');
  const tirador = una.locator('[data-tirador]');
  await tirador.focus();
  await page.keyboard.press('ArrowRight');
  await expect(tirador).toHaveAttribute('aria-valuetext', /el ensamblador, x86-64/u);
  await quieta(una, 1);
  await page.keyboard.press('Home');
  await quieta(una, 0);
});

test('cabe en todos los anchos, y con la letra al doble', async ({ page }) => {
  test.setTimeout(90_000);
  for (const [ancho, extra] of [
    [320, ''],
    [390, ''],
    [820, ''],
    [1440, ''],
    [1280, '<style>html { font-size: 200%; }</style>'],
  ] as const) {
    await abrir(page, ancho, extra);
    for (const una of await page.locator('es-rayosx').all()) {
      await una.locator('.rx-simbolo[role]').last().click();
      const sobra = await una
        .locator('.rx-renglon:visible, .rx-linea, .rx-lengueta:visible')
        .evaluateAll((nodos) => nodos.filter((nodo) => nodo.scrollWidth > nodo.clientWidth + 1).length);
      expect(sobra, `a ${ancho}`).toBe(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  }
});

test('elegir otro trozo o bajar de capa no mueve lo de debajo', async ({ page }) => {
  test.setTimeout(180_000);
  await abrir(page);
  for (const una of await page.locator('es-rayosx').all()) {
    const alto = (await una.boundingBox())?.height ?? 0;
    for (const suyo of await una.locator('.rx-simbolo[role]').all()) {
      await suyo.click();
      expect((await una.boundingBox())?.height).toBeCloseTo(alto, 0);
    }
    await una.locator('[data-baja]').click();
    expect((await una.boundingBox())?.height).toBeCloseTo(alto, 0);
  }
});

test('en una página del libro el corte cabe entero, y ninguna hoja se parte', async ({ page }) => {
  // Las páginas de una pantalla grande, de un portátil, de un portátil con la ventana baja y de dos teléfonos.
  for (const [ancho, alto] of [
    [516, 676],
    [486, 552],
    [401, 432],
    [340, 675],
    [340, 500],
  ] as const) {
    await abrir(
      page,
      // Tres páginas justas: con más sitio, las columnas saldrían más anchas de lo que dicen. Y la primera figura, arriba
      // del todo, como si la página de antes se hubiera acabado.
      3 * ancho + 2 * 80,
      `<style>main { --caja-alto: ${alto}px; max-width: none !important; padding: 0 !important; margin: 0 !important; height: ${alto}px; columns: ${ancho}px; column-gap: 80px; column-fill: auto; } main > :first-child { margin-block-start: 0; }</style>`,
    );
    for (const una of await page.locator('es-rayosx').all()) {
      const trozos = await una
        .locator('.rx-fuente, .rx-fondo, .rx-pie')
        .evaluateAll((nodos) =>
          nodos.map((nodo) => ({ que: nodo.getAttribute('class'), partes: nodo.getClientRects().length })),
        );
      expect(
        trozos.filter(({ partes }) => partes !== 1),
        `a ${ancho}`,
      ).toEqual([]);
      // Las capas, la frase que las cuenta y el hilo se ven a la vez.
      const [fondo, pie] = await Promise.all(
        ['.rx-fondo', '.rx-pie'].map((cual) => una.locator(cual).boundingBox()),
      );
      expect(pie?.x, `a ${ancho}, ${(await una.locator('figure').getAttribute('data-rayosx')) ?? ''}`).toBe(
        fondo?.x,
      );
    }
  }
});

test('los últimos renglones de un código más largo que la página no echan de ella lo que se lee debajo', async ({
  page,
}) => {
  const ancho = 486;
  await abrir(
    page,
    5 * ancho + 4 * 80,
    `<style>main { --caja-alto: 480px; max-width: none !important; padding: 0 !important; margin: 0 !important; height: var(--caja-alto); columns: ${ancho}px; column-gap: 80px; column-fill: auto; } main > :first-child { margin-block-start: 0; }</style>`,
  );
  const { malas, partidos } = await page.locator('main').evaluate(async (main) => {
    const [una, ...otras] = main.querySelectorAll('es-rayosx');
    const ultima = [...(una?.querySelectorAll('.rx-fuente .rx-linea') ?? [])].at(-1);
    if (una === undefined || ultima === undefined) throw new Error('No hay figura');
    for (const otra of otras) otra.remove();
    for (let i = 0; i < 30; i += 1) ultima.after(ultima.cloneNode(true));
    const sitio = (cual: string): readonly DOMRect[] => [
      ...(una.querySelector(cual)?.getClientRects() ?? []),
    ];
    const [sueltas, enDos]: [string[], number[]] = [[], []];
    for (let alto = 480; alto <= 620; alto += 4) {
      main.style.setProperty('--caja-alto', `${String(alto)}px`);
      for (let i = 0; i < 5; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
      const [codigo, fondo, pie] = [sitio('.rx-fuente'), sitio('.rx-fondo'), sitio('.rx-pie')];
      if (codigo.length > 1) enDos.push(alto);
      if (fondo.length !== 1 || pie.length !== 1 || fondo[0]?.left !== pie[0]?.left)
        sueltas.push(`a ${String(alto)}`);
    }
    return { malas: sueltas, partidos: enDos.length };
  });
  expect(partidos).toBeGreaterThan(20);
  expect(malas).toEqual([]);
});

test('sea cual sea el alto de la página, la figura elige un corte y se queda con él', async ({ page }) => {
  test.setTimeout(120_000);
  for (const ancho of [486, 340]) {
    await abrir(
      page,
      3 * ancho + 2 * 80,
      `<style>main { max-width: none !important; padding: 0 !important; margin: 0 !important; height: var(--caja-alto); columns: ${ancho}px; column-gap: 80px; column-fill: auto; }</style>`,
    );
    const inquietas = await page.locator('main').evaluate(async (main) => {
      const cuadros = async (cuantos: number): Promise<void> => {
        for (let i = 0; i < cuantos; i += 1) await new Promise((listo) => requestAnimationFrame(listo));
      };
      const malas: string[] = [];
      for (let alto = 400; alto <= 720; alto += 4) {
        main.style.setProperty('--caja-alto', `${String(alto)}px`);
        await cuadros(4);
        const cambios = new Set<string>();
        const ojo = new MutationObserver((vistos) => {
          for (const { target } of vistos) {
            const cual = target.parentElement?.closest('[data-rayosx]')?.getAttribute('data-rayosx');
            cambios.add(`${cual ?? ''} a ${String(alto)}`);
          }
        });
        ojo.observe(main, { attributes: true, childList: true, subtree: true });
        await cuadros(5);
        ojo.disconnect();
        malas.push(...cambios);
      }
      return malas;
    });
    expect(inquietas, `en páginas de ${ancho}`).toEqual([]);
  }
});

test('tocar el código lleva a la página donde están las capas', async ({ page }) => {
  await abrir(
    page,
    340,
    `<style>main { --caja-alto: 600px; max-width: none !important; padding: 0 !important; margin: 0 !important; width: 340px; height: 600px; overflow: hidden; columns: 340px; column-gap: 80px; column-fill: auto; }</style>`,
  );
  // El libro de esta prueba solo dice a dónde le piden ir.
  await page.evaluate(() => {
    document.querySelector('main')?.setAttribute('data-libro', '');
    document.querySelector('main')?.classList.add('paginas');
  });
  const una = page.locator('es-rayosx', { has: page.locator('.rx-mesa[data-partida]') }).first();
  await una.locator('.rx-fuente').scrollIntoViewIfNeeded();
  const [frase, otro] = [
    una.locator('[data-frase]'),
    una.locator('.rx-simbolo[aria-pressed="false"]').first(),
  ];
  const antes = await frase.textContent();
  await otro.click();
  expect(await page.evaluate(() => location.hash)).toMatch(/^#capas-\d+$/u);
  await expect(frase).toHaveText(antes ?? '');
  await page.evaluate(() => document.querySelector('main')?.dispatchEvent(new Event('libro:pagina-quieta')));
  await expect(frase).not.toHaveText(antes ?? '');
});

test('una figura que se oculta y vuelve a salir mide lo mismo', async ({ page }) => {
  await abrir(page);
  const una = radiografia(page, 'dividir-entre-dos');
  await una.locator('.rx-simbolo[role]').nth(3).click();
  await page.waitForTimeout(400);
  const alto = (await una.boundingBox())?.height ?? 0;
  for (const como of ['none', '']) {
    await page.locator('main').evaluate((main, display) => (main.style.display = display), como);
    await page.waitForTimeout(150);
  }
  expect((await una.boundingBox())?.height).toBeCloseTo(alto, 0);
});

test('cambiar de ancho con las hojas levantadas o a mitad de una capa no estira la figura', async ({
  page,
}) => {
  await abrir(page);
  const una = radiografia(page, 'dividir-entre-dos');
  await una.locator('.rx-simbolo[role]').nth(3).click();
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 390, height: 844 });
  const suelta = await una.locator('.rx-tiras').evaluate((tiras) => {
    const ultima = tiras.lastElementChild;
    return ultima instanceof HTMLElement ? tiras.clientHeight - ultima.offsetTop - ultima.offsetHeight : -1;
  });
  expect(suelta).toBeGreaterThanOrEqual(0);
  expect((await una.boundingBox())?.height).toBeLessThan(2000);
  await una.locator('[data-baja]').click();
  await quieta(una, 1);
  await page.setViewportSize({ width: 900, height: 1000 });
  await quieta(una, 1);
  expect((await una.boundingBox())?.height).toBeLessThan(1400);
});

test('sin JavaScript están el corte y las capas enteras, plegadas', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const page = await contexto.newPage();
  await page.setContent(cuerpo);
  const una = radiografia(page, 'mayor-sin-saltos');
  await expect(una.locator('.rx-tira .rx-renglon').first()).toBeVisible();
  await expect(una.locator('.rx-tiro')).toBeHidden();
  const capa = una.locator('.rx-capa').first();
  await capa.locator('summary').click();
  await expect(capa.locator('.rx-renglon').last()).toBeVisible();
  await expect(capa.locator('.rx-procedencia')).toContainText('clang');
  await contexto.close();
});

test('impreso salen todas las capas enteras, aunque se estuviera leyendo una', async ({ page }) => {
  await abrir(page);
  const una = radiografia(page, 'dividir-entre-dos');
  await una.locator('[data-baja]').click();
  await page.emulateMedia({ media: 'print' });
  await expect(una.locator('.rx-tiras')).toBeVisible();
  await expect(una.locator('.rx-hojas')).toBeHidden();
  for (const linea of await una.locator('.rx-capa .rx-renglon').all()) await expect(linea).toBeVisible();
});
