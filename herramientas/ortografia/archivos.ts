/** Lee de disco las correcciones, el sello y, si hay biblioteca, el grafo original. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { CATALOGO, GRAFO, localizarBiblioteca } from './biblioteca.ts';
import { leerCorrecciones } from './correcciones.ts';
import { leerGrafo } from './grafo.ts';
import { type Entrada } from './revision.ts';
import { leerSello, sha256 } from './sello.ts';

export const RAIZ = path.resolve(import.meta.dirname, '../..');
export const CORRECCIONES = 'datos/ortografia/grafo.es.json';
export const SELLO = 'datos/ortografia/sello.json';

export interface Carga {
  readonly entrada: Entrada;
  /** Directorio de la biblioteca, o null si no está en disco. */
  readonly biblioteca: string | null;
}

/** `variable` es el valor de BIBLIOTECA_RAIZ. Si falta un archivo, el error dice cuál. */
export function cargar(variable: string | undefined): Carga {
  const correcciones = leerCorrecciones(leerJson(path.join(RAIZ, CORRECCIONES)));
  const rutaDelSello = path.join(RAIZ, SELLO);
  const sello = existsSync(rutaDelSello) ? leerSello(leerJson(rutaDelSello)) : null;
  const biblioteca = localizarBiblioteca(RAIZ, existsSync, variable);
  if (biblioteca === null) return { entrada: { correcciones, sello, original: null }, biblioteca };

  const rutaDelGrafo = path.join(biblioteca, GRAFO);
  if (!existsSync(rutaDelGrafo)) {
    throw new Error(`En la biblioteca (${biblioteca}) está ${CATALOGO}, pero falta ${GRAFO}.`);
  }
  const bytes = readFileSync(rutaDelGrafo);
  const grafo = leerGrafo(JSON.parse(bytes.toString('utf8')));
  return { entrada: { correcciones, sello, original: { grafo, sha256: sha256(bytes) } }, biblioteca };
}

function leerJson(ruta: string): unknown {
  return JSON.parse(readFileSync(ruta, 'utf8'));
}
