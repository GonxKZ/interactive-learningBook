/**
 * Una página en blanco que puede importar los módulos del libro tal como están en el disco. Sirve para
 * probar en Chrome lo que depende del navegador, como una animación, sin construir el sitio.
 */
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import paquete from '../../package.json' with { type: 'json' };

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
/** Nunca sale a la red: todo lo que se pide a esta dirección se contesta aquí. */
const ORIGEN = 'http://libro.prueba/';

/** Los alias de `package.json` (`#dominio/*` → `./src/domain/*`), como los entiende el navegador. */
const imports = {
  ...Object.fromEntries(
    Object.entries(paquete.imports).map(([alias, ruta]) => [
      alias.replace('*', ''),
      ruta.replace(/^\.|\*$/gu, ''),
    ]),
  ),
  // Lo único de npm que usa el libro en el navegador sin empaquetar: el almacén de progreso.
  idb: '/node_modules/idb/build/index.js',
};

export async function abrirConModulos(pagina: Page, cuerpo: string): Promise<void> {
  await pagina.route(`${ORIGEN}**`, async (peticion) => {
    const { pathname } = new URL(peticion.request().url());
    if (pathname === '/') {
      const mapa = `<script type="importmap">${JSON.stringify({ imports })}</script>`;
      const body = `<!doctype html><meta charset="utf-8"><title>Prueba</title>${mapa}${cuerpo}`;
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
}
