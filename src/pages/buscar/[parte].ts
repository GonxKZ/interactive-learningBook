/** Cada parte del índice de nombres, en `/buscar/nombres-N.bin`. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { publicarIndice } from '#infra/busqueda/publicar.ts';
import type { ArchivoDelIndice } from '#infra/busqueda/publicar.ts';
import { nombradosDelSitio } from '#ui/composicion/nombrados.ts';

interface Props extends Record<string, unknown> {
  readonly bytes: ArchivoDelIndice['bytes'];
}

export const getStaticPaths = (async () =>
  publicarIndice(await nombradosDelSitio()).map(({ nombre, bytes }) => ({
    params: { parte: nombre },
    props: { bytes } satisfies Props,
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<Props> = ({ props }) =>
  new Response(props.bytes, { headers: { 'content-type': 'application/octet-stream' } });
