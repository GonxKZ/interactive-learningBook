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
import { construir, SIN_BIBLIOTECA } from '../../construccion/construir.ts';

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
  const { bien, avisos } = await construir('biblioteca', {}, SIN_BIBLIOTECA);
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
      destinos.set(ruta, pagina);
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

  // Obra abierta con grafo rico. El sitio se ha construido sin la biblioteca, así que no hay documento que
  // abrir: queda el enlace oficial.
  await abrir(page, { ruta: '/biblioteca/17-2022-dao-flashattention/', ancho: 1024 });
  expect(await page.locator('[data-abrir-local]').count()).toBe(0);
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

const TOMASULO = 'tomasulo-1967-multiple-arithmetic-units';

/** El centro de la hoja de una obra, en la pantalla. Lo dice la marca de la obra que se está mirando. */
async function centroDeLaElegida(pagina: Page): Promise<{ readonly x: number; readonly y: number }> {
  const caja = await pagina.locator('.marca[data-elegida]').boundingBox();
  if (caja === null) throw new Error('No hay ninguna obra elegida en el mapa');
  return { x: caja.x + caja.width / 2, y: caja.y + caja.height / 2 };
}

async function vinculosDelMapa(
  pagina: Page,
): Promise<{ readonly respuestas: number; readonly sucesiones: number }> {
  // Desde la página, que es quien pasa por el sitio de prueba.
  const datos = await pagina.evaluate(async (): Promise<unknown> => {
    const respuesta = await fetch('/biblioteca/mapa.json');
    const leido: unknown = await respuesta.json();
    return leido;
  });
  const cuantas = (cuales: string): number => {
    const lista: unknown = typeof datos === 'object' && datos !== null ? Reflect.get(datos, cuales) : null;
    if (!Array.isArray(lista) || lista.length === 0) throw new Error(`mapa.json no trae ${cuales}`);
    return lista.length;
  };
  return { respuestas: cuantas('respuestas'), sucesiones: cuantas('sucesiones') };
}

test('el mapa dibuja las 1753 obras y distingue responder de ir detrás', async ({ page }) => {
  const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1440 });
  const hojas = await page
    .locator('.mapa__hojas path')
    .evaluateAll((capas) => capas.map((capa) => capa.getAttribute('d')?.split('z').length ?? 1));
  expect(hojas.reduce((suma, trozos) => suma + trozos - 1, 0)).toBe(1753);

  const trazo = (selector: string): Promise<string> =>
    page
      .locator(selector)
      .first()
      .evaluate((curva) => getComputedStyle(curva).strokeDasharray);
  // Las mismas que se cuentan al tocar el mapa.
  const { respuestas, sucesiones } = await vinculosDelMapa(page);
  await expect(page.locator('.mapa__curvas path')).toHaveCount(respuestas);
  await expect(page.locator('.mapa__sucesiones path')).toHaveCount(sucesiones);
  expect(await trazo('.mapa__curvas path')).toBe('none');
  expect(await trazo('.mapa__sucesiones path')).not.toBe('none');
  // Se abre con un hilo de cuatro pasos ya dibujado.
  await expect(page.locator('.mapa__hilo path')).toHaveCount(3);
  await expect(page.locator('.mapa__leyenda')).toContainText(`Son ${String(respuestas)}.`);
  await expect(page.locator('.mapa__leyenda')).toContainText(
    `Son ${String(sucesiones)}, y eso no quiere decir que le respondiera.`,
  );
  expect(sesion.errores).toEqual([]);
});

test('elegir una obra en el mapa cuenta su hilo, la guarda en la dirección y se deshace al volver', async ({
  page,
}) => {
  const sesion = await abrir(page, { ruta: `/biblioteca/?obra=${TOMASULO}`, ancho: 1440 });
  const ficha = page.locator('[data-ficha]');
  await expect(ficha.locator('h3')).toHaveText(
    'An Efficient Algorithm for Exploiting Multiple Arithmetic Units',
  );
  await expect(ficha.locator('.paso')).toHaveCount(2);
  await expect(ficha).toContainText('El capítulo que la usa');
  // Mirar una obra no filtra la lista.
  await expect(page.locator('[data-estado]')).toHaveText('1753 obras');
  const suHoja = await centroDeLaElegida(page);

  await ficha.getByRole('button', { name: 'Dejar de mirarla' }).click();
  await expect(page).toHaveURL(/\/biblioteca\/$/u);
  await expect(page.locator('.marca[data-elegida]')).toHaveCount(0);

  await page.mouse.move(suHoja.x, suHoja.y);
  await expect(page.locator('.mapa__nota')).toContainText('1967');
  await expect(page.locator('.mapa__nota')).toContainText('An Efficient Algorithm');
  await page.mouse.click(suHoja.x, suHoja.y);
  await expect(page).toHaveURL(new RegExp(`\\?obra=${TOMASULO}$`, 'u'));

  await page.goBack();
  await expect(page).toHaveURL(/\/biblioteca\/$/u);
  await expect(ficha.locator('h3')).toHaveText('De 1965 a 2012, de respuesta en respuesta');
  expect(sesion.errores).toEqual([]);
});

test('una obra que solo va detrás de otra lo dice, sin contarlo como respuesta', async ({ page }) => {
  await abrir(page, { ruta: '/biblioteca/?obra=shannon-1938-relay-switching', ancho: 1440 });
  const ficha = page.locator('[data-ficha]');
  await expect(ficha).toContainText(
    'Van seguidas en el tiempo. No quiere decir que una respondiera a la otra.',
  );
  expect(await page.locator('.mapa__hilo .mapa__detras').count()).toBeGreaterThan(0);
});

test('el mapa se recorre con el teclado', async ({ page }) => {
  const sesion = await abrir(page, { ruta: `/biblioteca/?obra=${TOMASULO}`, ancho: 1280 });
  await expect(page.locator('.marca[data-elegida]')).toHaveCount(1);
  const mapa = page.getByRole('application', { name: /^Mapa de las obras/u });
  await mapa.focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-voz]')).toContainText('1968');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-voz]')).toContainText('1967');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page).not.toHaveURL(new RegExp(TOMASULO, 'u'));
  await expect(page).toHaveURL(/\?obra=/u);
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/biblioteca\/$/u);
  expect(sesion.errores).toEqual([]);
});

test('buscar una pregunta del libro enciende sus obras antes de elegirla y después filtra la lista', async ({
  page,
}) => {
  const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1440 });
  const cuadro = page.getByRole('combobox', { name: 'Buscar por pregunta del libro' });
  await cuadro.fill('lista enlazada');
  const opciones = page.getByRole('option');
  await expect(opciones.first()).toContainText('lista enlazada');
  const mapa = page.locator('mapa-de-la-biblioteca');
  await page.keyboard.press('ArrowDown');
  await expect(mapa).toHaveAttribute('data-adelanto', '');
  await expect(cuadro).toHaveAttribute('aria-activedescendant', 'pregunta-0');
  await page.keyboard.press('Escape');
  await expect(mapa).not.toHaveAttribute('data-adelanto', '');
  await expect(page).toHaveURL(/\/biblioteca\/$/u);

  await cuadro.fill('lista enlazada');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\?capitulo=[a-z0-9-]+$/u);
  const ficha = page.locator('[data-ficha]');
  await expect(ficha.locator('h3')).toContainText('lista enlazada');
  // Las fuentes del capítulo y las lecturas que propone suman las obras de la lista.
  const fuentes = await ficha.locator('.paso').count();
  const enLaLista = Number.parseInt((await page.locator('[data-estado]').textContent()) ?? '', 10);
  expect(fuentes).toBeGreaterThan(0);
  expect(enLaLista).toBeGreaterThanOrEqual(fuentes);
  const encendidas = await page
    .locator('.mapa__encendidas path')
    .evaluateAll((capas) =>
      capas.reduce((suma, capa) => suma + (capa.getAttribute('d') ?? '').split('z').length - 1, 0),
    );
  expect(encendidas).toBe(enLaLista);

  await ficha.getByRole('button', { name: 'Quitar la pregunta' }).click();
  await expect(page.locator('[data-estado]')).toHaveText('1753 obras');
  expect(sesion.errores).toEqual([]);
});

test('los años se eligen arrastrando por el eje y también con sus mandos', async ({ page }) => {
  const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  const eje = await page.locator('.mapa__anios').boundingBox();
  if (eje === null) throw new Error('El mapa no tiene eje de años');
  const alturaDe = (anio: number): number => eje.y + ((2026 - anio + 0.5) / 91) * eje.height;
  await page.mouse.move(eje.x + 10, alturaDe(1990));
  await page.mouse.down();
  await page.mouse.move(eje.x + 10, alturaDe(1980), { steps: 4 });
  await page.mouse.move(eje.x + 10, alturaDe(1970), { steps: 4 });
  await page.mouse.up();
  await expect(page).toHaveURL(/\?desde=1970&hasta=1990$/u);
  await expect(page.locator('[data-ficha] h3')).toContainText('de 1970 a 1990');
  await expect(page.locator('.mapa__curvas path[data-dentro]').first()).toBeAttached();

  await page.getByRole('slider', { name: 'Desde el año' }).evaluate((mando) => {
    if (!(mando instanceof HTMLInputElement)) return;
    mando.value = '1980';
    mando.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page).toHaveURL(/\?desde=1980&hasta=1990$/u);
  expect(sesion.peticionesCatalogo()).toBe(1);
  expect(sesion.errores).toEqual([]);
});

test('tirar de la lengüeta de un año mueve ese extremo y deja quieto el otro', async ({ page }) => {
  await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  const eje = await page.locator('.mapa__anios').boundingBox();
  if (eje === null) throw new Error('El mapa no tiene eje de años');
  const lengueta = (extremo: string) => page.locator(`.mapa__asa[data-extremo="${extremo}"]`);
  const tirar = async (extremo: string, hasta: number): Promise<void> => {
    await lengueta(extremo).scrollIntoViewIfNeeded();
    const caja = await lengueta(extremo).boundingBox();
    if (caja === null) throw new Error(`No se ve la lengüeta «${extremo}»`);
    const [x, y] = [caja.x + caja.width / 2, caja.y + caja.height / 2];
    // Se coge por el medio, que no está a la altura de su año: al moverla no puede dar un salto.
    const fila = eje.height / 91;
    const suyo = Number(await lengueta(extremo).textContent());
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + (suyo - hasta) * fila, { steps: 8 });
    await page.mouse.up();
  };
  // Asoman en las puntas del eje desde el principio.
  await expect(lengueta('hasta')).toHaveText('2026');
  await expect(lengueta('desde')).toHaveText('1936');
  await tirar('hasta', 1990);
  await expect(page).toHaveURL(/\?desde=1936&hasta=1990$/u);
  await tirar('desde', 1970);
  await expect(page).toHaveURL(/\?desde=1970&hasta=1990$/u);
  await tirar('hasta', 2005);
  await expect(page).toHaveURL(/\?desde=1970&hasta=2005$/u);
  // Con las dos en sus puntas no hay años elegidos.
  await tirar('desde', 1936);
  await tirar('hasta', 2026);
  await expect(page).toHaveURL(/\/biblioteca\/$/u);
});

/** El sitio en la pantalla del aro que hace `cual`, contando desde el último año, y el año en que está. */
const aro = (page: Page, cual: number): Promise<{ x: number; y: number; anio: number }> =>
  page
    .locator('.mapa__sueltos path')
    .first()
    .evaluate((trazo, k) => {
      if (!(trazo instanceof SVGGeometryElement)) throw new Error('Los aros no son un trazo');
      const [x = 0, y = 0] =
        (trazo.getAttribute('d') ?? '')
          .match(/[-\d.]+ [-\d.]+/gu)
          ?.at(k)
          ?.split(' ') ?? [];
      const lienzo = document.querySelector('.mapa__lienzo')?.getBoundingClientRect() ?? new DOMRect();
      window.scrollBy(0, lienzo.top + (lienzo.height * Number(y)) / 91 - window.innerHeight / 2);
      const sitio = new DOMPoint(Number(x), Number(y)).matrixTransform(trazo.getScreenCTM() ?? undefined);
      return { x: sitio.x, y: sitio.y, anio: 2026 - Math.floor(Number(y)) };
    }, cual);

test('un aro dice qué pasó ese año, y al pulsarlo sale la obra con la que se cuenta', async ({ page }) => {
  const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  await page.locator('.mapa__lienzo').hover({ position: { x: 5, y: 5 } });
  const primero = await aro(page, 0);
  expect(primero.anio).toBe(1972);
  await page.mouse.move(primero.x, primero.y);
  const nota = page.locator('.mapa__nota');
  await expect(nota).toContainText('1972');
  await expect(nota).toContainText('Creación de C en Bell Labs');
  await expect(nota).toContainText('Lo cuenta una obra de 1988: The C Book');
  await page.mouse.click(primero.x, primero.y);
  await expect(page.locator('[data-ficha] h3')).toContainText('The C Book');
  await expect(page.locator('[data-ficha]')).toContainText(
    'Aquí cuenta también lo de 1972: Creación de C en Bell Labs',
  );
  expect(sesion.errores).toEqual([]);
});

for (const [ancho, letra] of [
  [320, 1],
  [320, 2],
  [390, 1],
  [1440, 1],
] as const) {
  test(`a ${ancho} px y con la letra por ${letra}, ninguna lengüeta pisa el nombre de una década`, async ({
    page,
  }) => {
    for (const ruta of ['/biblioteca/', '/biblioteca/?desde=1968&hasta=1991']) {
      await abrir(page, { ruta, ancho, letra });
      await expect(page.locator('.mapa__asa').first()).toBeVisible();
      const pisadas = (): Promise<readonly string[]> =>
        page.evaluate(() => {
          const visibles = (clase: string) =>
            [...document.querySelectorAll(`${clase}:not([hidden])`)].map((uno) => ({
              texto: uno.textContent.trim(),
              caja: uno.getBoundingClientRect(),
            }));
          return visibles('.mapa__decada').flatMap(({ texto, caja }) =>
            visibles('.mapa__asa')
              .filter(({ caja: otra }) => caja.top < otra.bottom && caja.bottom > otra.top)
              .map((asa) => `${texto} con ${asa.texto}`),
          );
        });
      await expect.poll(pisadas, `${ruta} a ${ancho}`).toEqual([]);
      expect(await page.locator('.mapa__decada:visible').count()).toBeGreaterThan(5);
    }
  });
}

for (const ancho of [320, 390, 1440] as const) {
  test(`a ${ancho} px se ve cada hoja: el blanco que las separa no se la come`, async ({ page }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho });
    const { blanco, hoja } = await page
      .locator('.mapa__hojas path')
      .first()
      .evaluate((trazo) => {
        // Se mide el dibujo entero: las hojas entran creciendo desde el centro.
        const dibujo = trazo instanceof SVGPathElement ? trazo.ownerSVGElement : null;
        const ancho = dibujo?.getBoundingClientRect().width ?? 0;
        return {
          blanco: Number.parseFloat(getComputedStyle(trazo).strokeWidth),
          hoja: ancho / (dibujo?.viewBox.baseVal.width ?? 1),
        };
      });
    expect(blanco).toBeGreaterThan(0.3);
    expect(blanco / hoja).toBeLessThan(0.26);
  });
}

test('las cuentas de las capas suman las obras que dice el título y las hojas que se ven', async ({
  page,
}) => {
  await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  const numeros = (texto: string): readonly number[] => (texto.match(/\d+/gu) ?? []).map(Number);
  const [total = 0] = numeros((await page.locator('.biblioteca__subtitulo').textContent()) ?? '');
  const capas = (await page.locator('.capa__cuenta').allTextContents()).map(Number);
  const hojas = await page
    .locator('.mapa__hojas path')
    .evaluateAll((trazos) => trazos.map((trazo) => (trazo.getAttribute('d') ?? '').split('M').length - 1));
  expect(capas).toEqual(hojas);
  expect(capas.reduce((suma, una) => suma + una, 0)).toBe(total);
  expect(numeros((await page.locator('.mapa__cuentas').textContent()) ?? '')[0]).toBe(total);
});

test('el código de una pregunta se ve como código, y sin comillas en el anuncio', async ({ page }) => {
  await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  await page
    .getByRole('combobox', { name: 'Buscar por pregunta del libro' })
    .fill('declara un puntero y un int');
  // El buscador ofrece también las que se parecen.
  const opcion = page.getByRole('option').filter({ hasText: 'int* a, b;' });
  await expect(opcion).toHaveCount(1);
  await expect(opcion.locator('code').first()).toHaveText('int* a, b;');
  await opcion.click();
  const titulo = page.locator('[data-ficha] h3');
  await expect(titulo.locator('code').first()).toHaveText('int* a, b;');
  for (const sitio of [titulo, page.locator('[data-voz]'), page.locator('[data-ficha]')]) {
    await expect(sitio).toContainText('int* a, b;');
    await expect(sitio).not.toContainText('`');
  }
  // El botón que lleva a esa pregunta desde una de las obras en las que se apoya, y la página de la obra.
  const obra = '07-spec-2026-eel-dcl-meaning';
  await abrir(page, { ruta: `/biblioteca/?obra=${obra}`, ancho: 1280 });
  const boton = page.locator('.mapa__pregunta').filter({ hasText: 'int* a, b;' });
  await expect(boton.locator('code').first()).toBeVisible();
  await boton.click();
  await expect(titulo.locator('code').first()).toHaveText('int* a, b;');
  await abrir(page, { ruta: `/biblioteca/${obra}/`, ancho: 1280 });
  await expect(page.locator('.ficha__pregunta code').first()).toBeVisible();
  expect((await page.locator('.ficha__pregunta').allTextContents()).join('\n')).not.toContain('`');
});

test('pulsar una capa deja sus carpetas y volver a pulsarla las quita', async ({ page }) => {
  await abrir(page, { ruta: '/biblioteca/', ancho: 1280 });
  const silicio = page.getByRole('button', { name: /^Silicio/u });
  await silicio.click();
  await expect(silicio).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/\?carpeta=01,02,14$/u);
  // Quedan las suyas y las de otras capas que también están guardadas en sus carpetas, y todas se encienden.
  const propias = Number(await silicio.locator('.capa__cuenta').textContent());
  const encendidas = await page
    .locator('.mapa__encendidas path')
    .evaluateAll((trazos) => trazos.map((trazo) => (trazo.getAttribute('d') ?? '').split('M').length - 1));
  expect(encendidas[0]).toBe(propias);
  await expect(page.locator('[data-estado]')).toHaveText(
    `${String(encendidas.reduce((suma, una) => suma + una, 0))} obras`,
  );
  await silicio.click();
  await expect(silicio).toHaveAttribute('aria-pressed', 'false');
  await expect(page).toHaveURL(/\/biblioteca\/$/u);
});

test('en pantalla ancha cada paso va junto a su año, sin pisar a otro, con una línea hasta su hoja', async ({
  page,
}) => {
  for (const ruta of [
    '/biblioteca/',
    `/biblioteca/?obra=${TOMASULO}`,
    '/biblioteca/?desde=1970&hasta=2000',
  ]) {
    await abrir(page, { ruta, ancho: 1440 });
    await expect(page.locator('.mapa__guias path').first()).toBeAttached();
    const lados = await page.locator('[data-pasos] .paso').evaluateAll((pasos) =>
      pasos.map((paso) => {
        const { top, bottom } = paso.getBoundingClientRect();
        return [top, bottom];
      }),
    );
    lados.forEach(([arriba = 0], k) => {
      expect(arriba, ruta).toBeGreaterThanOrEqual((lados[k - 1]?.[1] ?? 0) - 0.5);
    });
    expect(await page.locator('.mapa__guias path').count(), ruta).toBe(lados.length);
  }
});

for (const [ancho, letra] of [
  [320, 1],
  [768, 1],
  [1024, 1],
  [1280, 1],
  [1440, 1],
  [1920, 1],
  [1024, 2],
  [1440, 2],
] as const) {
  test(`a ${ancho} px y con la letra por ${letra}, la explicación no pisa el tronco, las capas ni los pasos`, async ({
    page,
  }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho, letra });
    const caja = async (selector: string) => {
      const suya = await page.locator(selector).first().boundingBox();
      if (suya === null) throw new Error(`No se ve ${selector}`);
      return suya;
    };
    const explicacion = await caja('.mapa__cabecera');
    const pisa = (otra: typeof explicacion): boolean =>
      explicacion.x < otra.x + otra.width &&
      otra.x < explicacion.x + explicacion.width &&
      explicacion.y < otra.y + otra.height &&
      otra.y < explicacion.y + explicacion.height;
    expect(pisa(await caja('.mapa__capas'))).toBe(false);
    expect(pisa(await caja('.mapa__lado'))).toBe(false);
    // O va encima del mapa, o cabe a la izquierda de sus marcas.
    const lienzo = await caja('.mapa__lienzo');
    const marcas = await page
      .locator('.marca')
      .evaluateAll((todas) => todas.map((marca) => marca.getBoundingClientRect().left));
    const encima = explicacion.y + explicacion.height <= lienzo.y;
    expect(encima || explicacion.x + explicacion.width < Math.min(...marcas)).toBe(true);
  });
}

test.describe('con el dedo, en un teléfono', () => {
  test.use({ hasTouch: true, isMobile: true });

  /** Toca un punto del mapa o de su eje, dado por el año y por los píxeles que se aparta del centro. */
  async function tocarElAnio(page: Page, zona: string, anio: number, alLado = 0): Promise<void> {
    const elemento = page.locator(zona);
    const lugar = (2026 - anio + 0.5) / 91;
    // La fila de ese año, al centro de la pantalla: el mapa es más alto que lo que se ve.
    await elemento.evaluate((nodo, parte) => {
      const { top, height } = nodo.getBoundingClientRect();
      window.scrollBy(0, top + height * parte - window.innerHeight / 2);
    }, lugar);
    const caja = await elemento.boundingBox();
    if (caja === null) throw new Error(`No se ve ${zona}`);
    await page.touchscreen.tap(caja.x + caja.width / 2 + alLado, caja.y + caja.height * lugar);
  }

  test('la nota no tapa el hilo que enciende, ni se sale de la pantalla, ni corta el título', async ({
    page,
  }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho: 390 });
    await tocarElAnio(page, '.mapa__lienzo', 1967, -3);
    await expect(page).toHaveURL(new RegExp(`\\?obra=${TOMASULO}$`, 'u'));
    await expect(page.locator('.mapa__nota')).toBeVisible();
    const { tapados, fuera, cortado } = await page.locator('.mapa__nota').evaluate((nota) => {
      const caja = nota.getBoundingClientRect();
      const puntos = [...document.querySelectorAll<SVGPathElement>('.mapa__hilo path')].flatMap((curva) => {
        const aLaPantalla = curva.getScreenCTM();
        return Array.from({ length: 200 }, (_, k) =>
          curva
            .getPointAtLength((curva.getTotalLength() * k) / 199)
            .matrixTransform(aLaPantalla ?? undefined),
        );
      });
      const titulo = nota.querySelector('.mapa__nota-titulo');
      return {
        tapados: puntos.filter(
          ({ x, y }) => x > caja.left && x < caja.right && y > caja.top && y < caja.bottom,
        ).length,
        fuera:
          caja.left < 0 || caja.right > window.innerWidth || caja.top < 0 || caja.bottom > window.innerHeight,
        cortado: titulo === null || titulo.scrollHeight > titulo.clientHeight + 1,
      };
    });
    expect({ tapados, fuera, cortado }).toEqual({ tapados: 0, fuera: false, cortado: false });
  });

  test('elige la obra más cercana, y su nota sigue a la vista al levantarlo', async ({ page }) => {
    const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 390 });
    // En 1944 no hay ninguna obra: el dedo encuentra la de al lado.
    await tocarElAnio(page, '.mapa__lienzo', 1944, 6);
    await expect(page).toHaveURL(/\?obra=/u);
    const nota = page.locator('.mapa__nota');
    await expect(nota).toBeVisible();
    await expect(nota).toContainText('1945');
    await expect(nota).toContainText('First Draft of a Report on the EDVAC');
    // El marco del foco es para el teclado.
    expect(await page.locator('.mapa__lienzo').evaluate((lienzo) => lienzo.matches(':focus-visible'))).toBe(
      false,
    );
    await expect(page.locator('.marca[data-elegida]')).toHaveCount(1);
    await expect(page.locator('[data-ficha] h3')).toContainText('First Draft of a Report on the EDVAC');
    await expect(page.locator('.mapa__guias path')).toHaveCount(0);
    expect(await hayDesborde(page)).toBe(false);

    // Al tocar otra cosa, la nota se va.
    await page.getByRole('combobox', { name: 'Buscar por pregunta del libro' }).tap();
    await expect(nota).toBeHidden();
    expect(sesion.errores).toEqual([]);
  });

  test('acierta en los aros aunque vayan seguidos', async ({ page }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho: 390 });
    const nota = page.locator('.mapa__nota');
    const titulos = new Set<string>();
    for (const cual of [-1, -2, -3, -4]) {
      const { x, y, anio } = await aro(page, cual);
      expect(anio).toBe(2026);
      await page.touchscreen.tap(x, y);
      await expect(nota).toContainText('Lo cuenta una obra de');
      await expect(nota.locator('strong')).toHaveText('2026');
      titulos.add((await nota.locator('.mapa__nota-titulo').textContent()) ?? '');
    }
    expect(titulos.size).toBe(4);
    await expect(page).toHaveURL(/\?obra=/u);
  });

  test('desplazar la página por encima del mapa no elige nada', async ({ page }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho: 390 });
    const lienzo = await page.locator('.mapa__lienzo').boundingBox();
    if (lienzo === null) throw new Error('No hay lienzo');
    const x = lienzo.x + lienzo.width / 2;
    const cdp = await page.context().newCDPSession(page);
    const dedo = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x, y }] });
    await dedo('touchStart', 800);
    for (const y of [760, 700, 620, 540]) await dedo('touchMove', y);
    await dedo('touchEnd');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await expect(page).toHaveURL(/\/biblioteca\/$/u);
    await expect(page.locator('.mapa__nota')).toBeHidden();
  });

  test('tocar una capa la deja sola, y tocarla otra vez devuelve el mapa a como estaba', async ({ page }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho: 390 });
    const mapa = page.locator('mapa-de-la-biblioteca');
    const silicio = page.getByRole('button', { name: /^Silicio/u });
    await silicio.tap();
    await expect(page).toHaveURL(/\?carpeta=01,02,14$/u);
    await expect(mapa).toHaveAttribute('data-apagado', '');
    await silicio.tap();
    await expect(page).toHaveURL(/\/biblioteca\/$/u);
    await expect(mapa).not.toHaveAttribute('data-apagado', '');
    await expect(mapa).not.toHaveAttribute('data-capa-senalada', '');
  });

  test('tocar un año del eje deja su década, y tocarla otra vez la quita', async ({ page }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho: 390 });
    await tocarElAnio(page, '.mapa__anios', 1974);
    await expect(page).toHaveURL(/\?desde=1970&hasta=1979$/u);
    await expect(page.locator('[data-ficha] h3')).toContainText('de 1970 a 1979');
    await tocarElAnio(page, '.mapa__anios', 1971);
    await expect(page).toHaveURL(/\/biblioteca\/$/u);
  });

  test('tocar una pregunta de la lista la elige', async ({ page }) => {
    await abrir(page, { ruta: '/biblioteca/', ancho: 390 });
    const cuadro = page.getByRole('combobox', { name: 'Buscar por pregunta del libro' });
    await cuadro.tap();
    await cuadro.fill('lista enlazada');
    await page.getByRole('option').first().tap();
    await expect(page).toHaveURL(/\?capitulo=[a-z0-9-]+$/u);
    await expect(page.locator('[data-ficha] h3')).toContainText('lista enlazada');
  });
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

for (const tema of TEMAS) {
  for (const ruta of [
    '/biblioteca/',
    '/biblioteca/carpetas/01_fundamentos_calculo_y_maquina/',
    '/biblioteca/amdahl-1967-ref/',
    '/biblioteca/17-2022-dao-flashattention/',
  ]) {
    test(`accesibilidad automática (axe): ${ruta} sin infracciones en tema ${tema}`, async ({ page }) => {
      await abrir(page, { ruta, ancho: 1280, tema });
      const informe = await new AxeBuilder({ page }).analyze();
      expect(informe.violations).toEqual([]);
    });
  }
}

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('muestra las primeras obras, el mapa con un hilo contado y el acceso a las diecisiete carpetas', async ({
    page,
  }) => {
    const sesion = await abrir(page, { ruta: '/biblioteca/', ancho: 1024 });
    expect(await hayDesborde(page)).toBe(false);
    expect(await page.locator('[data-lista] > li').count()).toBe(40);
    expect(await page.locator('.carpetas-indice a').count()).toBe(17);
    expect(await page.locator('.mapa__tabla tbody tr').count()).toBeGreaterThan(30);
    await expect(page.locator('[data-ficha] .paso')).toHaveCount(4);
    await expect(page.getByRole('combobox', { name: 'Buscar por pregunta del libro' })).toBeHidden();
    expect(sesion.errores).toEqual([]);

    await page.locator('.carpetas-indice a').first().click();
    await expect(page).toHaveURL(/\/biblioteca\/carpetas\/01_fundamentos_calculo_y_maquina\/$/u);
    expect(await page.locator('.explorador__lista > li').count()).toBeGreaterThan(20);
  });
});
