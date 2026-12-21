/** Contestar una petición con un archivo: entero, un trozo o nada, si quien pide ya lo tiene. */
import type { IncomingMessage, OutgoingHttpHeaders, ServerResponse } from 'node:http';
import { pipeline } from 'node:stream/promises';
import { coincideLaEtiqueta, leerRango } from '#aplicacion/documentos/respuesta.ts';
import type { ArchivoAbierto } from './archivos.ts';

/**
 * Si quien pide ya tiene esta versión. La página de error se manda siempre: un 304 o un trozo dirían que
 * lo que se pedía existe.
 */
const yaLoTiene = (peticion: IncomingMessage, estado: 200 | 404, etiqueta: string): boolean =>
  estado === 200 && coincideLaEtiqueta(peticion.headers['if-none-match'], etiqueta);

/** Las que lleva todo lo que sale de aquí. */
export const CABECERAS_DE_SEGURIDAD = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
} as const;

export function entregarTexto(
  respuesta: ServerResponse,
  estado: number,
  texto: string,
  cabeceras: OutgoingHttpHeaders = {},
): void {
  respuesta.writeHead(estado, {
    ...CABECERAS_DE_SEGURIDAD,
    'content-type': 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
    ...cabeceras,
  });
  respuesta.end(texto);
}

/** Lo que ya está en memoria, como una página comprimida. */
export function entregarBytes(
  peticion: IncomingMessage,
  respuesta: ServerResponse,
  estado: 200 | 404,
  bytes: Uint8Array,
  cabeceras: OutgoingHttpHeaders & { readonly etag: string },
): void {
  if (yaLoTiene(peticion, estado, cabeceras.etag)) {
    respuesta.writeHead(304, { ...CABECERAS_DE_SEGURIDAD, ...cabeceras }).end();
    return;
  }
  respuesta.writeHead(estado, {
    ...CABECERAS_DE_SEGURIDAD,
    ...cabeceras,
    'content-length': bytes.byteLength,
  });
  respuesta.end(peticion.method === 'HEAD' ? undefined : bytes);
}

/** El archivo, del disco a la red sin pasar entero por la memoria. Quien lo ha abierto lo cierra. */
export async function entregarArchivo(
  peticion: IncomingMessage,
  respuesta: ServerResponse,
  estado: 200 | 404,
  { manejador, bytes, version }: ArchivoAbierto,
  cabeceras: OutgoingHttpHeaders,
): Promise<void> {
  const etag = `"${version}"`;
  const comunes = { ...CABECERAS_DE_SEGURIDAD, 'accept-ranges': 'bytes', etag, ...cabeceras };
  if (yaLoTiene(peticion, estado, etag)) {
    respuesta.writeHead(304, comunes).end();
    return;
  }
  const condicion = peticion.headers['if-range'];
  const vale = estado === 200 && (condicion === undefined || condicion === etag);
  const rango = leerRango(vale ? peticion.headers.range : undefined, bytes);
  if (rango.clase === 'imposible') {
    respuesta.writeHead(416, { ...comunes, 'content-range': `bytes */${bytes}`, 'content-length': 0 }).end();
    return;
  }
  const entero = rango.clase === 'entero';
  const desde = entero ? 0 : rango.desde;
  const hasta = entero ? bytes - 1 : rango.hasta;
  respuesta.writeHead(entero ? estado : 206, {
    ...comunes,
    'content-length': hasta - desde + 1,
    ...(entero ? {} : { 'content-range': `bytes ${desde}-${hasta}/${bytes}` }),
  });
  if (peticion.method === 'HEAD' || bytes === 0) {
    respuesta.end();
    return;
  }
  await pipeline(manejador.createReadStream({ start: desde, end: hasta, autoClose: false }), respuesta);
}
