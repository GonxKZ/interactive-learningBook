/**
 * `<anatomia-viva>` en Chrome de verdad: la lámina completa (`lam-linea-de-cache`) en los seis anchos
 * y los dos temas, con ratón, teclado, recorridos, «¿y si no estuviera?», filtro de verbos, canal de
 * lectura, sin JavaScript, en papel, y sobre código y una tabla HTML además de SVG.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { componerLamina } from '#ui/anatomia/componer-lamina.ts';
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

const { compuesta } = componerLamina(laminaCache, createElement(DibujoCache), [laminaCache]);
const htmlDeLamina = renderToStaticMarkup(
  createElement(LaminaViva, {
    compuesta,
    modo: 'pagina',
    raiz: '/',
    ajenas: new Map(),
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

  // Abrir l1d acerca la vista y muestra el botón para volver.
  await page.locator('.ficha[data-pieza="l1d"] [data-mando="abrir"]').click();
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toHaveAttribute('data-abierta', '');
  await expect(page.locator('[data-mando="salir"]')).toBeVisible();

  await page.locator('[data-mando="salir"]').click();
  await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).not.toHaveAttribute('data-abierta', '');
  await expect(page.locator('[data-mando="salir"]')).toBeHidden();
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

test('«¿Y si no estuviera?» apaga en cadena, lo explica y «Reponer lo quitado» lo restaura', async ({
  page,
}) => {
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

test('recorridos paso a paso, filtro por tipo de relación y canal de lectura', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);

  await page.locator('[data-mando="recorrer"][data-recorrido="acierto"]').click();
  await expect(page.locator('.lamina__paso')).toBeVisible();
  await expect(page.locator('.lamina__paso-numero')).toHaveText('Paso 1 de 6');
  await page.locator('[data-mando="siguiente"]').click();
  await expect(page.locator('.lamina__paso-numero')).toHaveText('Paso 2 de 6');
  await expect(page.locator('.ficha[data-pieza="indice"]')).toHaveAttribute('data-elegida', '');
  await page.locator('[data-mando="terminar"]').click();
  await expect(page.locator('.lamina__paso')).toBeHidden();
  await page.locator('[data-mando="salir"]').click();

  // Filtro de verbos: desmarcar `alimenta` oculta el vínculo entre l2 y l1d.
  await page
    .locator('svg.dibujo [data-pieza="l1d"] > .forma--de-pieza')
    .first()
    .click({ position: { x: 20, y: 20 } });
  await expect(page.locator('svg.dibujo .vinculo[data-encendida]')).toHaveCount(1);
  await page.locator('.lamina__filtro summary').click();
  await page.locator('.lamina__filtro input[data-verbo="alimenta"]').uncheck();
  await expect(page.locator('svg.dibujo .vinculo[data-encendida]')).toHaveCount(0);

  // Comunicación bidireccional con CanalDeLectura.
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

test('en móvil la hoja inferior no tapa la pieza elegida ni sale de la ventana', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirLamina(page);
  await page
    .locator('svg.dibujo [data-pieza="direccion"] > .forma--de-pieza')
    .first()
    .click({ position: { x: 20, y: 20 } });
  await page.waitForTimeout(250);
  const cajas = await page.evaluate(() => {
    const hoja = document.querySelector('.lamina__leyenda')?.getBoundingClientRect();
    const pieza = document.querySelector('svg.dibujo [data-pieza="direccion"]')?.getBoundingClientRect();
    return { hoja, pieza, vh: window.innerHeight, vw: window.innerWidth };
  });
  expect(cajas.hoja).toBeDefined();
  expect(cajas.pieza).toBeDefined();
  if (cajas.hoja !== undefined && cajas.pieza !== undefined) {
    expect(cajas.hoja.left).toBeGreaterThanOrEqual(-1);
    expect(cajas.hoja.right).toBeLessThanOrEqual(cajas.vw + 1);
    expect(cajas.hoja.bottom).toBeLessThanOrEqual(cajas.vh + 1);
    expect(cajas.pieza.bottom).toBeLessThanOrEqual(cajas.hoja.top + 1);
  }
});

test('en móvil, el paso de un recorrido puesto de antemano solo sale con su dibujo delante', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const lamina = (await cuerpoDeLamina()).replace(
    'data-modo="pagina"',
    'data-modo="incrustada" data-recorrido-inicial="acierto"',
  );
  const texto = '<p style="block-size: 2000px">El capítulo.</p>';
  await abrirConModulos(page, texto + lamina + texto);
  const panel = page.locator('.lamina__paso');
  await expect(panel).toContainText('Paso 1 de 6');
  await expect(panel).not.toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);

  await page.locator('.lamina__dibujo').evaluate((dibujo) => {
    dibujo.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  await expect(panel).toBeInViewport({ ratio: 1 });

  await page.locator('.lamina__leyenda').evaluate((leyenda) => {
    leyenda.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  await expect(panel).not.toBeInViewport();
});

test('sin JavaScript y en impresión la leyenda completa es visible y legible', async ({ browser }) => {
  const contexto = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1024, height: 900 },
  });
  const pagina = await contexto.newPage();
  await abrirLamina(pagina, false);
  await expect(pagina.locator('.lamina')).not.toHaveAttribute('data-viva', '');
  await expect(pagina.locator('.ficha .ficha__cuerpo')).toHaveCount(9);
  await expect(pagina.locator('.ficha[data-pieza="microetiqueta"] .ficha__que-es')).toBeVisible();

  await pagina.emulateMedia({ media: 'print' });
  await expect(pagina.locator('.lamina__mandos')).toBeHidden();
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
        <div class="lamina__mesa">
          <div class="lamina__mandos"><button type="button" class="lamina__boton" data-mando="reponer" hidden>Reponer</button></div>
          <div class="lamina__dibujo">${dibujoHtml}</div>
          <p class="lamina__estado" aria-live="polite"></p>
        </div>
        <section class="lamina__leyenda">
          <ol class="leyenda">
            <li class="ficha" data-pieza="tipo" data-padre="" data-numero="1">
              <h3 class="ficha__titulo"><span class="ficha__numero">1</span> <span class="ficha__nombre">Tipo base</span></h3>
              <div class="ficha__cuerpo">
                <p class="ficha__que-es">El tipo al que apunta.</p>
                <p class="ficha__por-que">Sin él no hay tamaño de paso.</p>
                <ul><li class="vinculo-en-ficha" data-relacion="0" data-tipo="necesita" data-desde="nombre" data-hacia="tipo"><span class="vinculo-en-ficha__explicacion">El nombre necesita el tipo.</span></li></ul>
                <button type="button" class="lamina__boton" data-mando="quitar" data-pieza-del-mando="tipo">¿Y si no estuviera?</button>
                <p class="ficha__consecuencia" hidden></p>
                <span class="ficha__clase" data-categoria="norma">Norma</span>
              </div>
            </li>
            <li class="ficha" data-pieza="nombre" data-padre="" data-numero="2">
              <h3 class="ficha__titulo"><span class="ficha__numero">2</span> <span class="ficha__nombre">Identificador</span></h3>
              <div class="ficha__cuerpo">
                <p class="ficha__que-es">El nombre de la variable.</p>
                <p class="ficha__por-que">Permite referirse al objeto.</p>
                <button type="button" class="lamina__boton" data-mando="quitar" data-pieza-del-mando="nombre">¿Y si no estuviera?</button>
                <p class="ficha__consecuencia" hidden></p>
                <span class="ficha__clase" data-categoria="norma">Norma</span>
              </div>
            </li>
          </ol>
        </section>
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
async function juntoAUnVinculo(page: Page, como: 'click' | 'tap'): Promise<readonly [number, number]> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  await page.locator('.ficha[data-pieza="l2"] .ficha__titulo')[como]();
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
  const punto = await juntoAUnVinculo(page, 'click');
  await page.mouse.move(...punto);
  await cuentaQueUne(page);
  await page.mouse.click(...punto);
  await expect(page.locator('.ficha[data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
});

test.describe('con el dedo', () => {
  test.use({ hasTouch: true });

  test('el primer toque en un vínculo cuenta qué une y el segundo lleva al otro lado', async ({ page }) => {
    const punto = await juntoAUnVinculo(page, 'tap');
    await page.touchscreen.tap(...punto);
    await cuentaQueUne(page);
    await page.touchscreen.tap(...punto);
    await expect(page.locator('.ficha[data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
  });
});

test('señalar una relación en la ficha enciende su línea', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await abrirLamina(page);
  await page.locator('.ficha[data-pieza="l2"] .ficha__titulo').click();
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
    await page.locator('.ficha[data-pieza="l1d"] .ficha__titulo').click();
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
    await page.locator('.ficha[data-pieza="l2"] .ficha__titulo').click();
    const l1d = await page.locator('[data-toca="l1d"]').boundingBox();
    if (l1d === null) throw new Error('La L1 no tiene botón');
    await page.mouse.move(l1d.x + l1d.width / 2, l1d.y + l1d.height / 2);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, -60);
    await page.keyboard.up('Control');
    await expect(page.locator('[data-mando="salir"]')).toBeVisible();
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
    await page.locator('.ficha[data-pieza="l1d"] .ficha__titulo').click();
    await expect(page.locator('svg.dibujo [data-pieza="l1d"]')).toHaveAttribute('data-elegida', '');
  });
});

test('en un móvil, al entrar en una pieza ancha no quedan nombres cortados por el borde', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 900 });
  await abrirLamina(page);
  await page.locator('.ficha[data-pieza="conjunto"] .ficha__titulo').click();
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
