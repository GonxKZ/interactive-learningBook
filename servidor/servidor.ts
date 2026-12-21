/**
 * El libro y los documentos de la biblioteca, en esta máquina y solo en ella (ADR 0003, punto 4). Escucha
 * en 127.0.0.1, solo deja leer y no contesta a quien llega con el nombre de otro sitio.
 */
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { leerPedido } from '#aplicacion/documentos/pedido.ts';
import { esDeEstaMaquina } from './acceso.ts';
import { prepararDocumentos } from './documentos.ts';
import type { DocumentosEnDisco } from './documentos.ts';
import { entregarTexto } from './entregar.ts';
import { prepararEstaticos } from './estaticos.ts';

const ESTA_MAQUINA = '127.0.0.1';
const DOCUMENTOS = 'documentos/';

export interface OpcionesDelServidor {
  /** Carpeta del libro construido. */
  readonly sitio: string;
  /** Cero para que elija el sistema. */
  readonly puerto: number;
  /** `null` si aquí no está la biblioteca. */
  readonly documentos: DocumentosEnDisco | null;
}

export interface Servidor {
  readonly origen: string;
  readonly puerto: number;
  readonly calentar: () => Promise<number>;
  readonly cerrar: () => Promise<void>;
}

export async function servir({ sitio, puerto, documentos }: OpcionesDelServidor): Promise<Servidor> {
  const estaticos = await prepararEstaticos(sitio);
  const entregarDocumento = documentos === null ? null : await prepararDocumentos(documentos);

  async function contestar(peticion: IncomingMessage, respuesta: ServerResponse): Promise<void> {
    if (!esDeEstaMaquina(peticion)) {
      entregarTexto(respuesta, 403, 'Este servidor solo contesta a esta máquina.');
      return;
    }
    if (peticion.method !== 'GET' && peticion.method !== 'HEAD') {
      entregarTexto(respuesta, 405, 'Aquí solo se puede leer.', { allow: 'GET, HEAD' });
      return;
    }
    const pedido = leerPedido(peticion.url ?? '');
    if (pedido === null) {
      entregarTexto(respuesta, 400, 'La dirección no es correcta.');
      return;
    }
    const { ruta, carpeta } = pedido;
    if (!ruta.startsWith(DOCUMENTOS)) {
      await estaticos.entregar(peticion, respuesta, pedido);
      return;
    }
    const entregado =
      !carpeta && (await entregarDocumento?.(peticion, respuesta, ruta.slice(DOCUMENTOS.length)));
    if (entregado !== true) await estaticos.entregar(peticion, respuesta, null);
  }

  const servidor = createServer((peticion, respuesta) => {
    contestar(peticion, respuesta).catch(() => {
      // Quien pedía se ha ido a medias, o el archivo ha desaparecido mientras se leía.
      if (respuesta.headersSent) respuesta.destroy();
      else entregarTexto(respuesta, 500, 'No se ha podido leer.');
    });
  });
  await new Promise<void>((listo, fallo) => {
    servidor.once('error', fallo).listen(puerto, ESTA_MAQUINA, listo);
  });
  const direccion = servidor.address();
  if (direccion === null || typeof direccion === 'string') throw new Error('El servidor no tiene puerto.');

  return {
    origen: `http://${ESTA_MAQUINA}:${direccion.port}`,
    puerto: direccion.port,
    calentar: estaticos.calentar,
    cerrar: () =>
      new Promise<void>((listo, fallo) => {
        servidor.close((error) => (error === undefined ? listo() : fallo(error)));
        servidor.closeAllConnections();
      }),
  };
}
