/**
 * El índice compacto del explorador (`/biblioteca/catalogo.json`). Solo lo pide el navegador cuando el
 * lector filtra, busca, ordena, toca el mapa, llega con filtros en la dirección o se acerca al final de las
 * filas iniciales.
 */
import type { APIRoute } from 'astro';
import { abrirMapa } from './_mapa.ts';

export const GET: APIRoute = async () => {
  const { mapa } = await abrirMapa();
  return new Response(JSON.stringify(mapa.indice.catalogo), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
