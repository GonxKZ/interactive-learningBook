/**
 * Dónde está la biblioteca primaria, si la hay (docs/adr/0003-biblioteca-externa-e-instantanea.md).
 *
 * Manda la variable BIBLIOTECA_RAIZ. Sin ella, se sube desde `inicio` hasta encontrar un directorio
 * con CATALOGO_MAESTRO.json. Devuelve null cuando no hay biblioteca, que es lo normal en la
 * integración continua. Cuando el paquete de la biblioteca tenga su propio localizador, este sobra.
 */
import path from 'node:path';

export const CATALOGO = 'CATALOGO_MAESTRO.json';
export const GRAFO = 'GRAFO_RELACIONAL_Y_CRONOLOGIA.json';

export function localizarBiblioteca(
  inicio: string,
  existe: (ruta: string) => boolean,
  variable: string | undefined,
): string | null {
  if (variable !== undefined && variable !== '') {
    return existe(path.join(variable, CATALOGO)) ? variable : null;
  }
  let directorio = path.resolve(inicio);
  while (!existe(path.join(directorio, CATALOGO))) {
    const padre = path.dirname(directorio);
    if (padre === directorio) return null;
    directorio = padre;
  }
  return directorio;
}
