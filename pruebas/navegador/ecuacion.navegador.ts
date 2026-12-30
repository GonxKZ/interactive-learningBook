/**
 * `<Ecuacion>` en Chrome: cada símbolo tiene su nombre al lado, se señala, se arrastra y mueve el resultado; y nada
 * se sale, se pisa ni cambia de sitio.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { escaparate } from '../editorial/escaparate.ts';
import { abrirConModulos } from './modulos.ts';

const RAIZ = new URL('../../', import.meta.url);
/** Los nombres puestos junto a su símbolo. Los que no tienen sitio están en la página, sin verse. */
const PUESTOS = '.ec-rotulos[data-puestos] .ec-rotulo:not([data-sin-sitio])';
const CARGAR = /\/ecuacion\/cargar\.ts$/u;

/** La hoja de KaTeX con sus letras dentro: sin ellas las medidas serían otras. */
async function hojaDeKatex(): Promise<string> {
  const hoja = await readFile(new URL('node_modules/katex/dist/katex.min.css', RAIZ), 'utf8');
  const letras = new Map<string, string>();
  for (const [, letra = ''] of hoja.matchAll(/url\(fonts\/([\w-]+\.woff2)\)/gu))
    letras.set(letra, await readFile(new URL(`node_modules/katex/dist/fonts/${letra}`, RAIZ), 'base64'));
  return hoja.replace(
    /url\(fonts\/([\w-]+\.woff2)\)/gu,
    (_, letra: string) => `url(data:font/woff2;base64,${letras.get(letra) ?? ''})`,
  );
}

test.describe.configure({ mode: 'serial' });
let cuerpo = '';
test.beforeAll(async () => {
  test.setTimeout(180_000);
  const katex = await hojaDeKatex();
  const muestra = await escaparate('/src/ui/editorial/Ecuacion.muestra.astro');
  cuerpo = `<style>@layer base, armazon, componentes; @layer componentes { ${katex} }</style>${muestra.replace(/<link\b[^>]*>/gu, '')}`;
});

/** Lo que resuelve Vite al construir, resuelto aquí a mano: dónde está cada fórmula de la muestra. */
async function abrir(pagina: Page, ancho = 480): Promise<Locator> {
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await abrirConModulos(pagina, cuerpo);
  // Detrás de `abrirConModulos`: de dos rutas que valen, Playwright usa la última. Las fórmulas se piden al acercarse.
  await pagina.route(/libro\.prueba\/(?:contenido|pruebas)\//u, async (peticion) => {
    const { pathname } = new URL(peticion.request().url());
    const fuente = await readFile(new URL(pathname.slice(1), RAIZ), 'utf8');
    await peticion.fulfill({ contentType: 'text/javascript', body: stripTypeScriptTypes(fuente) });
  });
  await pagina.route(CARGAR, (peticion) =>
    peticion.fulfill({
      contentType: 'text/javascript',
      body: `import { ecuacionesDePrueba } from '/pruebas/editorial/ecuaciones.ts';
        export const cargarEcuacion = async (id) => ecuacionesDePrueba.find((una) => una.id === id) ?? null;`,
    }),
  );
  await expect(pagina.locator(PUESTOS).first()).toBeVisible();
  return pagina.locator('ed-ecuacion');
}
const simbolo = (figura: Locator, id: string) => figura.locator(`.ec-formula [data-simbolo="${id}"]`).first();
const dicho = (figura: Locator) => figura.locator('.ec-dicho [data-luz]');
const salida = (figura: Locator) => figura.locator('[data-salida]');

test('señalar un símbolo lo enciende en todas partes y dice qué es', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  await simbolo(figura, 'f').hover();
  await expect(dicho(figura)).toContainText('parte que se reparte, que se lee «efe».');
  await expect(figura.locator('.ec-formula [data-simbolo="f"][data-luz]')).toHaveCount(2);
  await expect(figura.locator('.ec-rotulo[data-luz]')).toHaveText('parte que se reparte');
  await expect(figura.locator('[data-lee]')).toBeHidden();
  await page.mouse.move(0, 0);
  await expect(dicho(figura)).toHaveCount(0);
  await expect(figura.locator('[data-lee]')).toBeVisible();
});

test('se tira de un símbolo de la fórmula y se mueve el resultado', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  await expect(salida(figura)).toHaveText('5');
  const caja = await simbolo(figura, 'n').boundingBox();
  if (caja === null) throw new Error('No se ve la n');
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await expect(dicho(figura)).toContainText('procesadores');
  await page.mouse.down();
  await page.mouse.move(caja.x + 600, caja.y, { steps: 4 });
  await page.mouse.up();
  // Con 1024 procesadores y una décima parte sin repartir no se llega ni a diez veces.
  await expect(salida(figura)).toHaveText(/^9,91/u);
  await expect(figura.locator('.ec-numeros [data-vale="n"] .ec-vale')).toHaveText('1024');
});

test('con el teclado se mueve una tira y se oye su valor', async ({ page }) => {
  const figura = (await abrir(page)).nth(1);
  const mando = figura.getByRole('slider', { name: 'aciertos' });
  await mando.focus();
  await expect(dicho(figura)).toContainText('aciertos');
  await page.keyboard.press('End');
  await expect(mando).toHaveAttribute('aria-valuetext', '1');
  await expect(salida(figura)).toHaveText('4\u00a0ciclos');
  await expect(figura.locator('.ec-tira[data-luz]')).toHaveCount(1);
});

test('la flecha mueve un paso del símbolo: de 126 se pasa por el 127', async ({ page }) => {
  const figura = (await abrir(page)).filter({
    has: page.locator('[data-ecuacion="ec-prueba-signo-y-exponente"]'),
  });
  const mando = figura.locator('input[data-mando="e"]');
  await mando.focus();
  await expect(dicho(figura)).toBeVisible();
  for (const valor of ['128', '127', '126']) {
    await page.keyboard.press('ArrowLeft');
    await expect(mando).toHaveAttribute('aria-valuetext', valor);
  }
  await page.keyboard.press('PageUp');
  await expect(mando).toHaveAttribute('aria-valuetext', '151');
});

test('la señal cae donde está el dedo, también si la tira va por órdenes de magnitud', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  const regla = figura.locator('.ec-regla').filter({ has: page.locator('input[data-mando="n"]') });
  await regla.scrollIntoViewIfNeeded();
  await regla.hover();
  await expect(dicho(figura)).toContainText('procesadores');
  const caja = await regla.boundingBox();
  if (caja === null) throw new Error('No se ve la tira');
  // La mitad del camino entre 1 y 1024 es 32, y no 512.
  await page.mouse.click(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await expect(regla.locator('input')).toHaveAttribute('aria-valuetext', '32');
  const senal = await regla.evaluate((una) => parseFloat(getComputedStyle(una, '::before').left));
  expect(Math.abs(senal - caja.width / 2)).toBeLessThan(2);
  await expect(regla.locator('input')).toBeFocused();
});

test('lo que se tira antes de que llegue la cuenta no se pierde, y el libro no pasa la hoja', async ({
  page,
}) => {
  const figura = (await abrir(page)).nth(0);
  let llega: () => void = () => undefined;
  const espera = new Promise<void>((resuelve) => {
    llega = resuelve;
  });
  await page.route(CARGAR, async (peticion) => {
    await espera;
    await peticion.fallback();
  });
  await page.evaluate(() => {
    document.addEventListener('pointerdown', ({ defaultPrevented }) => {
      document.body.dataset['cogido'] = String(defaultPrevented);
    });
  });
  const caja = await simbolo(figura, 'n').boundingBox();
  if (caja === null) throw new Error('No se ve la n');
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
  await page.mouse.down();
  await page.mouse.move(caja.x + 600, caja.y, { steps: 3 });
  await expect(page.locator('body')).toHaveAttribute('data-cogido', 'true');
  await expect(salida(figura)).toHaveText('5');
  llega();
  await expect(salida(figura)).toHaveText(/^9,91/u);
  // El dedo sigue abajo, y sigue tirando.
  await page.mouse.move(caja.x + caja.width / 2, caja.y, { steps: 3 });
  await expect(salida(figura)).toHaveText('5');
  await page.mouse.up();
});

test('en papel no hay nombres puestos con el ancho de la pantalla', async ({ page }) => {
  const figura = (await abrir(page, 1024)).nth(0);
  await expect(figura.locator('.ec-rotulo').first()).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  await expect(figura.locator('.ec-rotulo').first()).toBeHidden();
  await expect(figura.locator('.ec-nombre').first()).toBeVisible();
  await expect(figura.locator('.ec-pie').first()).toBeHidden();
  const [lamina, formula] = await Promise.all([
    figura.locator('.ec-lamina').boundingBox(),
    figura.locator('.ec-formula').boundingBox(),
  ]);
  expect((formula?.y ?? 0) - (lamina?.y ?? 0)).toBeLessThan(2);
});

test('si la cuenta no llega, la fórmula se queda como en papel y explica sus símbolos', async ({ page }) => {
  const figura = (await abrir(page)).nth(0);
  await page.route(CARGAR, (peticion) => peticion.abort());
  await simbolo(figura, 'f').hover();
  await expect(figura.getByRole('slider')).toHaveCount(0);
  await expect(figura.getByText('Qué parte del tiempo se podría hacer a la vez.')).toBeVisible();
});

test('en todos los anchos cada símbolo tiene su nombre, y nada se sale ni se pisa', async ({ page }) => {
  test.setTimeout(120_000);
  for (const ancho of [320, 390, 480, 768, 1024, 1440, 1920]) {
    await abrir(page, ancho);
    await page.evaluate(() => document.fonts.ready);
    const fallos = await page.evaluate((puestos) => {
      const malos: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth) malos.push('la página se desborda');
      for (const figura of document.querySelectorAll('.ec')) {
        const id = figura.getAttribute('data-ecuacion') ?? '';
        const hoja = figura.getBoundingClientRect();
        const rotulos = [...figura.querySelectorAll(puestos)];
        const sueltos = figura.querySelectorAll('.ec-tira[data-suelto]').length;
        if (sueltos > 0 || rotulos.length !== figura.querySelectorAll('[data-nombre]').length)
          malos.push(`${id}: faltan nombres`);
        // Una línea de dos píxeles junto a un nombre se lee como un apóstrofo.
        for (const linea of figura.querySelectorAll('.ec-linea'))
          if (linea.getBoundingClientRect().height < 5) malos.push(`${id}: hay una línea que es un punto`);
        const cajas = [
          ...rotulos,
          ...figura.querySelectorAll('.ec-formula .katex-base, .ec-numeros .katex-base'),
        ].map((pieza) => ({ que: pieza.textContent, caja: pieza.getBoundingClientRect() }));
        cajas.forEach(({ que, caja }, uno) => {
          if (caja.left < hoja.left - 1 || caja.right > hoja.right + 1) malos.push(`${id}: se sale «${que}»`);
          for (const otra of cajas.slice(uno + 1)) {
            const x = Math.min(caja.right, otra.caja.right) - Math.max(caja.left, otra.caja.left);
            const y = Math.min(caja.bottom, otra.caja.bottom) - Math.max(caja.top, otra.caja.top);
            if (x > 1 && y > 1 && uno < rotulos.length) malos.push(`${id}: «${que}» pisa «${otra.que}»`);
          }
        });
      }
      return malos;
    }, PUESTOS);
    expect(fallos, `a ${ancho} px`).toEqual([]);
  }
});

test('compuesta en páginas, ninguna pieza se parte y los nombres siguen junto a su fórmula', async ({
  page,
}) => {
  await abrir(page, 1440);
  for (const alto of [520, 600, 680]) {
    await page.evaluate((altura) => {
      const hoja = document.querySelector<HTMLElement>('.muestra-editorial');
      if (hoja === null) throw new Error('No está la muestra');
      hoja.style.cssText = `position: absolute; inset: 0 auto auto 0; width: 1380px; max-width: none; height: ${altura}px; columns: 3 420px; column-gap: 60px; column-fill: auto;`;
    }, alto);
    const fallos = () =>
      page.evaluate((puestos) => {
        const partidas = [...document.querySelectorAll('.ec-lamina, .ec-tira, .ec-resultado, .ec-caso')]
          .filter((pieza) => pieza.getClientRects().length > 1)
          .map((pieza) => `se parte ${pieza.className}`);
        // La señal es un poco más alta que su regla. Si no cupiera en la tira, al abrir página asomaría en la anterior.
        const asoman = [...document.querySelectorAll('.ec-tira')].flatMap((tira) => {
          const regla = tira.querySelector('.ec-regla');
          if (regla === null) return ['una tira no tiene regla'];
          const senal = parseFloat(getComputedStyle(regla, '::before').top);
          const hueco = regla.getBoundingClientRect().top - tira.getBoundingClientRect().top;
          return hueco + senal < 0 ? ['la señal asoma de su tira'] : [];
        });
        const lejos = [...document.querySelectorAll('.ec-lamina')].flatMap((lamina) => {
          const { left, right, top, bottom } = lamina.getBoundingClientRect();
          return [...lamina.querySelectorAll(puestos)]
            .filter((rotulo) => {
              const caja = rotulo.getBoundingClientRect();
              // Los de arriba asoman dos píxeles en cualquier sitio: ahí empieza su línea.
              return (
                caja.left < left - 1 ||
                caja.right > right + 1 ||
                caja.top < top - 3 ||
                caja.bottom > bottom + 1
              );
            })
            .map((rotulo) => `«${rotulo.textContent}» está fuera de su fórmula`);
        });
        return [...partidas, ...asoman, ...lejos];
      }, PUESTOS);
    await expect.poll(fallos, `con páginas de ${alto} px`).toEqual([]);
  }
  // En una página que no es la primera también se tira de un símbolo.
  const ultima = page.locator('ed-ecuacion').last();
  await ultima.getByRole('slider').first().focus();
  const antes = await salida(ultima).textContent();
  await page.keyboard.press('End');
  await expect(salida(ultima)).not.toHaveText(antes ?? '');
});

test('mover un símbolo de punta a punta no cambia nada de sitio', async ({ page }) => {
  test.setTimeout(120_000);
  /** Dónde está cada parte, cuánto mide la letra de los números y cuántos trozos se salen de la hoja. */
  const medir = (figura: Locator) =>
    figura.evaluate((una) => {
      const hoja = una.getBoundingClientRect();
      const partes = una.querySelectorAll(
        '.ec-cuenta, .ec-dicho, .ec-tira, .ec-resultado, .ec-letra-pequena',
      );
      const cuenta = una.querySelector('.ec-numeros');
      return {
        sitios: [...partes].map((parte) => Math.round(parte.getBoundingClientRect().top - hoja.top)),
        letra: cuenta === null ? 0 : parseFloat(getComputedStyle(cuenta).fontSize),
        fuera: [...una.querySelectorAll('.ec-numeros .katex-base, .ec-valor > *')].filter((trozo) => {
          const { left, right } = trozo.getBoundingClientRect();
          return left < hoja.left - 1 || right > hoja.right + 1;
        }).length,
        sobra: document.documentElement.scrollWidth - innerWidth,
      };
    });
  for (const ancho of [320, 480]) {
    const figuras = await abrir(page, ancho);
    for (const figura of await figuras.all()) {
      await figura.getByRole('slider').first().focus();
      await expect(dicho(figura)).toBeVisible();
      const antes = await medir(figura);
      expect(antes).toMatchObject({ fuera: 0, sobra: 0 });
      expect(antes.letra).toBeGreaterThanOrEqual(12);
      for (const mando of await figura.getByRole('slider').all()) {
        await mando.focus();
        for (const tecla of ['Home', 'End']) {
          await page.keyboard.press(tecla);
          expect(await medir(figura), `${(await mando.getAttribute('aria-label')) ?? ''}, ${tecla}`).toEqual(
            antes,
          );
        }
      }
    }
  }
});

test('sin fallos de accesibilidad, en los dos temas', async ({ page }) => {
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    const figuras = await abrir(page);
    await figuras.nth(0).getByRole('slider').first().focus();
    await expect(dicho(figuras.nth(0))).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .disableRules(['html-has-lang', 'page-has-heading-one'])
      .analyze();
    expect(violations).toEqual([]);
  }
});

test('sin JavaScript y en papel se lee todo, y no hay nada que parezca que se mueve', async ({ browser }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false });
  const pagina = await contexto.newPage();
  await pagina.setContent(cuerpo);
  for (const medio of ['screen', 'print'] as const) {
    await pagina.emulateMedia({ media: medio });
    const figura = pagina.locator('ed-ecuacion').nth(0);
    await expect(figura.getByText('Entre cuántos se reparte esa parte.')).toBeVisible();
    await expect(figura.getByText('0,1 + 0,1 = 0,2')).toBeVisible();
    await expect(figura.locator('.ec-regla').first()).toBeHidden();
  }
  await contexto.close();
});
