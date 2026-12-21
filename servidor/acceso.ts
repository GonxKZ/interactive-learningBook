/** Quién pregunta. Los documentos son para quien está sentado delante de esta máquina. */
import { esAnfitrionLocal } from '#aplicacion/documentos/pedido.ts';

const PROPIAS: ReadonlySet<string> = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

export interface QuienPregunta {
  readonly headers: { readonly host?: string | undefined };
  readonly socket: { readonly remoteAddress?: string | undefined; readonly localPort?: number | undefined };
}

/**
 * Mira las dos cosas. La dirección, porque `astro dev --host` escucha en toda la red; el nombre, porque un
 * sitio de fuera puede hacer que su dominio apunte aquí y preguntar desde el navegador del lector.
 */
export function esDeEstaMaquina({ headers, socket }: QuienPregunta): boolean {
  const { remoteAddress, localPort } = socket;
  return (
    remoteAddress !== undefined &&
    PROPIAS.has(remoteAddress) &&
    localPort !== undefined &&
    esAnfitrionLocal(headers.host, localPort)
  );
}
