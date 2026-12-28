/** Los grabados de la primera doble página, cada uno en su archivo. */
import type { APIRoute, GetStaticPaths } from 'astro';
import { archivoDeLamina } from '#ui/apertura/lamina.ts';
import type { CualLamina, Tema } from '#ui/apertura/lamina.ts';

const CUALES: readonly CualLamina[] = ['ancha', 'de-pie', 'taza'];
const TEMAS: readonly Tema[] = ['claro', 'oscuro'];

interface Cual {
  readonly cual: CualLamina;
  readonly tema: Tema;
}

export const getStaticPaths = (() =>
  CUALES.flatMap((cual) =>
    TEMAS.map((tema) => ({ params: { lamina: `${cual}-${tema}` }, props: { cual, tema } })),
  )) satisfies GetStaticPaths;

export const GET: APIRoute<Cual> = ({ props }) =>
  new Response(archivoDeLamina(props.cual, props.tema), { headers: { 'Content-Type': 'image/svg+xml' } });
