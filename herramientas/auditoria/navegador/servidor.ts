/**
 * Sirve el sitio construido (`dist/`) en la propia máquina, en un puerto libre, para que la auditoría
 * lo abra igual que lo abrirá un lector: con sus direcciones terminadas en barra y su página de error.
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize, resolve, sep } from 'node:path';

export interface Servidor {
  /** Como «http://127.0.0.1:41234», sin barra final. */
  readonly origen: string;
  cerrar(): Promise<void>;
}

const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.wasm': 'application/wasm',
  '.pf_meta': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_fragment': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

async function esArchivo(ruta: string): Promise<boolean> {
  try {
    return (await stat(ruta)).isFile();
  } catch {
    return false;
  }
}

async function esCarpeta(ruta: string): Promise<boolean> {
  try {
    return (await stat(ruta)).isDirectory();
  } catch {
    return false;
  }
}

export async function servirCarpeta(raiz: string): Promise<Servidor> {
  // `resolve` quita la barra final: con ella, ninguna ruta empezaría por `base + sep`.
  const base = resolve(raiz);
  const dentro = (ruta: string): boolean => ruta === base || ruta.startsWith(base + sep);

  const servidor = createServer((peticion, respuesta) => {
    void (async () => {
      const url = new URL(peticion.url ?? '/', 'http://local');
      let ruta: string;
      try {
        ruta = normalize(join(base, decodeURIComponent(url.pathname)));
      } catch {
        ruta = '';
      }
      const enviar = (estado: number, archivo: string): void => {
        respuesta.writeHead(estado, {
          'content-type': TIPOS[extname(archivo).toLowerCase()] ?? 'application/octet-stream',
          'cache-control': 'no-store',
        });
        createReadStream(archivo).pipe(respuesta);
      };
      if (ruta !== '' && dentro(ruta)) {
        if (await esArchivo(ruta)) {
          enviar(200, ruta);
          return;
        }
        if (await esCarpeta(ruta)) {
          if (!url.pathname.endsWith('/')) {
            respuesta.writeHead(301, { location: `${url.pathname}/${url.search}` });
            respuesta.end();
            return;
          }
          if (await esArchivo(join(ruta, 'index.html'))) {
            enviar(200, join(ruta, 'index.html'));
            return;
          }
        }
      }
      const error = join(base, '404.html');
      if (await esArchivo(error)) {
        enviar(404, error);
        return;
      }
      respuesta.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      respuesta.end('No existe');
    })();
  });

  await new Promise<void>((resolver) => servidor.listen(0, '127.0.0.1', resolver));
  const direccion = servidor.address();
  if (direccion === null || typeof direccion === 'string') throw new Error('El servidor no tiene puerto');
  const { port }: AddressInfo = direccion;
  return {
    origen: `http://127.0.0.1:${port}`,
    cerrar: () =>
      new Promise<void>((resolver, rechazar) => {
        servidor.closeAllConnections();
        servidor.close((error) => (error === undefined ? resolver() : rechazar(error)));
      }),
  };
}
