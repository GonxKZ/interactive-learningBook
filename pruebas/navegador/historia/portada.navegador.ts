/**
 * La portada construida de verdad, en Chrome: a los seis anchos, en los dos temas y con la letra al
 * doble, ningún rótulo, año, nombre de estrato o marca pisa a otro ni se sale del plano. Se recorre
 * con el teclado desde una sola parada, se sigue una cadena desde la ficha y, sin JavaScript, cada
 * punto sigue siendo un enlace.
 *
 * Con `ACTUALIZAR_ANCHOS=1` vuelve a medir los rótulos y reescribe src/ui/historia/anchos.ts.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { construir } from '../../construccion/construir.ts';
import { ANCHOS_EN_EM } from '../../../src/ui/historia/anchos.ts';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const SITIO = join(RAIZ, '.cache', 'construccion', 'portada', 'dist');
const ORIGEN = 'http://portada.prueba/';
const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;
const TEMAS = ['claro', 'oscuro'] as const;
const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  test.setTimeout(120_000);
  const construccion = await construir('portada', {});
  expect(construccion.bien, construccion.registro).toBe(true);
});

interface Vista {
  readonly ancho: number;
  readonly tema?: (typeof TEMAS)[number];
  /** Tamaño de la letra de la página respecto al normal. */
  readonly letra?: number;
}

async function abrirPortada(pagina: Page, { ancho, tema = 'claro', letra = 1 }: Vista): Promise<void> {
  await pagina.route(`${ORIGEN}**`, async (peticion) => {
    const { pathname } = new URL(peticion.request().url());
    const ruta = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    try {
      const cuerpo = await readFile(join(SITIO, ruta));
      await peticion.fulfill({
        body: cuerpo,
        contentType: TIPOS[extname(ruta)] ?? 'application/octet-stream',
      });
    } catch {
      await peticion.fulfill({ status: 404 });
    }
  });
  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(ORIGEN);
  await pagina.evaluate(
    async ([elTema, laLetra]) => {
      document.documentElement.dataset['tema'] = String(elTema);
      document.documentElement.style.fontSize = `${Number(laLetra) * 100}%`;
      await document.fonts.ready;
    },
    [tema, letra],
  );
}

/** Todo lo que se ve mal: cajas que se pisan, rótulos fuera del plano, marcas que se tocan, desbordes. */
function defectos(pagina: Page): Promise<readonly string[]> {
  return pagina.evaluate(() => {
    const problemas: string[] = [];
    const nombre = (elemento: Element): string =>
      elemento.closest('a.hito')?.getAttribute('aria-label') ?? elemento.textContent.trim();
    const visibles = [...document.querySelectorAll('.rotulo, .anio, .nombre, .marca')].filter(
      (elemento) =>
        getComputedStyle(elemento).visibility === 'visible' && elemento.getClientRects().length > 0,
    );
    const cajas = visibles.map((elemento) => ({ elemento, caja: elemento.getBoundingClientRect() }));
    // Las marcas pueden rozarse con el anillo de papel, pero no solaparse.
    const margen = 0.25;
    for (let i = 0; i < cajas.length; i += 1) {
      for (let j = i + 1; j < cajas.length; j += 1) {
        const a = cajas[i];
        const b = cajas[j];
        if (a === undefined || b === undefined) continue;
        const pisan =
          a.caja.left < b.caja.right - margen &&
          b.caja.left < a.caja.right - margen &&
          a.caja.top < b.caja.bottom - margen &&
          b.caja.top < a.caja.bottom - margen;
        if (pisan) problemas.push(`se pisan ${nombre(a.elemento)} y ${nombre(b.elemento)}`);
      }
    }
    const plano = document.querySelector('.corte__plano')?.getBoundingClientRect();
    for (const { elemento, caja } of cajas) {
      if (!elemento.classList.contains('rotulo') || plano === undefined) continue;
      if (caja.left < plano.left - 0.5 || caja.right > plano.right + 0.5) {
        problemas.push(`${nombre(elemento)} se sale del plano`);
      }
    }
    const marco = document.querySelector('.corte__marco');
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (marco !== null && marco.clientWidth / rem >= 18 && marco.scrollWidth > marco.clientWidth) {
      problemas.push('el marco se desplaza aunque el corte cabe');
    }
    // Ningún texto visible puede cortarse ni desbordar su caja, tampoco con la letra de respaldo.
    for (const { elemento } of cajas) {
      if (!elemento.classList.contains('marca') && elemento.scrollWidth > elemento.clientWidth + 0.5) {
        problemas.push(`${nombre(elemento)} no cabe en su caja`);
      }
    }
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) {
      problemas.push('la página desborda en horizontal');
    }
    return problemas;
  });
}

const rotulosVisibles = (pagina: Page): Promise<number> =>
  pagina
    .locator('.rotulo')
    .evaluateAll(
      (rotulos) => rotulos.filter((rotulo) => getComputedStyle(rotulo).visibility === 'visible').length,
    );

for (const tema of TEMAS) {
  for (const ancho of ANCHOS) {
    test(`a ${ancho} px, en el tema ${tema}, nada se pisa ni se sale`, async ({ page }) => {
      await abrirPortada(page, { ancho, tema });
      expect(await defectos(page)).toEqual([]);
      expect(await rotulosVisibles(page)).toBeGreaterThan(30);
      expect(await page.locator('.marca').count()).toBe(187);
    });
  }
}

for (const ancho of [320, 768, 1440] as const) {
  test(`a ${ancho} px y con la letra al doble, nada se pisa ni se sale`, async ({ page }) => {
    await abrirPortada(page, { ancho, letra: 2 });
    expect(await defectos(page)).toEqual([]);
    expect(await rotulosVisibles(page)).toBeGreaterThan(30);
  });
}

test('el corte se recorre con el teclado desde una sola parada y sigue una cadena desde la ficha', async ({
  page,
}) => {
  await abrirPortada(page, { ancho: 1440 });
  const enfocado = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? null);
  expect(await page.locator('a.hito[tabindex="0"]').count()).toBe(1);
  await page.locator('a.hito[tabindex="0"]').focus();
  expect(await enfocado()).toBe('Máquina de Turing, 1936');
  await expect(page.locator('.corte__ficha')).toContainText('Llevó a');

  await page.keyboard.press('ArrowRight');
  expect(await enfocado()).toBe('Boole en los circuitos, 1938');
  await page.keyboard.press('ArrowUp');
  expect(await enfocado()).toBe('Conjunto de trabajo, 1968');
  await page.keyboard.press('ArrowDown');
  expect(await enfocado()).toBe('Tomasulo, 1967');
  await page.keyboard.press('Home');
  expect(await enfocado()).toBe('Máquina de Turing, 1936');
  expect(await page.locator('a.hito[tabindex="0"]').count()).toBe(1);

  // Del hito a la ficha con el tabulador, y de la ficha al siguiente eslabón.
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  expect(await enfocado()).toBe('Boole en los circuitos, 1938');
  await expect(page.locator('.corte__ficha')).toContainText('Viene de');
  await expect(page.locator('.corte__ficha')).toContainText('Máquina de Turing');

  await page.keyboard.press('Escape');
  await expect(page.locator('.corte__ficha')).toBeHidden();
});

test('el ratón elige el hito más cercano y la ficha no tapa el plano por fuera', async ({ page }) => {
  await abrirPortada(page, { ancho: 1024 });
  const marca = await page.locator('a.hito[aria-label="UNIX, 1974"] .marca').boundingBox();
  expect(marca).not.toBeNull();
  if (marca === null) return;
  await page.mouse.move(marca.x + marca.width / 2 + 8, marca.y + marca.height / 2 + 4);
  const ficha = page.locator('.corte__ficha');
  await expect(ficha).toContainText('UNIX');
  const caja = await ficha.boundingBox();
  const plano = await page.locator('.corte__plano').boundingBox();
  expect(caja !== null && plano !== null).toBe(true);
  if (caja === null || plano === null) return;
  expect(caja.x).toBeGreaterThanOrEqual(plano.x);
  expect(caja.x + caja.width).toBeLessThanOrEqual(plano.x + plano.width);
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('el corte se ve igual de limpio y cada punto lleva a su página', async ({ page }) => {
    await abrirPortada(page, { ancho: 1024 });
    expect(await defectos(page)).toEqual([]);
    const enlaces = await page
      .locator('a.hito')
      .evaluateAll((todos) => todos.map((enlace) => enlace.getAttribute('href') ?? ''));
    expect(enlaces).toHaveLength(187);
    for (const enlace of enlaces) expect(enlace).toMatch(/^\/historia\/ms-[\w-]+\/$/u);
  });
});

test('cada rótulo cabe en lo que se le reserva, con la letra de verdad y con su respaldo', async ({
  page,
}) => {
  await abrirPortada(page, { ancho: 1024 });
  const caras = await page.evaluate(() => [...document.fonts].map((cara) => cara.family));
  const textos = Object.keys(ANCHOS_EN_EM);
  const familias =
    caras.includes('Estratos Interfaz') && caras.includes('Estratos Interfaz respaldo')
      ? ["'Estratos Interfaz'", "'Estratos Interfaz respaldo'", "'Helvetica Neue', Arial, sans-serif"]
      : ["'Helvetica Neue', Arial, sans-serif"];
  const medidas = await page.evaluate(
    async ([todos, fuentes]) => {
      for (const familia of fuentes) {
        if (familia.startsWith("'Estratos")) await document.fonts.load(`100px ${familia}`, todos.join(''));
      }
      const caja = document.createElement('div');
      document.body.append(caja);
      const anchos = todos.map((texto) =>
        Math.max(
          ...fuentes.map((familia) => {
            const trozo = document.createElement('span');
            trozo.style.cssText = `position:absolute;white-space:nowrap;font-size:100px;font-weight:400;font-family:${familia}`;
            trozo.textContent = texto;
            caja.append(trozo);
            const rango = document.createRange();
            rango.selectNodeContents(trozo);
            return rango.getBoundingClientRect().width / 100;
          }),
        ),
      );
      caja.remove();
      return anchos;
    },
    [textos, familias] as const,
  );
  if (process.env['ACTUALIZAR_ANCHOS'] !== undefined) {
    const archivo = join(RAIZ, 'src', 'ui', 'historia', 'anchos.ts');
    const antes = await readFile(archivo, 'utf8');
    const cabecera = antes.slice(0, antes.indexOf('export const'));
    const lineas = textos.map(
      (texto, indice) =>
        `  ${JSON.stringify(texto)}: ${Math.ceil((medidas[indice] ?? 0) * 1.02 * 1000) / 1000},`,
    );
    await writeFile(
      archivo,
      `${cabecera}export const ANCHOS_EN_EM: Readonly<Record<string, number>> = {\n${lineas.join('\n')}\n};\n`,
    );
    return;
  }
  textos.forEach((texto, indice) => {
    expect(medidas[indice], texto).toBeLessThanOrEqual(ANCHOS_EN_EM[texto] ?? 0);
  });
});
