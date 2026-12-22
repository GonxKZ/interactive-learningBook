/**
 * A dónde lleva cada cosa que nombra la ficha de una obra o de una carpeta. Los hitos, los temas y las
 * rutas tienen su página en la historia del libro. Mientras esa página no esté en el sitio, un tema y una
 * ruta llevan a sus obras en el explorador, y un hito se queda en texto: ningún enlace acaba en un error.
 */
import { claveDeRuta, claveDeTema } from '#aplicacion/biblioteca/catalogo.ts';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { IdHiperarista, IdHito, IdRuta } from '#dominio/compartido/identificadores.ts';

const PAGINAS = Object.keys(
  import.meta.glob([
    '/src/pages/historia/[[]*[]].astro',
    '/src/pages/historia/temas/*.astro',
    '/src/pages/rutas/*.astro',
  ]),
);
const hayPaginaEn = (carpeta: string): boolean =>
  PAGINAS.some((ruta) => new RegExp(`^/src/pages/${carpeta}/\\[[^/]+\\]\\.astro$`, 'u').test(ruta));

const HAY_HITOS = hayPaginaEn('historia');
const HAY_TEMAS = hayPaginaEn('historia/temas');
const HAY_RUTAS = hayPaginaEn('rutas');

export const enlaceDeHito = (id: IdHito, base: string): string | null =>
  HAY_HITOS ? direccionDe(`hito:${id}`, base) : null;

export const enlaceDeTema = (id: IdHiperarista, base: string): string =>
  HAY_TEMAS ? direccionDe(`hiperarista:${id}`, base) : `${base}biblioteca/?tema=${claveDeTema(id)}`;

export const enlaceDeRuta = (id: IdRuta, base: string): string =>
  HAY_RUTAS ? direccionDe(`ruta:${id}`, base) : `${base}biblioteca/?ruta=${claveDeRuta(id)}&orden=lectura`;
