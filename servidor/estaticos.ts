/** El libro construido (`dist/`), con sus páginas, su caché y su compresión. */
import { readdir, realpath } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import type { Pedido } from '#aplicacion/documentos/pedido.ts';
import { CODIFICACIONES, codificacionAceptada } from '#aplicacion/documentos/respuesta.ts';
import { abrirArchivo } from './archivos.ts';
import type { ArchivoAbierto } from './archivos.ts';
import { crearComprimidos } from './comprimir.ts';
import { entregarArchivo, entregarBytes, entregarTexto } from './entregar.ts';

const UTF8 = '; charset=utf-8';
const TIPOS: ReadonlyMap<string, string> = new Map([
  ['.html', `text/html${UTF8}`],
  ['.css', `text/css${UTF8}`],
  ['.js', `text/javascript${UTF8}`],
  ['.mjs', `text/javascript${UTF8}`],
  ['.json', 'application/json'],
  ['.webmanifest', 'application/manifest+json'],
  ['.svg', 'image/svg+xml'],
  ['.txt', `text/plain${UTF8}`],
  ['.xml', 'application/xml'],
  ['.wasm', 'application/wasm'],
  ['.png', 'image/png'],
  ['.jpg', 'image/jpeg'],
  ['.webp', 'image/webp'],
  ['.avif', 'image/avif'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
]);
const SE_COMPRIMEN: ReadonlySet<string> = new Set([
  '.html',
  '.css',
  '.js',
  '.mjs',
  '.json',
  '.webmanifest',
  '.svg',
  '.txt',
  '.xml',
]);
/** Por debajo de lo que cabe en un paquete no se gana nada. */
const MINIMO_PARA_COMPRIMIR = 1400;

/** Astro la pone en `_astro/`; las fuentes la llevan en el nombre. */
const LLEVA_HUELLA = /^_astro\/|\.[0-9a-f]{10}\.woff2$/u;

/**
 * El libro trae sus programas y sus hojas dentro de la página o en su carpeta, y no pide nada a nadie.
 * El buscador es un programa de WebAssembly.
 */
const POLITICA = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const A_LA_VEZ = 4;

export interface Estaticos {
  /** `pedido` es null si solo queda contestar con la página de error. */
  readonly entregar: (
    peticion: IncomingMessage,
    respuesta: ServerResponse,
    pedido: Pedido | null,
  ) => Promise<void>;
  /** Comprime todo de antemano, para que la primera visita no espere. Devuelve cuántos archivos. */
  readonly calentar: () => Promise<number>;
}

const conviene = (ruta: string, { bytes }: ArchivoAbierto): boolean =>
  SE_COMPRIMEN.has(extname(ruta)) && bytes >= MINIMO_PARA_COMPRIMIR;

export async function prepararEstaticos(sitio: string): Promise<Estaticos> {
  const raiz = await realpath(sitio);
  const comprimidos = crearComprimidos();

  /** Contesta con el archivo y lo cierra. */
  async function enviar(
    peticion: IncomingMessage,
    respuesta: ServerResponse,
    estado: 200 | 404,
    ruta: string,
    abierto: ArchivoAbierto,
  ): Promise<void> {
    const seComprime = conviene(ruta, abierto);
    const cabeceras = {
      'content-type': TIPOS.get(extname(ruta)) ?? 'application/octet-stream',
      'cache-control': LLEVA_HUELLA.test(ruta) ? 'public, max-age=31536000, immutable' : 'no-cache',
      'content-security-policy': POLITICA,
      ...(seComprime ? { vary: 'Accept-Encoding' } : {}),
    };
    // Los trozos se cuentan sobre el archivo tal cual: si se pide uno, va sin comprimir.
    const codificacion =
      seComprime && peticion.headers.range === undefined
        ? codificacionAceptada(peticion.headers['accept-encoding'])
        : null;
    try {
      if (codificacion === null) {
        await entregarArchivo(peticion, respuesta, estado, abierto, cabeceras);
        return;
      }
      const { version, manejador } = abierto;
      const bytes = await comprimidos.dar(ruta, version, codificacion, () => manejador.readFile());
      entregarBytes(peticion, respuesta, estado, bytes, {
        ...cabeceras,
        'content-encoding': codificacion,
        etag: `"${version}-${codificacion}"`,
      });
    } finally {
      await abierto.manejador.close();
    }
  }

  return {
    async entregar(peticion, respuesta, pedido) {
      if (pedido !== null) {
        const { ruta, carpeta, consulta } = pedido;
        const indice = ruta === '' ? 'index.html' : `${ruta}/index.html`;
        const buscado = carpeta ? indice : ruta;
        const abierto = await abrirArchivo(raiz, buscado);
        if (abierto !== null) {
          await enviar(peticion, respuesta, 200, buscado, abierto);
          return;
        }
        const pagina = carpeta ? null : await abrirArchivo(raiz, indice);
        if (pagina !== null) {
          await pagina.manejador.close();
          const destino = ruta
            .split('/')
            .map((tramo) => encodeURIComponent(tramo))
            .join('/');
          entregarTexto(respuesta, 308, '', { location: `/${destino}/${consulta}` });
          return;
        }
      }
      const error = await abrirArchivo(raiz, '404.html');
      if (error === null) entregarTexto(respuesta, 404, 'No está.');
      else await enviar(peticion, respuesta, 404, '404.html', error);
    },

    async calentar() {
      const entradas = await readdir(raiz, { recursive: true, withFileTypes: true });
      const rutas = entradas
        .filter((entrada) => entrada.isFile())
        .map((entrada) => relative(raiz, join(entrada.parentPath, entrada.name)).split(sep).join('/'))
        .filter((ruta) => SE_COMPRIMEN.has(extname(ruta)));
      let cuantos = 0;
      const pendientes = rutas.values();
      await Promise.all(
        Array.from({ length: A_LA_VEZ }, async () => {
          for (const ruta of pendientes) {
            const abierto = await abrirArchivo(raiz, ruta);
            if (abierto === null) continue;
            try {
              if (!conviene(ruta, abierto)) continue;
              const contenido = await abierto.manejador.readFile();
              for (const una of CODIFICACIONES)
                await comprimidos.dar(ruta, abierto.version, una, () => Promise.resolve(contenido));
              cuantos += 1;
            } finally {
              await abierto.manejador.close();
            }
          }
        }),
      );
      return cuantos;
    },
  };
}
