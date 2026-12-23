/**
 * Lo que Chrome hace con lo que manda el servidor local. Las cabeceras se miran en
 * `servidor/servidor.prueba.ts`; aquí, que sirven para lo que se han puesto.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { dirname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { ArchivoLocal } from '#dominio/catalogo/recurso.ts';
import { servir } from '../../servidor/servidor.ts';
import type { Servidor } from '../../servidor/servidor.ts';

const paginaAjena = (tercero: string): string => `<!doctype html><title>Sin tocar</title>
<style>p { color: rgb(1, 2, 3) }</style>
<p>Göran</p>
<img id="punto" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">
<img src="${tercero}/rastreo.png">
<script src="${tercero}/programa.js"></script>
<script>document.title = 'Ha ejecutado un programa'</script>
<link rel="prerender" href="${tercero}/adelantada">
<iframe src="${tercero}/marco"></iframe>
<meta http-equiv="refresh" content="1; url=${tercero}/otra">
<form action="${tercero}/"><button>Enviar</button></form>`;

const delLibro = (tercero: string): string => `<!doctype html><title>El libro</title>
<link rel="stylesheet" href="/_astro/estilo.B3kq9.css">
<p>Hola</p><img src="${tercero}/rastreo.png">
<script>document.documentElement.dataset.enLinea = 'sí'</script>
<script type="module" src="/_astro/programa.C4dq1.js"></script>
<a href="/documentos/01_a/pagina.html">Leer</a>`;

let servidor: Servidor;
/** Otro sitio, con otro origen, que apunta lo que le piden. */
let tercero: Server;
let pedidoAlTercero: string[] = [];
/** Abrir una conexión, sin pedir nada, ya le dice que alguien está leyendo. */
let conexionesAlTercero = 0;
/** El tercero, con su otro nombre. */
let sinProteger = '';

test.beforeEach(async () => {
  const base = test.info().outputPath('servidor');
  pedidoAlTercero = [];
  conexionesAlTercero = 0;
  tercero = createServer((peticion, respuesta) => {
    const pedido = peticion.url ?? '';
    pedidoAlTercero.push(pedido);
    if (pedido !== '/pagina.html') {
      respuesta.end();
      return;
    }
    respuesta.setHeader('content-type', 'text/html; charset=utf-8');
    respuesta.end(
      paginaAjena(`http://${peticion.socket.localAddress ?? ''}:${peticion.socket.localPort ?? 0}`),
    );
  });
  tercero.on('connection', () => {
    conexionesAlTercero += 1;
  });
  await new Promise<void>((listo) => tercero.listen(0, '127.0.0.1', listo));
  const direccion = tercero.address();
  if (direccion === null || typeof direccion === 'string') throw new Error('El tercero no tiene puerto.');
  const origen = `http://127.0.0.1:${direccion.port}`;
  sinProteger = `http://localhost:${direccion.port}`;
  const ajena = paginaAjena(origen);
  const escribir = async (ruta: string, texto: string): Promise<void> => {
    await mkdir(dirname(join(base, ruta)), { recursive: true });
    await writeFile(join(base, ruta), texto);
  };
  await escribir('dist/index.html', delLibro(origen));
  await escribir('dist/_astro/estilo.B3kq9.css', 'p { color: rgb(4, 5, 6) }');
  await escribir('dist/_astro/programa.C4dq1.js', "document.documentElement.dataset.modulo = 'sí';");
  await escribir('biblioteca/01_a/pagina.html', ajena);
  const pagina: ArchivoLocal = {
    ruta: '01_a/pagina.html',
    sha256: 'a'.repeat(64),
    bytes: Buffer.byteLength(ajena),
    formato: 'html',
    paginas: null,
  };
  servidor = await servir({
    sitio: join(base, 'dist'),
    puerto: 0,
    documentos: { raiz: join(base, 'biblioteca'), archivos: new Map([[pagina.ruta, pagina]]) },
  });
});

test.afterEach(async () => {
  tercero.closeAllConnections();
  tercero.close();
  await servidor.cerrar();
});

test('una página ajena se lee, pero no ejecuta nada ni se conecta a nadie', async ({ page }) => {
  await page.goto(`${servidor.origen}/documentos/01_a/pagina.html`);
  await expect(page.locator('p')).toHaveText('Göran');
  await expect(page.locator('p')).toHaveCSS('color', 'rgb(1, 2, 3)');
  await page.getByRole('button', { name: 'Enviar' }).click();
  // La redirección es a un segundo.
  await page.waitForTimeout(1500);
  expect(await page.title()).toBe('Sin tocar');
  expect(page.url()).toBe(`${servidor.origen}/documentos/01_a/pagina.html`);
  expect(await page.locator('#punto').evaluate((punto: HTMLImageElement) => punto.naturalWidth)).toBe(1);
  expect(pedidoAlTercero).toEqual([]);
  expect(conexionesAlTercero).toBe(0);
});

test('sin esa protección, la misma página sí llama al tercero', async ({ page }) => {
  // La sirve el tercero, tal cual. Con `localhost` es otro origen que el 127.0.0.1 de lo que pide. No vale
  // interceptarla con Playwright: Chrome no deja que una página así pida nada a esta máquina.
  await page.goto(`${sinProteger}/pagina.html`);
  await page.waitForURL('**/otra');
  expect(pedidoAlTercero).toEqual(
    expect.arrayContaining(['/rastreo.png', '/programa.js', '/adelantada', '/marco', '/otra']),
  );
});

test('una página del libro usa lo suyo y no pide nada fuera', async ({ page }) => {
  await page.goto(`${servidor.origen}/`);
  await expect(page.locator('html')).toHaveAttribute('data-en-linea', 'sí');
  await expect(page.locator('html')).toHaveAttribute('data-modulo', 'sí');
  await expect(page.locator('p')).toHaveCSS('color', 'rgb(4, 5, 6)');
  await page.getByRole('link', { name: 'Leer' }).click();
  await expect(page.locator('p')).toHaveText('Göran');
  expect(pedidoAlTercero).toEqual([]);
});
