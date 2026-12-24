/**
 * Una página con simulaciones en marcha, servida desde el disco: Astro dibuja la muestra y el navegador pide
 * los mismos módulos que pediría en el libro, con React. No construye el sitio.
 */
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getViteConfig } from 'astro/config';
import { createViteServer } from 'vitest/node';
import { abrirBanco } from '../editorial/banco.ts';
import type { Banco } from '../editorial/banco.ts';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const PAGINA = `
  body { margin: 0; background: var(--papel); color: var(--tinta); font: 1.125rem / 1.6 var(--letra-prosa); }
  main { box-sizing: border-box; max-inline-size: 60rem; margin: auto; padding: 1rem; }
`;

export interface Sitio {
  readonly url: string;
  readonly cerrar: () => Promise<void>;
}

async function dibujar(banco: Banco, muestra: string, props = {}): Promise<string> {
  // Las hojas de las láminas ya van en la muestra, como en un capítulo.
  const tokens = await readFile(`${RAIZ}src/ui/estilo/tokens.css`, 'utf8');
  // Los <script> de los componentes apuntan a otro servidor: aquí se carga el módulo a mano.
  const html = (await banco.dibujar(muestra, { props })).replace(
    /<script\b(?![^>]*json)[^>]*>[\s\S]*?<\/script>/gu,
    '',
  );
  return `<!doctype html><html lang="es" data-volumen="2"><head><meta charset="utf-8" />
      <meta name="viewport" content="width=device-width" /><title>Prueba</title><link rel="icon" href="data:," />
      <style>${tokens}${PAGINA}</style></head><body><main>${html}</main>
      <script type="module" src="/src/ui/laboratorio/cliente.ts"></script></body></html>`;
}

export async function servirMuestra(muestra: string): Promise<Sitio> {
  const banco = await abrirBanco();
  const pagina = await dibujar(banco, muestra).finally(banco.cerrar);
  return servir(basename(muestra, '.muestra.astro'), (ruta) => Promise.resolve(ruta === '/' ? pagina : null));
}

/** Una página por mesa, en `/mesa/<id>`, con todas sus escenas. Se dibuja al pedirla: muchas veces solo se mira una. */
export async function servirMesas(): Promise<Sitio> {
  const banco = await abrirBanco();
  const sitio = await servir('mesas', async (ruta) => {
    const mesa = ruta.startsWith('/mesa/') ? ruta.slice('/mesa/'.length) : '';
    return mesa === '' ? null : dibujar(banco, '/src/ui/laboratorio/UnaMesa.muestra.astro', { mesa });
  });
  return {
    url: sitio.url,
    cerrar: async () => {
      await sitio.cerrar();
      await banco.cerrar();
    },
  };
}

/** Sirve los módulos del libro y, además, las páginas que dé `dibujarPagina` por su ruta. */
async function servir(
  nombre: string,
  dibujarPagina: (ruta: string) => Promise<string | null>,
): Promise<Sitio> {
  const configurar = getViteConfig(
    {
      // Aparte de la de `astro dev`, y una por muestra, que se prueban a la vez: si la compartieran, cada uno
      // invalidaría las dependencias del otro.
      cacheDir: `${RAIZ}.cache/vite-navegador/${nombre}`,
      server: { middlewareMode: true, hmr: false, ws: false },
      optimizeDeps: { include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-dev-runtime'] },
      appType: 'custom',
      logLevel: 'error',
    },
    { logLevel: 'error' },
  );
  const configuracion = await configurar({ command: 'serve', mode: 'test' });
  // Sin vigilar archivos, como el banco de `pruebas/editorial/banco.ts`.
  const vite = await createViteServer({
    ...configuracion,
    server: { ...configuracion.server, watch: null },
  });
  const servidor = createServer((peticion, respuesta) => {
    dibujarPagina(peticion.url ?? '').then(
      (pagina) => {
        if (pagina === null) vite.middlewares(peticion, respuesta);
        else respuesta.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(pagina);
      },
      (error: unknown) => {
        respuesta.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(error));
      },
    );
  });
  await new Promise<void>((lista) => {
    servidor.listen(0, '127.0.0.1', lista);
  });
  const direccion = servidor.address();
  if (direccion === null || typeof direccion === 'string') throw new Error('El servidor no tiene puerto');
  return {
    url: `http://127.0.0.1:${direccion.port}/`,
    cerrar: async () => {
      servidor.closeAllConnections();
      await new Promise((cerrado) => servidor.close(cerrado));
      await vite.close();
    },
  };
}
