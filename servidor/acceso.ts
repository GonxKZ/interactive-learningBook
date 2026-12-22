/** Quién pregunta. Los documentos son para quien está sentado delante de esta máquina. */
import { esAnfitrionLocal, loPideElLibro } from '#aplicacion/documentos/pedido.ts';
import type { Procedencia } from '#aplicacion/documentos/pedido.ts';

const PROPIAS: ReadonlySet<string> = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

export interface QuienPregunta {
  readonly headers: Procedencia & { readonly host?: string | undefined };
  readonly socket: { readonly remoteAddress?: string | undefined; readonly localPort?: number | undefined };
}

/**
 * Mira tres cosas. La dirección, porque `astro dev --host` escucha en toda la red. El nombre, porque un sitio
 * de fuera puede hacer que su dominio apunte aquí y preguntar desde el navegador del lector. Y quién lo pide,
 * porque ese sitio también puede preguntar por 127.0.0.1 sin disimulo.
 */
export function esDeEstaMaquina({ headers, socket }: QuienPregunta): boolean {
  const { remoteAddress, localPort } = socket;
  return (
    remoteAddress !== undefined &&
    PROPIAS.has(remoteAddress) &&
    localPort !== undefined &&
    headers.host !== undefined &&
    esAnfitrionLocal(headers.host, localPort) &&
    loPideElLibro(headers, headers.host)
  );
}
