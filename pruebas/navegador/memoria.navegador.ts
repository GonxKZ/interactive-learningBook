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

test.describe.configure({ timeout: 90_000 });
let servidor: Servidor;
test.beforeAll(async () => {
  test.setTimeout(600_000);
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
/** El botón, y no el grupo que lo cierra: Playwright da por abierto cualquier `<fieldset>`. */
const VEREDICTO = 'button[data-resuelto="true"]';
/**
 * El ejercicio está cerrado hasta que lee lo guardado, y con la máquina cargada eso ha llegado a tardar 7 s. Se
 * espera a que se abra y entonces se mira: así, si falla, es que se ha perdido, y no que tardaba.
 */
const YA_HA_LEIDO = { timeout: 20_000 };
const RECUERDOS: readonly Recuerdo[] = [
  {
    que: 'la apuesta',
    hacer: (page) => tocar(page, OPCION),
    sigue: (page) =>
      expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true', YA_HA_LEIDO),
  },
  {
    que: 'la respuesta escrita',
    hacer: async (page) => {
      await expect(page.locator(RESPUESTA).first()).toBeEnabled(YA_HA_LEIDO);
      await page.locator(RESPUESTA).first().fill('Vive hasta que acaba el bloque');
    },
    sigue: async (page) => {
      await expect(page.locator(RESPUESTA).first()).toBeEnabled(YA_HA_LEIDO);
      await expect(page.locator(RESPUESTA).first()).toHaveValue('Vive hasta que acaba el bloque');
    },
  },
  {
    que: 'si el ejercicio salió',
    hacer: async (page) => {
      await expect(page.locator(VEREDICTO).first()).toBeEnabled(YA_HA_LEIDO);
      await tocar(page, VEREDICTO);
    },
    sigue: async (page) => {
      await expect(page.locator(VEREDICTO).first()).toBeEnabled(YA_HA_LEIDO);
      await expect(page.locator('[data-estado]').first()).toHaveText('Te salió');
    },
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
      await expect(cinta(page)).toBeVisible(YA_HA_LEIDO);
      await page.reload();
      await expect(cinta(page)).toHaveAttribute('href', sitio);
      await cinta(page).click();
    }
    await expect(vista).toHaveText(pagina ?? '');
    expect(await page.evaluate(() => location.hash)).toBe(sitio);
    await expect(cinta(page)).toBeHidden();
  });

test('la cinta es lo primero a lo que se llega con el tabulador', async ({ page }) => {
  await abrir(page);
  for (let hoja = 0; hoja < 4; hoja += 1) await page.keyboard.press('ArrowRight');
  await page.goto('about:blank');
  await abrir(page);
  await expect(cinta(page)).toBeVisible(YA_HA_LEIDO);
  await page.keyboard.press('Tab');
  await expect(cinta(page)).toBeFocused();
});

/** Cambia el capítulo por el camino, como si lo hubieran corregido desde la última visita. */
async function corregir(page: Page, cambiar: (html: string) => string): Promise<void> {
  await page.route(`**/libro/${CAPITULO}/`, async (peticion) => {
    const respuesta = await peticion.fetch();
    await peticion.fulfill({ response: respuesta, body: cambiar(await respuesta.text()) });
  });
}

test('si han corregido el capítulo, la cinta lleva al mismo párrafo', async ({ page }) => {
  await abrir(page);
  await page.goto(`${servidor.origen}/libro/${CAPITULO}/#p60`);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => location.hash)).not.toBe('#p60');
  // El primer párrafo que empieza en la hoja abierta.
  const leido = await page.evaluate(() => {
    const hojas = document.querySelector('.hojas')?.getBoundingClientRect();
    const enLaHoja = [...document.querySelectorAll('.paginas > p')].find((parrafo) => {
      const [caja] = parrafo.getClientRects();
      return caja !== undefined && hojas !== undefined && caja.left > hojas.left && caja.left < hojas.right;
    });
    return enLaHoja?.textContent.trim().slice(0, 80) ?? '';
  });
  expect(leido).not.toBe('');

  // Le quitan los diez primeros párrafos sueltos del texto.
  await corregir(page, (html) => {
    let quedan = 10;
    const desde = html.indexOf('<h2');
    return (
      html.slice(0, desde) +
      html.slice(desde).replace(/<p>(?:(?!<\/?p\b)[^])*?<\/p>/gu, (parrafo) => (quedan-- > 0 ? '' : parrafo))
    );
  });
  await page.goto('about:blank');
  await abrir(page);
  await expect(cinta(page)).toBeVisible(YA_HA_LEIDO);
  await cinta(page).click();
  await expect(cinta(page)).toBeHidden();
  // No tiene por qué ser ahora el primero de la hoja, pero está en ella.
  await expect(page.locator('.paginas > *', { hasText: leido }).first()).toBeInViewport();
});

test('la cinta no sale si no lleva a ningún sitio', async ({ page }) => {
  await abrir(page);
  await page.evaluate((elemento) => {
    const marca = { clase: 'posicion', elemento, apartado: 'p9999-3', cuando: 1 };
    localStorage.setItem(`estratos:pendiente:posicion:${elemento}`, JSON.stringify(marca));
  }, `capitulo:${CAPITULO}`);
  await page.reload();
  await expect.poll(() => guardadas(page)).toContain(`posicion,capitulo:${CAPITULO}`);
  await expect(cinta(page)).toBeHidden();
});

test('venir a consultar algo no mueve la cinta, ni hacia atrás ni hacia delante', async ({ page }) => {
  await abrir(page);
  const titulos = await page.locator('.paginas > h2[id]').evaluateAll((todos) => todos.map(({ id }) => id));
  await page.goto(`${servidor.origen}/libro/${CAPITULO}/#p60`);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => location.hash)).not.toBe('#p60');
  const sitio = await page.evaluate(() => location.hash);

  for (const titulo of [titulos[0], titulos.at(-1)]) {
    await page.goto('about:blank');
    await page.goto(`${servidor.origen}/libro/${CAPITULO}/#${titulo ?? ''}`);
    await page.keyboard.press('ArrowRight');
    await page.goto('about:blank');
    await abrir(page);
    await expect(cinta(page), titulo).toHaveAttribute('href', sitio, YA_HA_LEIDO);
  }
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
const esElAlmacen = (codigo: string): boolean => codigo.includes('indexedDB.open(');

async function archivoDelAlmacen(): Promise<string> {
  const almacenes: string[] = [];
  for (const archivo of await readdir(join(SITIO, '_astro')))
    if (archivo.endsWith('.js') && esElAlmacen(await readFile(join(SITIO, '_astro', archivo), 'utf8')))
      almacenes.push(archivo);
  expect(almacenes).toHaveLength(1);
  return almacenes[0] ?? '';
}

test('el almacén no se descarga con la página, y lo que se hace antes de que llegue no se pierde', async ({
  page,
}) => {
  const iniciales = await guionesDe(await readFile(join(SITIO, 'libro', CAPITULO, 'index.html'), 'utf8'));
  const codigos = await Promise.all(iniciales.map((ruta) => readFile(join(SITIO, ruta))));
  expect(codigos.some((codigo) => esElAlmacen(codigo.toString()))).toBe(false);
  expect(codigos.reduce((suma, codigo) => suma + gzipSync(codigo).byteLength, 0)).toBeLessThan(60 * 1024);

  // Tarda más de lo que el lector está en la página: no llega nunca.
  const patron = `**/_astro/${await archivoDelAlmacen()}`;
  await page.route(patron, () => undefined);
  await abrir(page);
  await tocar(page, OPCION);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.unroute(patron);
  await abrir(page);
  await expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true', YA_HA_LEIDO);
  await expect(cinta(page)).toBeVisible(YA_HA_LEIDO);
});

const caja = (page: Page) => page.locator(RESPUESTA).first();
const ayuda = (page: Page) => page.locator('.ed-respuesta-ayuda').first();

test('con el capítulo abierto en dos pestañas, la segunda no borra lo que se escribe en la primera', async ({
  context,
}) => {
  const [una, otra] = [await context.newPage(), await context.newPage()];
  for (const pestana of [una, otra]) {
    await pestana.emulateMedia({ reducedMotion: 'reduce' });
    await abrir(pestana);
    await expect(caja(pestana)).toBeEnabled(YA_HA_LEIDO);
  }
  await caja(una).fill('Esto me ha costado media hora');
  await tocar(una, VEREDICTO);
  await expect.poll(() => una.evaluate(() => Object.keys(localStorage))).toEqual([]);

  // Todas las pestañas de una prueba creen tener el foco: se avisa a mano de que se ha vuelto a esta.
  await otra.evaluate(() => dispatchEvent(new Event('focus')));
  await expect(caja(otra)).toHaveValue('Esto me ha costado media hora');
  await expect(otra.locator('[data-estado]').first()).toHaveText('Te salió');

  // Y si se contesta mientras se lee, lo leído ya es viejo y no lo quita de la vista.
  await otra.evaluate(() => {
    dispatchEvent(new Event('focus'));
    document.querySelector<HTMLButtonElement>('button[data-resuelto="false"]')?.click();
  });
  await expect.poll(() => otra.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await expect(otra.locator('[data-estado]').first()).toHaveText('Para repetir');

  // Si se teclea nada más volver, haya acabado de leer o no, no se pierde lo de la una ni lo de la otra.
  await caja(una).fill('Otra media hora');
  await expect.poll(() => una.evaluate(() => Object.keys(localStorage))).toEqual([]);
  await caja(otra).evaluate(async (area: HTMLTextAreaElement) => {
    dispatchEvent(new Event('focus'));
    // Entre volver y teclear pasa algo de tiempo, aunque sea muy poco: el navegador no hace las dos cosas a la vez.
    await new Promise((listo) => setTimeout(listo));
    area.value += ', y dos líneas más';
    area.dispatchEvent(new Event('input'));
  });
  await expect(caja(otra)).toHaveValue(/^Otra media hora.*, y dos líneas más$/su);
  await expect.poll(() => otra.evaluate(() => Object.keys(localStorage))).toEqual([]);
  const juntas = await caja(otra).inputValue();
  await una.reload();
  await expect(caja(una)).toHaveValue(juntas, YA_HA_LEIDO);
});

for (const [que, estropear] of Object.entries({
  'no llega': async (page: Page, almacen: string) => {
    await page.route(almacen, (peticion) => peticion.abort());
  },
  'no contesta': async (page: Page, almacen: string) => {
    await page.route(almacen, () => undefined);
  },
}))
  test(`si el almacén ${que}, se puede escribir igual y lo de otros días no se borra`, async ({ page }) => {
    await abrir(page);
    await caja(page).fill('Lo de ayer');
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual([]);

    const almacen = `**/_astro/${await archivoDelAlmacen()}`;
    await estropear(page, almacen);
    await page.reload();
    await expect(caja(page)).toBeEnabled(YA_HA_LEIDO);
    await expect(caja(page)).toHaveValue('');
    await expect(ayuda(page)).toContainText('No se ha podido leer lo que escribiste otras veces');
    await caja(page).fill('hola');
    await page.reload();
    await expect(caja(page)).toHaveValue('hola', YA_HA_LEIDO);

    await page.unroute(almacen);
    await page.reload();
    await expect(caja(page)).toHaveValue('Lo de ayer\n\nhola', YA_HA_LEIDO);
    await expect(ayuda(page)).toContainText('Lo que escribas se queda en este navegador');
  });

test('en un ordenador ocupado se espera al almacén, y lo de otros días aparece', async ({ page }) => {
  await abrir(page);
  await caja(page).fill('Lo de ayer');
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage))).toEqual([]);

  // El almacén llega enseguida, y la página tarda más de lo que se le espera en poder atenderlo.
  const almacen = `**/_astro/${await archivoDelAlmacen()}`;
  await page.route(almacen, async (peticion) => {
    void page.evaluate(() => {
      const hasta = performance.now() + 7000;
      while (performance.now() < hasta);
    });
    await peticion.continue();
  });
  await page.reload();
  await expect(caja(page)).toHaveValue('Lo de ayer', { timeout: 20_000 });
  await expect(ayuda(page)).toContainText('Lo que escribas se queda en este navegador');
});

const avisoDePerdida = (page: Page) => page.locator('.no-se-guarda');

test('si no queda sitio en el disco, el libro sigue y lo dice una sola vez', async ({ page }) => {
  await page.addInitScript(() => {
    const lleno = (): never => {
      throw new DOMException('No queda sitio', 'QuotaExceededError');
    };
    IDBObjectStore.prototype.put = lleno;
    // `sessionStorage` tiene su propio sitio.
    Object.defineProperty(localStorage, 'setItem', { value: lleno });
  });
  await abrir(page);
  // Pasar hojas también guarda algo, pero por eso no se interrumpe a quien lee.
  for (let hoja = 0; hoja < 3; hoja += 1) await page.keyboard.press('ArrowRight');
  await page.waitForLoadState('networkidle');
  await expect(avisoDePerdida(page)).toHaveCount(0);
  await tocar(page, OPCION);
  await expect(avisoDePerdida(page)).toContainText('no deja guardar nada');
  await expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true');
  await avisoDePerdida(page).getByRole('button', { name: 'Entendido' }).click();
  await expect(avisoDePerdida(page)).toHaveCount(0);

  // Ni al seguir en la página ni en el capítulo siguiente.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-aviso]')).not.toHaveText('');
  await abrir(page, OTRO);
  await tocar(page, OPCION);
  await expect(page.locator(OPCION).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(avisoDePerdida(page)).toHaveCount(0);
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
  await expect(avisoDePerdida(page)).toHaveCount(1);
  await tocar(page, 'button[data-otra-vez]');
  await tocar(page, OPCION);
  await expect(avisoDePerdida(page)).toHaveCount(1);
  // No hay nada guardado que leer: el ejercicio dice lo de siempre.
  await expect(caja(page)).toBeEnabled(YA_HA_LEIDO);
  await expect(ayuda(page)).toContainText('Lo que escribas se queda en este navegador');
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
