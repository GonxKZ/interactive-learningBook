/**
 * Lo que el libro recuerda, en el sitio construido y con el almacén de verdad: lo que hace el lector sigue
 * ahí al recargar y al volver de otro capítulo, aunque se vaya enseguida; si el navegador no deja guardar,
 * se le dice una vez; y ninguna página que guarde algo se queda sin conectar.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { servirCarpeta } from '#herramientas/auditoria/navegador/servidor.ts';
import type { Servidor } from '#herramientas/auditoria/navegador/servidor.ts';
import { SIN_CONECTAR } from '#ui/armazon/progreso.ts';
import { construir } from '../construccion/construir.ts';

const RAIZ = new URL('../../', import.meta.url);
const SITIO = fileURLToPath(new URL('.cache/construccion/memoria/dist/', RAIZ));
const CAPITULO = 'ambito-y-vida';
const OTRO = 'memoria-virtual';
/** Lo que tarda el libro en dar por leída una hoja. */
const MIRADA = 3000;

test.describe.configure({ mode: 'serial' });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(300_000);
  const textos = await Promise.all(
    [CAPITULO, OTRO].map(
      async (id) =>
        [`v2/${id}.mdx`, await readFile(new URL(`contenido/v2/${id}.mdx`, RAIZ), 'utf8')] as const,
    ),
  );
  const { bien, avisos } = await construir('memoria', Object.fromEntries(textos));
  expect(bien, avisos).toBe(true);
  servidor = await servirCarpeta(SITIO);
});
test.afterAll(() => servidor.cerrar());
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

const abrir = async (page: Page, id = CAPITULO): Promise<void> => {
  await page.goto(`${servidor.origen}/libro/${id}/`);
  await expect(page.locator('[data-libro][data-abierto]')).toBeAttached();
};
const cinta = (page: Page) => page.locator('[data-cinta]');

/** Lo que hay en IndexedDB, leído sin pasar por el libro. */
const guardadas = (page: Page): Promise<readonly string[]> =>
  page.evaluate(async () => {
    // Abrirla antes que el libro la crearía vacía.
    if (!(await indexedDB.databases()).some(({ name }) => name === 'estratos')) return [];
    const esperar = <T>(peticion: IDBRequest<T>): Promise<T> =>
      new Promise((listo, fallo) => {
        peticion.onsuccess = () => {
          listo(peticion.result);
        };
        peticion.onerror = () => {
          fallo(new Error('La base no responde'));
        };
      });
    const base = await esperar(indexedDB.open('estratos'));
    const claves = await esperar(base.transaction('marcas').objectStore('marcas').getAllKeys());
    base.close();
    return claves.map(String);
  });

/** Toca algo que está en otra hoja: aquí se prueba lo que se guarda, y no el camino hasta ello. */
const tocar = (page: Page, selector: string): Promise<void> =>
  page
    .locator(selector)
    .first()
    .evaluate((boton: HTMLElement) => {
      boton.click();
    });

interface Recuerdo {
  readonly que: string;
  readonly hacer: (page: Page) => Promise<void>;
  readonly sigue: (page: Page) => Promise<void>;
}
const OPCION = '.ed-apuesta-opcion';
const RESPUESTA = 'textarea[data-respuesta]';
const RECUERDOS: readonly Recuerdo[] = [
  {
    que: 'la apuesta',
    hacer: (page) => tocar(page, OPCION),
    sigue: (page) => expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true'),
  },
  {
    que: 'la respuesta escrita',
    hacer: async (page) => {
      await expect(page.locator(RESPUESTA).first()).toBeEnabled();
      await page.locator(RESPUESTA).first().fill('Vive hasta que acaba el bloque');
    },
    sigue: (page) => expect(page.locator(RESPUESTA).first()).toHaveValue('Vive hasta que acaba el bloque'),
  },
  {
    que: 'si el ejercicio salió',
    hacer: async (page) => {
      await expect(page.locator('fieldset[data-veredicto]').first()).toBeEnabled();
      await tocar(page, 'button[data-resuelto="true"]');
    },
    sigue: (page) => expect(page.locator('[data-estado]').first()).toHaveText('Te salió'),
  },
];
const IRSE: Readonly<Record<string, (page: Page) => Promise<unknown>>> = {
  'al recargar': (page) => page.reload(),
  'al volver de otro capítulo': async (page) => {
    await page.goto(`${servidor.origen}/libro/${OTRO}/`);
    await abrir(page);
  },
};

for (const { que, hacer, sigue } of RECUERDOS)
  for (const [cuando, irse] of Object.entries(IRSE))
    test(`${que} sigue ahí ${cuando}, aunque se vaya en el acto`, async ({ page }) => {
      await abrir(page);
      await hacer(page);
      await irse(page);
      await sigue(page);
      // Y cuando ya ha pasado al almacén, también.
      await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual([]);
      await irse(page);
      await sigue(page);
    });

for (const [cuando, irse] of Object.entries(IRSE))
  test(`la página por la que ibas sigue ahí ${cuando}`, async ({ page }) => {
    await abrir(page);
    await expect(cinta(page)).toBeHidden();
    for (let hoja = 0; hoja < 4; hoja += 1) await page.keyboard.press('ArrowRight');
    const sitio = await page.evaluate(() => location.hash);
    expect(sitio).toMatch(/^#p\d+/u);
    const vista = page.locator('[data-aviso]');
    const pagina = await vista.textContent();
    await irse(page);

    if (cuando !== 'al recargar') {
      // Se abre por la portadilla, con la cinta puesta. Mirarla no la mueve de sitio.
      await expect(cinta(page)).toBeVisible();
      await page.reload();
      await expect(cinta(page)).toHaveAttribute('href', sitio);
      await cinta(page).click();
    }
    await expect(vista).toHaveText(pagina ?? '');
    expect(await page.evaluate(() => location.hash)).toBe(sitio);
    await expect(cinta(page)).toBeHidden();
  });

test('un apartado queda leído cuando se han tenido delante todas sus hojas, y no por hojearlo', async ({
  page,
}) => {
  await page.clock.install();
  await abrir(page);
  const apartado = await page.locator('.paginas > h2[id]').nth(1).getAttribute('id');
  const primero = await page.locator('.paginas > h2[id]').first().getAttribute('id');
  const hastaElSegundo = async (mirando: number): Promise<void> => {
    for (let hoja = 0; hoja < 40; hoja += 1) {
      await page.clock.runFor(mirando);
      const llegado = await page.evaluate((id) => {
        const caja = document.getElementById(id ?? '')?.getBoundingClientRect();
        return caja !== undefined && caja.left < innerWidth && caja.right > 0;
      }, apartado);
      if (llegado) return;
      await page.keyboard.press('ArrowRight');
    }
  };
  const leido = `leido,seccion:${CAPITULO}#${primero ?? ''}`;
  await hastaElSegundo(200);
  await page.clock.runFor(MIRADA);
  expect(await guardadas(page)).not.toContain(leido);

  await abrir(page);
  await hastaElSegundo(MIRADA + 100);
  await expect.poll(() => guardadas(page)).toContain(leido);
  for (const irse of Object.values(IRSE)) {
    await irse(page);
    expect(await guardadas(page)).toContain(leido);
  }
});

/** Lo que se descarga con la página, sin lo que se pide después: sus guiones y lo que importan. */
async function guionesDe(html: string): Promise<readonly string[]> {
  const vistos = new Set<string>();
  const seguir = async (ruta: string): Promise<void> => {
    if (vistos.has(ruta)) return;
    vistos.add(ruta);
    const codigo = await readFile(join(SITIO, ruta), 'utf8');
    for (const [, suya = ''] of codigo.matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/gu))
      await seguir(`_astro/${suya}`);
  };
  for (const [, ruta = ''] of html.matchAll(/<script type="module" src="\/([^"]+)"/gu)) await seguir(ruta);
  return [...vistos];
}
const esElAlmacen = (codigo: string): boolean => /indexedDB\.open\(/u.test(codigo);

test('el almacén no se descarga con la página, y lo que se hace antes de que llegue no se pierde', async ({
  page,
}) => {
  const iniciales = await guionesDe(await readFile(join(SITIO, 'libro', CAPITULO, 'index.html'), 'utf8'));
  const codigos = await Promise.all(iniciales.map((ruta) => readFile(join(SITIO, ruta))));
  expect(codigos.some((codigo) => esElAlmacen(codigo.toString()))).toBe(false);
  expect(codigos.reduce((suma, codigo) => suma + gzipSync(codigo).byteLength, 0)).toBeLessThan(60 * 1024);

  const almacenes: string[] = [];
  for (const archivo of await readdir(join(SITIO, '_astro')))
    if (archivo.endsWith('.js') && esElAlmacen(await readFile(join(SITIO, '_astro', archivo), 'utf8')))
      almacenes.push(archivo);
  expect(almacenes).toHaveLength(1);

  // Tarda más de lo que el lector está en la página: no llega nunca.
  const patron = `**/_astro/${almacenes[0] ?? ''}`;
  await page.route(patron, () => undefined);
  await abrir(page);
  await tocar(page, OPCION);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.unroute(patron);
  await abrir(page);
  await expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(cinta(page)).toBeVisible();
});

const papelito = (page: Page) => page.locator('.papelito');

test('si no queda sitio en el disco, el libro sigue y lo dice una sola vez', async ({ page }) => {
  await page.addInitScript(() => {
    const lleno = (): never => {
      throw new DOMException('No queda sitio', 'QuotaExceededError');
    };
    IDBObjectStore.prototype.put = lleno;
    const poner = Storage.prototype.setItem;
    Storage.prototype.setItem = function (clave, valor) {
      if (this === localStorage) lleno();
      poner.call(this, clave, valor);
    };
  });
  await abrir(page);
  await expect(papelito(page)).toHaveCount(0);
  await tocar(page, OPCION);
  await expect(papelito(page)).toContainText('no deja que este libro guarde nada');
  await expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true');
  await papelito(page).getByRole('button', { name: 'Entendido' }).click();
  await expect(papelito(page)).toHaveCount(0);

  // Ni al seguir en la página ni en el capítulo siguiente.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-aviso]')).not.toHaveText('');
  await abrir(page, OTRO);
  await tocar(page, OPCION);
  await expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(papelito(page)).toHaveCount(0);
});

test('con todo cerrado, como al bloquear las cookies, se lee y se contesta igual', async ({ page }) => {
  const errores: string[] = [];
  page.on('pageerror', ({ message }) => errores.push(message));
  await page.addInitScript(() => {
    const cerrado = {
      get: (): never => {
        throw new DOMException('Cerrado', 'SecurityError');
      },
    };
    for (const cual of ['localStorage', 'sessionStorage', 'indexedDB'])
      Object.defineProperty(window, cual, cerrado);
  });
  await abrir(page);
  await tocar(page, OPCION);
  await expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(papelito(page)).toHaveCount(1);
  await tocar(page, 'button[data-otra-vez]');
  await tocar(page, OPCION);
  await expect(papelito(page)).toHaveCount(1);
  expect(errores).toEqual([]);
});

test('ninguna página que guarda algo se queda sin almacén', async ({ page }) => {
  test.setTimeout(180_000);
  // Lo que conecta es el guion de cada página: basta con abrir una de cada juego de guiones.
  const porGuiones = new Map<string, string>();
  for (const archivo of await readdir(SITIO, { recursive: true })) {
    if (!archivo.endsWith('index.html')) continue;
    const html = await readFile(join(SITIO, archivo), 'utf8');
    const guiones = [...html.matchAll(/<script type="module"[^>]*>/gu)].join(' ');
    if (!porGuiones.has(guiones)) porGuiones.set(guiones, archivo.replace(/index\.html$/u, ''));
  }
  expect(porGuiones.size).toBeGreaterThan(2);

  const errores: string[] = [];
  page.on('pageerror', ({ message }) => errores.push(message));
  const sinConectar = async (ruta: string): Promise<boolean> => {
    errores.length = 0;
    await page.goto(`${servidor.origen}/${ruta}`, { waitUntil: 'load' });
    await page.evaluate(() => new Promise((listo) => setTimeout(listo)));
    return errores.some((error) => error.includes(SIN_CONECTAR));
  };
  const malas: string[] = [];
  for (const ruta of porGuiones.values()) if (await sinConectar(ruta)) malas.push(ruta);
  expect(malas).toEqual([]);

  // Y si faltara la conexión, se vería: sin el guion que la pone, la página lo dice.
  const conexion = /src="(\/_astro\/page[^"]+\.js)"/u.exec(
    await readFile(join(SITIO, 'libro', CAPITULO, 'index.html'), 'utf8'),
  )?.[1];
  expect(conexion).toBeDefined();
  await page.route(`**${conexion ?? ''}`, (peticion) => peticion.abort());
  expect(await sinConectar(`libro/${CAPITULO}/`)).toBe(true);
});
