/**
 * El almacén de progreso contra el IndexedDB de Chrome, no contra una base de mentira: lo guardado
 * sobrevive a una recarga, y si el navegador no deja guardar, la página sigue funcionando.
 */
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Marca } from '#aplicacion/progreso/progreso.ts';
import type { AlmacenDelNavegador } from '#infra/navegador/progreso.ts';
import paquete from '../../package.json' with { type: 'json' };

declare global {
  interface Window {
    almacen: AlmacenDelNavegador;
  }
}

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const ORIGEN = 'http://almacen.prueba/';

/** Como `abrirConModulos`, pero sirviendo también `idb`, que viene de npm. */
async function abrir(pagina: Page): Promise<void> {
  const imports = {
    ...Object.fromEntries(
      Object.entries(paquete.imports).map(([alias, ruta]) => [
        alias.replace('*', ''),
        ruta.replace(/^\.|\*$/gu, ''),
      ]),
    ),
    idb: '/node_modules/idb/build/index.js',
  };
  await pagina.route(`${ORIGEN}**`, async (peticion) => {
    const { pathname } = new URL(peticion.request().url());
    if (pathname === '/') {
      const body = `<!doctype html><meta charset="utf-8"><title>Almacén</title>
        <script type="importmap">${JSON.stringify({ imports })}</script>
        <script type="module">
          import { almacenDeProgreso } from '#infra/navegador/progreso.ts';
          window.almacen = almacenDeProgreso;
        </script>`;
      await peticion.fulfill({ contentType: 'text/html; charset=utf-8', body });
    } else if (/^\/src\/.+\.ts$/u.test(pathname)) {
      const fuente = await readFile(join(RAIZ, pathname), 'utf8');
      await peticion.fulfill({ contentType: 'text/javascript', body: stripTypeScriptTypes(fuente) });
    } else if (/^\/node_modules\/idb\/build\/[\w-]+\.js$/u.test(pathname)) {
      await peticion.fulfill({ contentType: 'text/javascript', body: await readFile(join(RAIZ, pathname)) });
    } else {
      await peticion.fulfill({ status: 404 });
    }
  });
  await pagina.goto(ORIGEN);
  await pagina.waitForFunction(() => 'almacen' in window);
}

const LEIDA: Marca = { clase: 'leido', elemento: 'seccion:ambito-y-vida#la-pila', cuando: 1 };
const MARCADOR: Marca = { clase: 'marcador', elemento: 'lamina:lam-pila', cuando: 2 };
const NOTA: Marca = { clase: 'nota', elemento: 'termino:pila', cuando: 3, texto: 'Repasar el marco.' };

test('lo guardado en IndexedDB sigue ahí al recargar la página', async ({ page }) => {
  await abrir(page);
  await page.evaluate(
    async ([leida, marcador]) => {
      await window.almacen.guardar(leida);
      await window.almacen.guardar(marcador);
      await window.almacen.quitar(marcador.clase, marcador.elemento);
    },
    [LEIDA, MARCADOR] as const,
  );
  await page.reload();
  await page.waitForFunction(() => 'almacen' in window);
  expect(await page.evaluate(() => window.almacen.todas())).toEqual([LEIDA]);
  expect(await page.evaluate(() => window.almacen.persistente())).toBe(true);

  await page.evaluate(() => window.almacen.vaciar());
  await page.reload();
  await page.waitForFunction(() => 'almacen' in window);
  expect(await page.evaluate(() => window.almacen.todas())).toEqual([]);
});

test('si el navegador no deja abrir la base, la página sigue guardando en memoria', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('El almacenamiento está bloqueado', 'SecurityError');
    };
  });
  await abrir(page);
  const resultado = await page.evaluate(async (leida) => {
    await window.almacen.guardar(leida);
    return { marcas: await window.almacen.todas(), persistente: await window.almacen.persistente() };
  }, LEIDA);
  expect(resultado).toEqual({ marcas: [LEIDA], persistente: false });
});

test('si la base es de una versión posterior del libro, la página guarda en memoria', async ({ page }) => {
  await abrir(page);
  // Chrome rechaza la apertura más tarde, con un error en la petición y no con una excepción.
  const resultado = await page.evaluate(async (leida) => {
    await new Promise<void>((resolver, rechazar) => {
      const peticion = indexedDB.open('estratos', 99);
      peticion.onsuccess = () => {
        peticion.result.close();
        resolver();
      };
      peticion.onerror = () => {
        rechazar(new Error('No se pudo preparar la base'));
      };
    });
    await window.almacen.guardar(leida);
    return { marcas: await window.almacen.todas(), persistente: await window.almacen.persistente() };
  }, LEIDA);
  expect(resultado).toEqual({ marcas: [LEIDA], persistente: false });
});

test('si la base falla con dos cambios en marcha, valen los dos', async ({ page }) => {
  await abrir(page);
  const marcas = await page.evaluate(
    async ([leida, nota, marcador]) => {
      await window.almacen.guardar(leida);
      await window.almacen.guardar(nota);
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('No queda sitio', 'QuotaExceededError');
      };
      await Promise.all([
        window.almacen.guardar({ ...nota, texto: 'Ya lo entiendo.', cuando: 9 }),
        window.almacen.quitar(leida.clase, leida.elemento),
        window.almacen.guardar(marcador),
      ]);
      return window.almacen.todas();
    },
    [LEIDA, NOTA, MARCADOR] as const,
  );
  expect(marcas).toHaveLength(2);
  expect(marcas).toEqual(
    expect.arrayContaining([{ ...NOTA, texto: 'Ya lo entiendo.', cuando: 9 }, MARCADOR]),
  );
});

test('si la base deja de dejar guardar a mitad de la visita, no se pierde nada', async ({ page }) => {
  await abrir(page);
  const resultado = await page.evaluate(
    async ([leida, nota]) => {
      await window.almacen.vaciar();
      await window.almacen.guardar(leida);
      IDBObjectStore.prototype.put = () => {
        throw new DOMException('No queda sitio', 'QuotaExceededError');
      };
      await window.almacen.guardar(nota);
      return { marcas: await window.almacen.todas(), persistente: await window.almacen.persistente() };
    },
    [LEIDA, NOTA] as const,
  );
  expect(resultado.persistente).toBe(false);
  expect(resultado.marcas).toHaveLength(2);
  expect(resultado.marcas).toEqual(expect.arrayContaining([LEIDA, NOTA]));
});
