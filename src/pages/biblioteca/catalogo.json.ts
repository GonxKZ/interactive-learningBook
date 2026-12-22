/**
 * El índice compacto del explorador (`/biblioteca/catalogo.json`). Solo lo pide el navegador cuando el
 * lector filtra, busca, ordena, llega con filtros en la dirección o se acerca al final de las filas
 * iniciales.
 */
import type { APIRoute } from 'astro';
import { compactar } from '#aplicacion/biblioteca/catalogo.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';

export const GET: APIRoute = async () => {
  const biblioteca = await abrirBiblioteca();
  const catalogo = compactar(biblioteca);
  return new Response(JSON.stringify(catalogo), {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
};
