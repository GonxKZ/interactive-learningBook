/**
 * Lo que el mapa sabe además del catálogo (`/biblioteca/mapa.json`): los capítulos, los momentos de la
 * historia, qué obra respondió a cuál y qué obras van juntas. El navegador lo pide al tocar el mapa.
 */
import type { APIRoute } from 'astro';
import { abrirMapa } from './_mapa.ts';

export const GET: APIRoute = async () => {
  const { mapa } = await abrirMapa();
  return new Response(JSON.stringify(mapa.datos), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
