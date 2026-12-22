/**
 * El índice compacto del explorador (`/biblioteca/catalogo.json`). Solo lo pide el navegador cuando el
 * lector filtra, busca, ordena, toca el mapa, llega con filtros en la dirección o se acerca al final de las
 * filas iniciales.
 */
import type { APIRoute } from 'astro';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { catalogoYMapa } from './_libro.ts';

export const GET: APIRoute = async () => {
  const { catalogo } = await catalogoYMapa(await abrirBiblioteca());
  return new Response(JSON.stringify(catalogo), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
