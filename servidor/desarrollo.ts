/** Los documentos en `pnpm dev`: un paso delante de Astro que contesta a `/documentos/` y a nada más. */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { documentoPedido, leerPedido } from '#aplicacion/documentos/pedido.ts';
import { prepararDocumentos } from './documentos.ts';
import type { DocumentosEnDisco } from './documentos.ts';
import { cortar, entregarTexto, rechazar } from './entregar.ts';

export type Paso = (peticion: IncomingMessage, respuesta: ServerResponse, seguir: () => void) => void;

/** `base` es la de la configuración de Astro. */
export async function documentosEnDesarrollo(base: string, documentos: DocumentosEnDisco): Promise<Paso> {
  const entregar = await prepararDocumentos(documentos);
  return (peticion, respuesta, seguir) => {
    const pedido = leerPedido(peticion.url ?? '');
    const documento = pedido === null ? null : documentoPedido(pedido, base);
    if (documento === null) {
      seguir();
      return;
    }
    if (rechazar(peticion, respuesta)) return;
    entregar(peticion, respuesta, documento)
      .then((entregado) => {
        if (!entregado) entregarTexto(respuesta, 404, 'Ese documento no está en la biblioteca.');
      })
      .catch(() => {
        cortar(respuesta);
      });
  };
}
