/**
 * Con qué pruebas se mide la mutación de unos archivos: las de su carpeta, las que los importan directamente y, si son de
 * pocas mesas, el arnés que pasa por ellas.
 *
 * Stryker busca por su cuenta todas las que llegan a un archivo, por lejos que estén. En lo que usa el libro entero son
 * miles, y solo pasarlas una vez lleva más tiempo del que hay. Con menos pruebas puede quedar vivo un mutante que otra
 * habría visto, pero nunca al revés: lo que sale no es mejor de lo que hay.
 */
import { globSync } from 'node:fs';
import { posix } from 'node:path';
import { lectorDeImportados } from './mesas-afectadas.ts';

const PRUEBAS = '{src,herramientas,integraciones,servidor,pruebas}/**/*.{prueba,propiedades}.{ts,tsx}';
export const ARNES_DE_LAS_MESAS = 'pruebas/laboratorio/mesas.propiedades.ts';
/** Con más, pasar el arnés contra cada mutante no acaba nunca. */
const POCAS_MESAS = 3;

export function pruebasCercanas(
  mutados: readonly string[],
  mesas: readonly string[],
  pruebas: readonly string[],
  importadosPor: (ruta: string) => readonly string[],
): readonly string[] {
  const carpetas = new Set(mutados.map((ruta) => `${posix.dirname(ruta)}/`));
  const deSuCarpeta = (prueba: string): boolean =>
    [...carpetas].some((carpeta) => prueba.startsWith(carpeta));
  const losImporta = (prueba: string): boolean =>
    importadosPor(prueba).some((importado) => mutados.includes(importado));
  const conArnes = mesas.length > 0 && mesas.length <= POCAS_MESAS;
  return pruebas
    .filter((prueba) =>
      prueba === ARNES_DE_LAS_MESAS ? conArnes : deSuCarpeta(prueba) || losImporta(prueba),
    )
    .toSorted();
}

export const pruebasCercanasA = (mutados: readonly string[], mesas: readonly string[]): readonly string[] =>
  pruebasCercanas(mutados, mesas, globSync(PRUEBAS), lectorDeImportados());
