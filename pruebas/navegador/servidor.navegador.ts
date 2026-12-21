/**
 * Lo que Chrome hace con lo que manda el servidor local. Las cabeceras se miran en
 * `servidor/servidor.prueba.ts`; aquí, que sirven para lo que se han puesto.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { ArchivoLocal } from '#dominio/catalogo/recurso.ts';
import { servir } from '../../servidor/servidor.ts';
import type { Servidor } from '../../servidor/servidor.ts';

const PAGINA_AJENA = `<!doctype html><title>Sin tocar</title>
<style>p { color: rgb(1, 2, 3) }</style>
<p>Göran</p>
<img id="punto" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">
<img src="https://ejemplo.invalid/rastreo.png">
<script src="https://ejemplo.invalid/programa.js"></script>
<script>document.title = 'Ha ejecutado un programa'</script>
<meta http-equiv="refresh" content="0; url=https://ejemplo.invalid/">
<form action="https://ejemplo.invalid/"><button>Enviar</button></form>`;

const DEL_LIBRO = `<!doctype html><title>El libro</title>
<link rel="stylesheet" href="/_astro/estilo.B3kq9.css">
<p>Hola</p><img src="https://ejemplo.invalid/rastreo.png">
<script>document.documentElement.dataset.enLinea = 'sí'</script>
<script type="module" src="/_astro/programa.C4dq1.js"></script>
<a href="/documentos/01_a/pagina.html">Leer</a>`;

let servidor: Servidor;

test.beforeEach(async () => {
  const base = test.info().outputPath('servidor');
  const escribir = async (ruta: string, texto: string): Promise<void> => {
    await mkdir(dirname(join(base, ruta)), { recursive: true });
    await writeFile(join(base, ruta), texto);
  };
  await escribir('dist/index.html', DEL_LIBRO);
  await escribir('dist/_astro/estilo.B3kq9.css', 'p { color: rgb(4, 5, 6) }');
  await escribir('dist/_astro/programa.C4dq1.js', "document.documentElement.dataset.modulo = 'sí';");
  await escribir('biblioteca/01_a/pagina.html', PAGINA_AJENA);
  const pagina: ArchivoLocal = {
    ruta: '01_a/pagina.html',
    sha256: 'a'.repeat(64),
    bytes: PAGINA_AJENA.length,
    formato: 'html',
    paginas: null,
  };
  servidor = await servir({
    sitio: join(base, 'dist'),
    puerto: 0,
    documentos: { raiz: join(base, 'biblioteca'), archivos: new Map([[pagina.ruta, pagina]]) },
  });
});

test.afterEach(() => servidor.cerrar());

test('una página ajena se lee, pero no ejecuta nada ni se conecta a nadie', async ({ page }) => {
  const salidas: string[] = [];
  page.on('request', (peticion) => {
    if (!peticion.url().startsWith(servidor.origen) && !peticion.url().startsWith('data:'))
      salidas.push(peticion.url());
  });
  await page.goto(`${servidor.origen}/documentos/01_a/pagina.html`);
  await expect(page.locator('p')).toHaveText('Göran');
  await expect(page.locator('p')).toHaveCSS('color', 'rgb(1, 2, 3)');
  await page.getByRole('button', { name: 'Enviar' }).click();
  await page.waitForTimeout(300);
  expect(await page.title()).toBe('Sin tocar');
  expect(page.url()).toBe(`${servidor.origen}/documentos/01_a/pagina.html`);
  expect(await page.locator('#punto').evaluate((punto: HTMLImageElement) => punto.naturalWidth)).toBe(1);
  expect(salidas).toEqual([]);
});

test('una página del libro usa lo suyo y no pide nada fuera', async ({ page }) => {
  const salidas: string[] = [];
  page.on('requestfinished', (peticion) => {
    if (!peticion.url().startsWith(servidor.origen)) salidas.push(peticion.url());
  });
  await page.goto(`${servidor.origen}/`);
  await expect(page.locator('html')).toHaveAttribute('data-en-linea', 'sí');
  await expect(page.locator('html')).toHaveAttribute('data-modulo', 'sí');
  await expect(page.locator('p')).toHaveCSS('color', 'rgb(4, 5, 6)');
  await page.getByRole('link', { name: 'Leer' }).click();
  await expect(page.locator('p')).toHaveText('Göran');
  expect(salidas).toEqual([]);
});
