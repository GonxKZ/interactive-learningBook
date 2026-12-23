/**
 * `<anatomia-viva>` en Chrome de verdad: la lámina completa (`lam-linea-de-cache`) en los seis anchos
 * y los dos temas, con ratón, teclado, hilos, «si faltara», canal de
 * lectura, sin JavaScript, en papel, y sobre código y una tabla HTML además de SVG.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { componerLamina } from '#ui/anatomia/componer-lamina.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { CrearDibujante } from '#ui/anatomia/dibujante.ts';
import { LaminaViva } from '#ui/anatomia/LaminaViva.tsx';
import laminaCache from '../../contenido/laminas/lam-linea-de-cache/lamina.ts';
import DibujoCache from '../../contenido/laminas/lam-linea-de-cache/dibujo.tsx';
import { abrirConModulos } from './modulos.ts';
import type { CanalDeLectura, SucesoDeLectura } from '#aplicacion/lectura/lectura-actual.ts';

declare global {
  interface Window {
    __canal?: CanalDeLectura;
    __sucesos?: SucesoDeLectura[];
    __crearLienzo?: CrearDibujante;
  }
}

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const leer = (ruta: string): Promise<string> => readFile(join(RAIZ, ruta), 'utf8');

/** La lámina publicada, y en la L1 un caso con su recorrido y otro sin él. */
const conCasos: Lamina = {
  ...laminaCache,
  piezas: laminaCache.piezas.map((pieza) =>
    pieza.id === 'l1d'
      ? {
          ...pieza,
          casos: [
            { cuando: 'La línea ya está', pasa: 'Se lee sin salir del núcleo.', recorrido: 'acierto' },
            { cuando: 'No cabe otra', pasa: 'Sale una.' },
          ],
        }
      : pieza,
  ),
};

const { compuesta } = componerLamina(conCasos, createElement(DibujoCache), [conCasos]);
const htmlDeLamina = renderToStaticMarkup(
  createElement(LaminaViva, {
    compuesta,
    modo: 'pagina',
    raiz: '/',
    ajenas: new Map(),
    obras: new Map(),
  }),
);
const legibilidad = compuesta.estampa?.estilos ?? '';

async function cuerpoDeLamina(conScript = true): Promise<string> {
  const [tokens, dibujo, lamina] = await Promise.all([
    leer('src/ui/estilo/tokens.css'),
    leer('src/ui/dibujo/dibujo.css'),
    leer('src/ui/anatomia/lamina.css'),
  ]);
  const script = conScript
    ? `<script type="module">
        import '#ui/anatomia/anatomia-viva.ts';
        import { canal } from '#ui/armazon/canal.ts';
        import { crearLienzo } from '/src/ui/anatomia/_pruebas/lienzo.ts';
        window.__canal = canal;
        window.__crearLienzo = crearLienzo;
        window.__sucesos = [];
        canal.escuchar((_, suceso) => window.__sucesos.push(suceso));
      </script>`
    : '';
  return `<style>${tokens}\n${dibujo}\n${lamina}\n${legibilidad}
    body { margin: 0; padding: 1rem; background: var(--papel); color: var(--tinta); }
  </style>
  <main>
    <anatomia-viva data-lamina="${laminaCache.id}" data-modo="pagina">
      ${htmlDeLamina}
    </anatomia-viva>
  </main>${script}`;
}

async function abrirLamina(page: Page, conScript = true): Promise<void> {
  await abrirConModulos(page, await cuerpoDeLamina(conScript));
  if (conScript) await page.waitForSelector('.lamina[data-viva]');
}

/** Elige una pieza desde la lista que lee un lector de pantalla, que en pantalla no se ve. */
async function elegir(page: Page, pieza: string): Promise<void> {
  await page.locator(`.ficha[data-pieza="${pieza}"] .ficha__titulo`).dispatchEvent('click');
  // La página se desplaza al fotograma siguiente para enseñar la pieza.
  await page.evaluate(
    () => new Promise((listo) => requestAnimationFrame(() => requestAnimationFrame(listo))),
  );
}

test('clic en pieza, ficha, vínculos, abrir vista, volver y ancla en URL', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);

  await page
    .locator('svg.dibujo [data-pieza="l1d"] > .forma--de-pieza')
    .first()
    .click({ position: { x: 20, y: 20 } });
  await expect(page.locator('.lamina')).toHaveAttribute('data-con-ficha', '');
  await expect(page.locator('.ficha[data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
  await expect(page.locator('svg.dibujo .vinculo[data-encendida]')).toHaveCount(1);
  expect(page.url()).toMatch(/#l1d$/u);

  // Entrar en la pieza acerca el dibujo; el camino escrito encima del texto lleva de vuelta.
  await page.locator('.ficha[data-pieza="l1d"] [data-mando="abrir"]').click();
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toHaveAttribute('data-abierta', '');
  await elegir(page, 'conjunto');
  await page.locator('.ficha[data-pieza="conjunto"] .ficha__camino [data-ir="l1d"]').click();
  await expect(page.locator('.ficha[data-pieza="l1d"]')).toBeVisible();
  await page.locator('.ficha[data-pieza="l1d"] [data-mando="todo"]').click();
  await expect(page.locator('svg.dibujo [data-abierta]')).toHaveCount(0);
  await expect(page.locator('.lamina')).not.toHaveAttribute('data-con-ficha', '');
});

test('solo se escribe lo de la pieza que se toca, y el resto sigue para un lector de pantalla', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  const visibles = (): Promise<number> =>
    page.locator('.ficha').evaluateAll((fichas) => fichas.filter((una) => una.clientWidth > 1).length);
  expect(await visibles()).toBe(0);
  await elegir(page, 'l1d');
  expect(await visibles()).toBe(1);
  await expect(page.locator('.ficha')).toHaveCount(9);
  await expect(page.locator('.ficha:not([data-elegida]) :is(a, button)[tabindex="0"]')).toHaveCount(0);
  await expect(page.locator('.ficha[data-elegida] :is(a, button)[tabindex="-1"]')).toHaveCount(0);
});

test('tocar fuera cierra lo que se lee y, otra vez, sale de la pieza', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  await elegir(page, 'conjunto');
  const fuera = await page.locator('svg.dibujo').boundingBox();
  if (fuera === null) throw new Error('No hay dibujo');
  const tocarFuera = (): Promise<void> => page.mouse.click(fuera.x + 6, fuera.y + 6);
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toHaveAttribute('data-abierta', '');
  await tocarFuera();
  await expect(page.locator('.lamina')).not.toHaveAttribute('data-con-ficha', '');
  await tocarFuera();
  await expect(page.locator('svg.dibujo [data-abierta]')).toHaveCount(0);
});

test('teclado completo: flechas, Enter para elegir y abrir sin perder foco, Escape para cerrar y salir', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);

  const primera = page.locator('svg.dibujo [data-pieza][tabindex="0"]').first();
  await primera.focus();
  await expect(primera).toHaveAttribute('data-pieza', 'direccion');

  await page.keyboard.press('ArrowDown');
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.locator('.ficha[data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');

  // Segundo Enter abre l1d y mueve el foco a su primera parte visible (conjunto).
  await page.keyboard.press('Enter');
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toHaveAttribute('data-abierta', '');
  await expect(page.locator('svg.dibujo [data-pieza="conjunto"]')).toBeFocused();

  // Primer Escape cierra la ficha; segundo Escape sale de la vista abierta.
  await page.keyboard.press('Escape');
  await expect(page.locator('.lamina')).not.toHaveAttribute('data-con-ficha', '');
  await page.keyboard.press('Escape');
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).not.toHaveAttribute('data-abierta', '');
});

test('«Si faltara» apaga en cadena, lo explica, y todo vuelve a su sitio', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);

  await page
    .locator('svg.dibujo [data-pieza="l1d"] > .forma--de-pieza')
    .first()
    .click({ position: { x: 20, y: 20 } });
  await page.locator('.ficha[data-pieza="l1d"] [data-mando="quitar"]').click();

  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toHaveAttribute('data-quitada', '');
  for (const parte of ['conjunto', 'via', 'microetiqueta', 'datos']) {
    await expect(page.locator(`svg.dibujo [data-pieza="${parte}"]`)).toHaveAttribute('data-caida', '');
  }
  await expect(page.locator('.ficha[data-pieza="l1d"] .ficha__consecuencia')).toContainText('Conjunto');
  await expect(page.locator('.lamina__estado')).toContainText('Sin «Caché L1 de datos» cae también');

  await page.locator('[data-mando="reponer"]').click();
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).not.toHaveAttribute('data-quitada', '');
  await expect(page.locator('svg.dibujo [data-pieza="datos"]')).not.toHaveAttribute('data-caida', '');
});

test('un hilo se sigue tocando sus números o con las flechas', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  const hilo = page.locator('.hilo[data-recorrido="acierto"]');
  await expect(hilo.locator('.hilo__texto:visible')).toHaveCount(0);

  await hilo.locator('.hilo__numero').nth(3).click();
  await expect(hilo.locator('.hilo__texto:visible')).toHaveText('Una coincide: se lee solo esa vía.');
  await expect(page.locator('.ficha[data-pieza="via"]')).toHaveAttribute('data-elegida', '');
  await expect(page.locator('svg.dibujo [data-pieza="conjunto"]')).toHaveAttribute('data-abierta', '');
  await expect(page.locator('.lamina__estado span')).toHaveText('Una coincide: se lee solo esa vía.');

  await page.keyboard.press('ArrowRight');
  await expect(hilo.locator('.hilo__numero').nth(4)).toBeFocused();
  await expect(hilo.locator('.hilo__numero').nth(4)).toHaveAttribute('aria-current', 'step');
  await expect(page.locator('.ficha[data-pieza="desplazamiento"]')).toHaveAttribute('data-elegida', '');

  // Tocar la parada en la que se está es soltar el hilo.
  await hilo.locator('.hilo__numero').nth(4).click();
  await expect(page.locator('.hilo [aria-current]')).toHaveCount(0);
  await expect(hilo.locator('.hilo__texto:visible')).toHaveCount(0);
});

/** Toca el caso y mira que su recorrido empieza por el principio, con el foco en su primer número. */
async function seVeOcurrir(page: Page, tocar: (caso: Locator) => Promise<void>): Promise<void> {
  await abrirLamina(page);
  const ficha = page.locator('.ficha[data-pieza="l1d"]');
  const [hilo, numeros] = [
    page.locator('.hilo[data-recorrido="acierto"]'),
    page.locator('.hilo [aria-current]'),
  ];
  await elegir(page, 'l1d');
  await expect(ficha.locator('.caso button')).toHaveCount(1);
  await tocar(ficha.getByRole('button', { name: 'La línea ya está' }));

  const primero = hilo.locator('.hilo__numero').first();
  await expect(primero).toHaveAttribute('aria-current', 'step');
  await expect(numeros).toHaveCount(1);
  await expect(primero).toBeFocused();
  await expect(primero).toBeInViewport();
  await expect(hilo.locator('.hilo__texto:visible')).toContainText('Una instrucción pide 8 bytes.');
  await expect(page.locator('.ficha[data-pieza="direccion"]')).toHaveAttribute('data-elegida', '');

  await page.keyboard.press('ArrowRight');
  await expect(hilo.locator('.hilo__numero').nth(1)).toHaveAttribute('aria-current', 'step');

  // A mitad de camino, tocarlo otra vez lo cuenta desde el principio.
  await elegir(page, 'l1d');
  await tocar(ficha.getByRole('button', { name: 'La línea ya está' }));
  await expect(primero).toHaveAttribute('aria-current', 'step');
}

test('un caso se ve ocurrir al tocarlo con el ratón', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seVeOcurrir(page, (caso) => caso.click());
});

test('lo que se toca se cuenta al resto del libro, y al revés', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  await elegir(page, 'l1d');

  const emitido = await page.evaluate(
    () =>
      window.__sucesos?.some(
        (suceso) => suceso.tipo === 'abrir' && suceso.elemento === 'pieza:lam-linea-de-cache#l1d',
      ) ?? false,
  );
  expect(emitido).toBe(true);

  await page.evaluate(() => {
    window.__canal?.enviar({ tipo: 'abrir', elemento: 'pieza:lam-linea-de-cache#l2' });
  });
  await expect(page.locator('.ficha[data-pieza="l2"]')).toHaveAttribute('data-elegida', '');
});

test('en un móvil se ven a la vez la pieza y el principio de su texto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirLamina(page);
  await page
    .locator('svg.dibujo [data-pieza="l1d"] > .forma--de-pieza')
    .first()
    .click({ position: { x: 20, y: 20 } });
  const altos = (): Promise<readonly number[]> =>
    page.evaluate(() =>
      ['svg.dibujo [data-pieza="l1d"]', '.ficha[data-elegida] .ficha__que-es'].map(
        (selector) => document.querySelector(selector)?.getBoundingClientRect().top ?? -1,
      ),
    );
  await expect.poll(async () => (await altos()).every((alto) => alto >= 0 && alto < 844)).toBe(true);
});

test('sin JavaScript y en papel se lee entera', async ({ browser }) => {
  const contexto = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1024, height: 900 },
  });
  const pagina = await contexto.newPage();
  await abrirLamina(pagina, false);
  await expect(pagina.locator('.lamina')).not.toHaveAttribute('data-viva', '');
  await expect(pagina.locator('.ficha .ficha__cuerpo')).toHaveCount(9);
  await expect(pagina.locator('.ficha[data-pieza="microetiqueta"] .ficha__que-es')).toBeVisible();
  // Un caso que se puede tocar se lee como los demás: ni subrayado ni caja.
  const caso = pagina.locator('.caso button');
  const seLeeComoTexto = async (): Promise<void> => {
    await expect(caso).toBeVisible();
    await expect(caso).toHaveCSS('text-decoration-line', 'none');
    await expect(caso).toHaveCSS('border-top-width', '0px');
  };
  await seLeeComoTexto();

  await pagina.emulateMedia({ media: 'print' });
  await seLeeComoTexto();
  await expect(pagina.locator('.hilo__texto').first()).toBeVisible();
  await expect(pagina.locator('svg.dibujo')).toBeVisible();
  await contexto.close();
});

test('el mismo controlador <anatomia-viva> funciona sobre código coloreado y sobre una tabla', async ({
  page,
}) => {
  const [tokens, lamina] = await Promise.all([
    leer('src/ui/estilo/tokens.css'),
    leer('src/ui/anatomia/lamina.css'),
  ]);
  const plantilla = (id: string, dibujoHtml: string): string => `
    <anatomia-viva data-lamina="${id}" data-modo="incrustada">
      <figure class="lamina" data-lamina="${id}">
        <div class="lamina__plancha">
          <div class="lamina__dibujo">${dibujoHtml}</div>
          <p class="lamina__estado"><span aria-live="polite"></span> <button type="button" data-mando="reponer" hidden>Devolver</button></p>
        </div>
          <ol class="lamina__piezas">
            <li class="ficha" data-pieza="tipo" data-padre="" data-numero="1">
              <h3 class="ficha__titulo"><span class="ficha__numero">1</span> <span class="ficha__nombre">Tipo base</span></h3>
              <div class="ficha__cuerpo">
                <p class="ficha__que-es">El tipo al que apunta.</p>
                <p class="ficha__por-que">Sin él no hay tamaño de paso.</p>
                <ul><li class="vinculo-en-ficha" data-relacion="0" data-tipo="necesita" data-desde="nombre" data-hacia="tipo"><span class="vinculo-en-ficha__explicacion">El nombre necesita el tipo.</span></li></ul>
                <button type="button" data-mando="quitar" data-pieza-del-mando="tipo">Si faltara.</button>
                <p class="ficha__consecuencia" hidden></p>
                <span class="ficha__clase" data-categoria="norma">Norma</span>
              </div>
            </li>
            <li class="ficha" data-pieza="nombre" data-padre="" data-numero="2">
              <h3 class="ficha__titulo"><span class="ficha__numero">2</span> <span class="ficha__nombre">Identificador</span></h3>
              <div class="ficha__cuerpo">
                <p class="ficha__que-es">El nombre de la variable.</p>
                <p class="ficha__por-que">Permite referirse al objeto.</p>
                <button type="button" data-mando="quitar" data-pieza-del-mando="nombre">Si faltara.</button>
                <p class="ficha__consecuencia" hidden></p>
                <span class="ficha__clase" data-categoria="norma">Norma</span>
              </div>
            </li>
          </ol>
      </figure>
    </anatomia-viva>`;

  const codigoHtml = `<pre><code><span data-pieza="tipo">int</span> *<span data-pieza="nombre">p</span>;</code></pre>`;
  const tablaHtml = `<table><tbody><tr><td data-pieza="tipo">int</td><td data-pieza="nombre">p</td></tr></tbody></table>`;

  await abrirConModulos(
    page,
    `<style>${tokens}\n${lamina}</style>
    ${plantilla('dis-codigo', codigoHtml)}
    ${plantilla('dis-tabla', tablaHtml)}
    <script type="module">import '#ui/anatomia/anatomia-viva.ts';</script>`,
  );
  await page.waitForSelector('[data-lamina="dis-codigo"] .lamina[data-viva]');
  await page.waitForSelector('[data-lamina="dis-tabla"] .lamina[data-viva]');

  for (const id of ['dis-codigo', 'dis-tabla']) {
    const raiz = page.locator(`anatomia-viva[data-lamina="${id}"]`);
    await raiz.locator('.lamina__dibujo [data-pieza="tipo"]').click();
    await expect(raiz.locator('.ficha[data-pieza="tipo"]')).toHaveAttribute('data-elegida', '');
    await expect(raiz.locator('.lamina__dibujo [data-pieza="nombre"]')).toHaveAttribute('data-vecina', '');
    await raiz.locator('.ficha[data-pieza="tipo"] [data-mando="quitar"]').click();
    await expect(raiz.locator('.lamina__dibujo [data-pieza="tipo"]')).toHaveAttribute('data-quitada', '');
    await expect(raiz.locator('.lamina__dibujo [data-pieza="nombre"]')).toHaveAttribute('data-caida', '');
    await expect(raiz.locator('.lamina__estado')).toContainText('Identificador');
  }
});

/** Elige la L2 y da un punto junto a una de sus líneas, cuando ya ha terminado de colocarse. */
async function juntoAUnVinculo(page: Page): Promise<readonly [number, number]> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  await elegir(page, 'l2');
  const linea = page.locator('svg.dibujo .vinculo[data-encendida] .vinculo__linea').first();
  await linea.scrollIntoViewIfNeeded();
  const caja = await linea.boundingBox();
  if (caja === null) throw new Error('No se ve ningún vínculo');
  // Al lado de la línea, no encima: en dos píxeles no se acierta.
  return [caja.x + caja.width / 2 + 5, caja.y + caja.height * 0.25];
}

async function cuentaQueUne(page: Page): Promise<void> {
  await expect(page.locator('svg.dibujo .vinculo[data-tocada]')).toHaveCount(1);
  await expect(page.locator('.lamina__estado')).toContainText('entrega datos a «Caché L1 de datos»');
  await expect(page.locator('.ficha[data-pieza="l2"] .vinculo-en-ficha[data-tocada]')).toHaveCount(1);
}

test('con el ratón, señalar un vínculo cuenta qué une y el clic lleva al otro lado', async ({ page }) => {
  const punto = await juntoAUnVinculo(page);
  await page.mouse.move(...punto);
  await cuentaQueUne(page);
  await page.mouse.click(...punto);
  await expect(page.locator('.ficha[data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('un caso se ve ocurrir al tocarlo', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await seVeOcurrir(page, (caso) => caso.tap());
  });

  test('el primer toque en un vínculo cuenta qué une y el segundo lleva al otro lado', async ({ page }) => {
    const punto = await juntoAUnVinculo(page);
    await page.touchscreen.tap(...punto);
    await cuentaQueUne(page);
    await page.touchscreen.tap(...punto);
    await expect(page.locator('.ficha[data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
  });
});

test('señalar una relación en la ficha enciende su línea', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  await elegir(page, 'l2');
  await page.locator('.ficha[data-pieza="l2"] .vinculo-en-ficha').first().hover();
  await expect(page.locator('svg.dibujo .vinculo[data-tocada]')).toHaveCount(1);
  await page.locator('.lamina__titulo').hover();
  await expect(page.locator('svg.dibujo .vinculo[data-tocada]')).toHaveCount(0);
});

test.describe('con un lienzo que releva al dibujo de la página', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await abrirLamina(page);
  });

  const relevar = (page: Page): Promise<void> =>
    page.evaluate(async () => {
      const crear = window.__crearLienzo;
      if (crear !== undefined) await document.querySelector('anatomia-viva')?.usar(crear);
    });

  test('el lector no pierde lo que tenía delante, y al imprimir vuelve la estampa', async ({ page }) => {
    await elegir(page, 'l1d');
    await page.locator('.ficha[data-pieza="l1d"] [data-mando="abrir"]').click();
    await relevar(page);
    await expect(page.locator('.ficha[data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
    await expect(page.locator('.lamina__toque button')).toHaveCount(1);
    await expect(page.locator('.lamina__toque button')).toHaveAttribute('aria-label', '5. Conjunto');
    await expect(page.locator('svg.dibujo')).toBeHidden();
    await expect(page.locator('svg.dibujo [tabindex]')).toHaveCount(0);

    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('svg.dibujo')).toBeVisible();
    await expect(page.locator('.lamina__dibujo canvas')).toBeHidden();
  });

  test('se recorre con el teclado y se toca con el ratón, igual que un SVG', async ({ page }) => {
    await relevar(page);
    await page.locator('.lamina__toque [data-toca="direccion"]').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-toca="l1d"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-toca="conjunto"]')).toBeFocused();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-toca="l1d"]')).toBeFocused();

    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-toca="l2"]')).toBeFocused();
    const l2 = await page.locator('[data-toca="l2"]').boundingBox();
    if (l2 === null) throw new Error('La L2 no tiene botón');
    await page.mouse.click(l2.x + l2.width / 2, l2.y + l2.height / 2);
    await expect(page.locator('.ficha[data-pieza="l2"]')).toHaveAttribute('data-elegida', '');
  });

  test('acercarse con la rueda entra en la pieza y deja abierta la ficha que se lee', async ({ page }) => {
    await relevar(page);
    await elegir(page, 'l2');
    const l1d = await page.locator('[data-toca="l1d"]').boundingBox();
    if (l1d === null) throw new Error('La L1 no tiene botón');
    await page.mouse.move(l1d.x + l1d.width / 2, l1d.y + l1d.height / 2);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -60);
    await page.keyboard.up('Control');
    // Lo que ahora se puede tocar está dentro de la L1.
    await expect(page.locator('[data-toca="l1d"]')).toHaveCount(0);
    await expect(page.locator('[data-toca="datos"]')).toHaveCount(1);
    await expect(page.locator('.ficha[data-pieza="l2"]')).toHaveAttribute('data-elegida', '');
  });

  test('si el lienzo falla al nacer, la lámina sigue funcionando con su SVG', async ({ page }) => {
    const fallos: string[] = [];
    page.on('pageerror', (error) => fallos.push(error.message));
    await page.evaluate(async () => {
      await document.querySelector('anatomia-viva')?.usar(() => {
        throw new Error('Sin WebGL');
      });
    });
    expect(fallos).toEqual(['Sin WebGL']);
    await elegir(page, 'l1d');
    await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
  });
});

test('en un móvil, al entrar en una pieza ancha no quedan nombres cortados por el borde', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 900 });
  await abrirLamina(page);
  await elegir(page, 'conjunto');
  await page.locator('.ficha[data-pieza="conjunto"] [data-mando="abrir"]').click();
  const cortados = (): Promise<readonly string[]> =>
    page.evaluate(() => {
      const sitio = document.querySelector('.lamina__dibujo');
      if (sitio === null || sitio.scrollLeft === 0) return ['El dibujo no se ha deslizado'];
      const borde = sitio.getBoundingClientRect().left + sitio.clientLeft;
      return [...sitio.querySelectorAll('.rotulo:not([data-ilegible])')]
        .filter((rotulo) => {
          const { left, right } = rotulo.getBoundingClientRect();
          return rotulo.closest('[data-abierta]') === null && left < borde - 0.6 && right > borde;
        })
        .map((rotulo) => rotulo.textContent);
    });
  await expect.poll(cortados).toEqual([]);
});
