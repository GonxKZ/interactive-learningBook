/**
 * El mapa de la biblioteca, preparado una sola vez para todas sus páginas: el explorador, los dos archivos
 * que pide el navegador y la ficha de cada obra. Astro no hace página de los archivos que empiezan por «_».
 */
import { getCollection } from 'astro:content';
import { compactar } from '#aplicacion/biblioteca/catalogo.ts';
import { indexar } from '#aplicacion/biblioteca/indice.ts';
import { prepararDatosDelMapa } from '#aplicacion/biblioteca/mapa/datos.ts';
import { prepararMapa } from '#aplicacion/biblioteca/mapa/mapa.ts';
import type { Mapa } from '#aplicacion/biblioteca/mapa/mapa.ts';
import { leerRespuestas } from '#aplicacion/biblioteca/mapa/respuestas.ts';
import type { Biblioteca, Contenido } from '#aplicacion/libro/libro.ts';
import respuestas from '#datos/textos/respuestas.json' with { type: 'json' };
import { abrirLibro } from '#ui/composicion/libro.ts';

export interface MapaAbierto {
  readonly biblioteca: Biblioteca;
  readonly plan: Contenido['plan'];
  readonly mapa: Mapa;
}

// En desarrollo, al guardar un archivo del libro llega otro contenido y el mapa se vuelve a preparar.
const preparados = new WeakMap<Contenido, MapaAbierto>();

export async function abrirMapa(): Promise<MapaAbierto> {
  const { biblioteca, contenido } = await abrirLibro();
  const { plan } = contenido;
  const guardado = preparados.get(contenido);
  if (guardado !== undefined) return guardado;
  // Los mismos de los que sale la página de cada capítulo: así ningún enlace lleva a una que no existe.
  const escritos = new Set((await getCollection('capitulos')).map(({ id }) => id));
  const catalogo = compactar(biblioteca, plan);
  const datos = prepararDatosDelMapa(biblioteca, plan, catalogo, leerRespuestas(respuestas), escritos);
  const abierto = { biblioteca, plan, mapa: prepararMapa(indexar(catalogo), datos) };
  preparados.set(contenido, abierto);
  return abierto;
}
