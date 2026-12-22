/**
 * Las páginas de la biblioteca construidas de verdad, en Chrome: el explorador (`/biblioteca/`),
 * las páginas de carpeta (`/biblioteca/carpetas/<carpeta>/`) y las fichas de obra
 * (`/biblioteca/<obra>/`), incluidos los casos extremos reales del catálogo (título más largo,
 * veintiséis autores, licencia más larga, copia y referencia comercial).
 */
import { access, glob, readdir, readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { construir } from '../../construccion/construir.ts';

const RAIZ = fileURLToPath(new URL('../../../', import.meta.url));
const SITIO = join(RAIZ, '.cache', 'construccion', 'biblioteca', 'dist');
const ORIGEN = 'http://biblioteca.prueba';
const ANCHOS = [320, 390, 768, 1024, 1440, 1920] as const;
const TEMAS = ['claro', 'oscuro'] as const;
const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

const OBRAS_EXTREMAS = [
  '04-paper-2019-cheriabi-asplos-2019',
  '16_pap_2012_corbett_dean_spanner_google_osdi',
  'amdahl-1967-ref',
  '03-especificacion-2007-drepper-memory',
  '17-2022-dao-flashattention',
] as const;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  test.setTimeout(180_000);
  const { bien, avisos } = await construir('biblioteca', {});
  expect(bien, avisos).toBe(true);
});

interface Vista {
  readonly ruta: string;
  readonly ancho: number;
  readonly tema?: (typeof TEMAS)[number];
  readonly letra?: number;
}

interface Sesion {
  readonly peticionesCatalogo: () => number;
  readonly errores: readonly string[];
}

async function abrir(pagina: Page, { ruta, ancho, tema = 'claro', letra = 1 }: Vista): Promise<Sesion> {
  let catalogo = 0;
  const errores: string[] = [];
  pagina.on('pageerror', (error) => errores.push(error.message));
  pagina.on('console', (mensaje) => {
    if (mensaje.type() === 'error') errores.push(mensaje.text());
  });

  await pagina.route(`${ORIGEN}/**`, async (peticion) => {
    const { pathname } = new URL(peticion.request().url());
    if (pathname === '/biblioteca/catalogo.json') catalogo += 1;
    const archivo = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
    try {
      const cuerpo = await readFile(join(SITIO, archivo));
      await peticion.fulfill({
        body: cuerpo,
        contentType: TIPOS[extname(archivo)] ?? 'application/octet-stream',
      });
    } catch {
      await peticion.fulfill({
        status: 404,
        body: 'No encontrado',
        contentType: 'text/plain; charset=utf-8',
      });
    }
  });

  await pagina.setViewportSize({ width: ancho, height: 900 });
  await pagina.goto(`${ORIGEN}${ruta}`);
  await pagina.evaluate(
    async ([elTema, laLetra]) => {
      document.documentElement.dataset['tema'] = String(elTema);
      document.documentElement.style.fontSize = `${Number(laLetra) * 100}%`;
      await document.fonts.ready;
    },
    [tema, letra],
  );
  return { peticionesCatalogo: () => catalogo, errores };
}

const hayDesborde = (pagina: Page): Promise<boolean> =>
  pagina.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test('el índice compacto pesa menos de 120 KB y el JavaScript inicial menos de 25 KB (gzip)', async () => {
  const catalogo = await readFile(join(SITIO, 'biblioteca', 'catalogo.json'));
  expect(gzipSync(catalogo, { level: 9 }).byteLength).toBeLessThan(120_000);

  const html = await readFile(join(SITIO, 'biblioteca', 'index.html'), 'utf8');
  const scripts = [...new Set([...html.matchAll(/\/_astro\/[^"']+\.js/gu)].map((m) => m[0]))];
  expect(scripts.length).toBeGreaterThan(0);
  let totalJs = 0;
  for (const script of scripts) {
    const contenido = await readFile(join(SITIO, script));
    totalJs += gzipSync(contenido, { level: 9 }).byteLength;
  }
  expect(totalJs).toBeLessThan(25_000);
});

test('ningún enlace interno de la biblioteca lleva a una página que no existe', async () => {
  const destinos = new Map<string, string>();
  for await (const pagina of glob('biblioteca/**/*.html', { cwd: SITIO })) {
    const html = await readFile(join(SITIO, pagina), 'utf8');
    for (const [, ruta = ''] of html.matchAll(/<a\b[^>]*? href="(\/[^"#?]*)/gu)) {
      // Los documentos los sirve el servidor del lector: no están en el sitio construido.
      if (!ruta.startsWith('/documentos/')) destinos.set(ruta, pagina);
    }
  }
  expect(destinos.size).toBeGreaterThan(1_800);
  const rotos: string[] = [];
  for (const [ruta, pagina] of destinos) {
    const archivo = join(SITIO, ruta.endsWith('/') ? `${ruta}index.html` : ruta);
    await access(archivo).catch(() => rotos.push(`${pagina} → ${ruta}`));
  }
  expect(rotos).toEqual([]);
});

test('ninguna ficha enseña en crudo las marcas de sus textos', async () => {
  const crudas: string[] = [];
  let fichas = 0;
  let conMarcas = 0;
  for await (const pagina of glob('biblioteca/*/index.html', { cwd: SITIO })) {
    const html = await readFile(join(SITIO, pagina), 'utf8');
    fichas += 1;
    const prosa = [...html.matchAll(/<p class="ficha__prosa"[^>]*>(.*?)<\/p>/gsu)].map(
      ([, dentro = '']) => dentro,
    );
    if (prosa.some((texto) => /<(?:em|code)>/u.test(texto))) conMarcas += 1;
    // Dentro de un código, un asterisco es del código: «GFP_*».
    const sinCodigo = prosa.join(' ').replace(/<code>.*?<\/code>/gsu, '');
    if (/`|\*[^\s*][^*]*\*/u.test(sinCodigo)) crudas.push(pagina);
  }
  expect(crudas).toEqual([]);
  const { length: anadidas } = await readdir('datos/anadidas');
  expect(fichas - anadidas).toBe(1838);
  expect(conMarcas).toBeGreaterThan(1000);
});

test('cada página usa la letra del libro', async ({ page }) => {
  for (const ruta of [
    '/biblioteca/',
    '/biblioteca/carpetas/01_fundamentos_calculo_y_maquina/',
    '/biblioteca/17-2022-dao-flashattention/',
  ]) {
    await abrir(page, { ruta, ancho: 1024 });
    const cargadas = await page.evaluate(() =>
      [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family),
    );
    expect(cargadas.join(' '), ruta).toContain('Estratos Texto');
    expect(cargadas.join(' '), ruta).toContain('Estratos Interfaz');
  }
});

for (const tema of TEMAS) {
  for (const ancho of ANCHOS) {
    test(`/biblioteca/ a ${ancho} px en tema ${tema}: sin desborde y sin pedir el catálogo al entrar`, async ({
      page,
    }) => {
      const sesion = await abrir(page, { ruta: '/biblioteca/', ancho, tema });
      expect(await hayDesborde(page)).toBe(false);
      expect(sesion.peticionesCatalogo()).toBe(0);
      expect(sesion.errores).toEqual([]);
      await expect(page.locator('[data-estado]')).toHaveText('1753 obras');
      expect(await page.locator('[data-lista] > li').count()).toBe(40);
      expect(await page.locator('.carpetas-indice a').count()).toBe(17);
    });
  }
}

for (const ancho of [320, 768, 1440] as const) {
  test(`con la letra al doble a ${ancho} px nada desborda en explorador, carpeta ni ficha`, async ({
    page,
  }) => {
    for (const ruta of [
      '/biblioteca/',
      '/biblioteca/carpetas/01_fundamentos_calculo_y_maquina/',
      '/biblioteca/16_pap_2012_corbett_dean_spanner_google_osdi/',
    ]) {
      const sesion = await abrir(page, { ruta, ancho, letra: 2 });
      expect(await hayDesborde(page), ruta).toBe(false);
      expect(sesion.errores, ruta).toEqual([]);
    }
  });
}

test('las obras extremas, comerciales, copias y carpetas se leen sin desborde y sin abrir obras de pago', async ({
  page,
}) => {
  for (const id of OBRAS_EXTREMAS) {
    for (const ancho of [320, 1440] as const) {
      const sesion = await abrir(page, { ruta: `/biblioteca/${id}/`, ancho, tema: 'oscuro' });
      expect(await hayDesborde(page), `${id} @ ${ancho}`).toBe(false);
      expect(sesion.errores).toEqual([]);
    }
  }

  // Obra comercial: aviso claro, sin botón de abrir ni enlace local a /documentos/.
  await abrir(page, { ruta: '/biblioteca/amdahl-1967-ref/', ancho: 1024 });
  await expect(page.locator('[data-aviso-comercial]')).toBeVisible();
  expect(await page.locator('[data-abrir-local]').count()).toBe(0);
  expect(await page.locator('a[href*="/documentos/"]').count()).toBe(0);

  // Copia: enlaza con la ficha principal.
  await abrir(page, { ruta: '/biblioteca/03-especificacion-2007-drepper-memory/', ancho: 1024 });
  await expect(page.locator('.ficha__aviso-copia a')).toHaveAttribute(
    'href',
    '/biblioteca/drepper-2007-memory/',
  );

  // Obra abierta con copia local y grafo rico.
  await abrir(page, { ruta: '/biblioteca/17-2022-dao-flashattention/', ancho: 1024 });
  await expect(page.locator('[data-abrir-local]')).toHaveAttribute('href', /^\/documentos\//u);
  await expect(page.locator('[data-enlace-oficial]')).toBeVisible();

  // Carpeta: lista completa en orden de lectura y sin desborde en móvil.
  await abrir(page, { ruta: '/biblioteca/carpetas/01_fundamentos_calculo_y_maquina/', ancho: 320 });
  expect(await hayDesborde(page)).toBe(false);
  expect(await page.locator('.explorador__lista > li').count()).toBeGreaterThan(20);

  // Los documentos de origen y su carpeta no existen en el sitio construido.
  const respuesta = await page.goto(`${ORIGEN}/biblioteca/carpetas/00_fuentes_origen/`);
  expect(respuesta?.status()).toBe(404);
});

test('buscar, filtrar, sincronizar la dirección, volver atrás y recuperar un filtro vacío', async ({
  page,
}) => {
  const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  expect(sesion.peticionesCatalogo()).toBe(0);

  // Búsqueda sin tildes que pide el índice una sola vez.
  await page.locator('[data-busqueda]').fill('lamport');
  await expect(page).toHaveURL(/\?q=lamport$/u);
  expect(sesion.peticionesCatalogo()).toBe(1);
  const textoLamport = await page.locator('[data-estado]').textContent();
  expect(textoLamport).not.toBe('1753 obras');
  expect(textoLamport).not.toBe('Ninguna obra');

  // Combinar con una faceta actualiza la dirección y los recuentos.
  await page.locator('input[data-faceta="tipo"][data-clave="articulo"]').check();
  await expect(page).toHaveURL(/\?q=lamport&tipo=articulo$/u);
  await expect(page.locator('[data-chips]')).toBeVisible();

  // Volver atrás con el navegador deshace la faceta y mantiene la búsqueda.
  await page.goBack();
  await expect(page).toHaveURL(/\?q=lamport$/u);
  await expect(page.locator('input[data-faceta="tipo"][data-clave="articulo"]')).not.toBeChecked();

  // Filtro sin resultados: muestra salidas útiles y pulsar una recupera obras.
  await page.locator('[data-busqueda]').fill('zzzznoexiste123');
  await expect(page.locator('[data-vacio]')).toBeVisible();
  await expect(page.locator('[data-estado]')).toHaveText('Ninguna obra');
  const botonSalida = page.locator('[data-salidas] button').first();
  await expect(botonSalida).toContainText('Quitar búsqueda');
  await botonSalida.click();
  await expect(page.locator('[data-vacio]')).toBeHidden();
  await expect(page.locator('[data-estado]')).toHaveText('1753 obras');

  // Filtrar obras de pago: todas salen marcadas.
  await page.locator('input[data-faceta="tipo"][data-clave="comercial"]').check();
  await expect(page).toHaveURL(/\?tipo=comercial$/u);
  const filasPago = page.locator('[data-lista] > li');
  const cuantas = await filasPago.count();
  expect(cuantas).toBeGreaterThan(0);
  expect(await page.locator('[data-lista] > li[data-de-pago]').count()).toBe(cuantas);
  expect(sesion.peticionesCatalogo()).toBe(1);
  expect(sesion.errores).toEqual([]);
});

test('la gráfica de años filtra desde sus mandos y sincroniza la dirección', async ({ page }) => {
  const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  const desde = page.locator('.grafica__rango[data-extremo="desde"]');
  await desde.evaluate((elemento) => {
    if (!(elemento instanceof HTMLInputElement)) return;
    elemento.value = '1970';
    elemento.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page).toHaveURL(/\?desde=1970&hasta=\d{4}$/u);
  expect(sesion.peticionesCatalogo()).toBe(1);
  expect(sesion.errores).toEqual([]);
});

test('la lista virtual mantiene aria-setsize, aria-posinset y nunca suelta el foco al desplazarse', async ({
  page,
}) => {
  const sesion = await abrir(page, { ruta: '/biblioteca/?orden=titulo', ancho: 1280 });
  await expect(page.locator('[data-lista] > li').first()).toHaveAttribute('aria-setsize', '1753');
  await expect(page.locator('[data-lista] > li').first()).toHaveAttribute('aria-posinset', '1');

  const primerEnlace = page.locator('[data-lista] > li a.obra__titulo').first();
  await primerEnlace.focus();
  expect(await page.evaluate(() => document.activeElement?.classList.contains('obra__titulo'))).toBe(true);

  // Desplazar lejos: la lista virtual cede el foco a la propia lista en lugar de soltarlo al cuerpo.
  await page.evaluate(() => window.scrollTo(0, 12000));
  await page.waitForTimeout(120);
  const focoEnLista = await page.evaluate(() => {
    const lista = document.querySelector('[data-lista]');
    return lista !== null && document.activeElement !== null && lista.contains(document.activeElement);
  });
  expect(focoEnLista).toBe(true);
  expect(sesion.errores).toEqual([]);
});

test('accesibilidad automática (axe) sin infracciones en claro y oscuro', async ({ page }) => {
  for (const tema of TEMAS) {
    for (const ruta of [
      '/biblioteca/',
      '/biblioteca/carpetas/01_fundamentos_calculo_y_maquina/',
      '/biblioteca/amdahl-1967-ref/',
      '/biblioteca/17-2022-dao-flashattention/',
    ]) {
      await abrir(page, { ruta, ancho: 1280, tema });
      const informe = await new AxeBuilder({ page }).analyze();
      expect(informe.violations, `${ruta} (${tema})`).toEqual([]);
    }
  }
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('muestra las primeras obras, la gráfica y el acceso a las diecisiete carpetas', async ({ page }) => {
    const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1024 });
    expect(await hayDesborde(page)).toBe(false);
    expect(await page.locator('[data-lista] > li').count()).toBe(40);
    expect(await page.locator('.carpetas-indice a').count()).toBe(17);
    expect(await page.locator('.grafica__tabla tbody tr').count()).toBeGreaterThan(30);
    expect(sesion.errores).toEqual([]);

    await page.locator('.carpetas-indice a').first().click();
    await expect(page).toHaveURL(/\/biblioteca\/carpetas\/01_fundamentos_calculo_y_maquina\/$/u);
    expect(await page.locator('.explorador__lista > li').count()).toBeGreaterThan(20);
  });
});
