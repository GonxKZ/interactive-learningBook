/**
 * Lo que el mapa sabe además del catálogo (`/biblioteca/mapa.json`): los capítulos, los momentos de la
 * historia, qué obra respondió a cuál y qué obras van juntas. El navegador lo pide al tocar el mapa.
 */
import type { APIRoute } from 'astro';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { catalogoYMapa } from './_libro.ts';

export const GET: APIRoute = async () => {
  const { datos } = await catalogoYMapa(await abrirBiblioteca());
  return new Response(JSON.stringify(datos), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
