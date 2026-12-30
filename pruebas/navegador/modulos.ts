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
    } else if (/^\/fuentes\/[\w.-]+\.woff2$/u.test(pathname)) {
      const body = await readFile(join(RAIZ, 'public', pathname));
      await peticion.fulfill({ contentType: 'font/woff2', body });
    } else {
      await peticion.fulfill({ status: 404 });
    }
  });
  await pagina.goto(ORIGEN);
}

/**
 * Cambia lo que contesta un método del navegador, desde antes de abrir la página. `cambio` recibe cómo preguntarle al de
 * verdad y lo que se le ha preguntado. Va a la página como texto: dentro no puede usar nada de fuera.
 */
export async function cambiar(
  pagina: Page,
  [clase, metodo]: readonly [clase: string, metodo: string],
  cambio: (preguntar: (...orden: unknown[]) => unknown, ...orden: unknown[]) => unknown,
): Promise<void> {
  const content = `{
    const suyo = ${clase}.prototype, deVerdad = suyo.${metodo}, cambio = ${String(cambio)};
    suyo.${metodo} = function (...orden) { return cambio((...otra) => deVerdad.apply(this, otra), ...orden); };
  }`;
  await pagina.addInitScript({ content });
}

/**
 * Deja que el motor pinte con el procesador. En el libro no lo hace: sin tarjeta gráfica se queda la estampa. Hay que
 * llamarla antes de abrir la página.
 *
 * Quien pinta entonces es SwiftShader, y con las cuatro muestras por píxel que pide el motor se equivoca: la profundidad de
 * cada una la toma al otro lado del centro. En una pared vista de canto, eso cae fuera de ella y la pone por delante de lo que
 * la tapa. Por eso se le deja una sola, que está en el centro, y los bordes los alisan las imágenes que el motor suma en
 * reposo. Con `muestras: 4` se quedan las del motor.
 */
export async function conElProcesador(
  pagina: Page,
  { muestras }: { readonly muestras: 1 | 4 } = { muestras: 1 },
): Promise<void> {
  await cambiar(pagina, ['HTMLCanvasElement', 'getContext'], (pedir, tipo, opciones) =>
    pedir(tipo, Object.assign({}, opciones, { failIfMajorPerformanceCaveat: false })),
  );
  // Sin la ficha, el navegador solo dice que pinta «WebKit WebGL».
  await cambiar(pagina, ['WebGL2RenderingContext', 'getExtension'], (pedir, cual) =>
    cual === 'WEBGL_debug_renderer_info' ? null : pedir(cual),
  );
  if (muestras === 4) return;
  await cambiar(
    pagina,
    ['WebGL2RenderingContext', 'renderbufferStorageMultisample'],
    (pedir, donde, _cuatro, ...lienzo) => pedir(donde, 0, ...lienzo),
  );
}
