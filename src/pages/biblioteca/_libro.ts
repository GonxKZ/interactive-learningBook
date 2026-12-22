/**
 * Lo que las páginas de la biblioteca necesitan del libro: su plan, qué capítulos ya se pueden leer y por
 * qué respondió cada obra a la anterior. Astro no hace página de los archivos que empiezan por «_».
 */
import { getCollection } from 'astro:content';
import { compactar } from '#aplicacion/biblioteca/catalogo.ts';
import type { CatalogoCompacto } from '#aplicacion/biblioteca/catalogo.ts';
import { prepararDatosDelMapa } from '#aplicacion/biblioteca/mapa/datos.ts';
import type { DatosDelMapa } from '#aplicacion/biblioteca/mapa/datos.ts';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import volumen1 from '#contenido/plan/volumen-1.ts';
import volumen2 from '#contenido/plan/volumen-2.ts';
import volumen3 from '#contenido/plan/volumen-3.ts';
import volumen4 from '#contenido/plan/volumen-4.ts';
import volumen5 from '#contenido/plan/volumen-5.ts';
import volumen6 from '#contenido/plan/volumen-6.ts';
import volumen7 from '#contenido/plan/volumen-7.ts';
import volumen8 from '#contenido/plan/volumen-8.ts';
import respuestas from '#datos/textos/respuestas.json' with { type: 'json' };
import type { IdArista, IdCapitulo } from '#dominio/compartido/identificadores.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

export const PLAN: readonly PlanDeVolumen[] = [
  volumen1,
  volumen2,
  volumen3,
  volumen4,
  volumen5,
  volumen6,
  volumen7,
  volumen8,
];

const esIdArista = (valor: string): valor is IdArista => valor.startsWith('e-');

/** Por qué respondió cada obra a la anterior, por el vínculo del grafo que las une. */
export const POR_QUE: ReadonlyMap<IdArista, string> = new Map(
  Object.entries(respuestas).flatMap(([id, porQue]) => (esIdArista(id) ? [[id, porQue]] : [])),
);

export async function capitulosEscritos(): Promise<ReadonlySet<IdCapitulo>> {
  return new Set((await getCollection('capitulos')).map(({ id }) => id));
}

export async function catalogoYMapa(
  biblioteca: Biblioteca,
): Promise<{ readonly catalogo: CatalogoCompacto; readonly datos: DatosDelMapa }> {
  const catalogo = compactar(biblioteca, PLAN);
  return {
    catalogo,
    datos: prepararDatosDelMapa(biblioteca, PLAN, catalogo, POR_QUE, await capitulosEscritos()),
  };
}
