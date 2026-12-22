/**
 * Lee de disco las correcciones y los textos originales del grafo. Los originales salen de la instantánea
 * de la biblioteca (`datos/instantanea/`), que está en el repositorio y trae su sello: así cada corrección
 * se compara igual en la integración continua que en una máquina con la biblioteca.
 */
import path from 'node:path';
import {
  CARPETA_DE_LA_INSTANTANEA,
  leerInstantanea,
} from '../../src/infrastructure/biblioteca/instantanea.ts';
import { leerCarpeta, leerTexto } from '../../src/infrastructure/biblioteca/disco.ts';
import { leerCorrecciones } from './correcciones.ts';
import { leerGrafo } from './grafo.ts';
import { type Entrada } from './revision.ts';

export const CORRECCIONES = 'datos/ortografia/grafo.es.json';

/** Si falta un archivo o la instantánea no corresponde a su sello, el error dice cuál. */
export async function cargar(repositorio: string): Promise<Entrada> {
  const texto = await leerTexto(path.join(repositorio, CORRECCIONES));
  if (texto === null) throw new Error(`Falta ${CORRECCIONES}.`);
  const instantanea = leerInstantanea(await leerCarpeta(path.join(repositorio, CARPETA_DE_LA_INSTANTANEA)));
  if (!instantanea.ok) throw new Error(instantanea.problemas.join('\n✗ '));
  const { carpetas, hitos, aristas, hiperaristas, rutas } = instantanea.valor.datos;
  return {
    correcciones: leerCorrecciones(JSON.parse(texto)),
    grafo: leerGrafo({
      folders: carpetas,
      milestones: hitos,
      edges: aristas,
      hyperedges: hiperaristas,
      reading_tracks: rutas,
    }),
  };
}
