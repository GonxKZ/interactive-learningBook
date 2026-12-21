/**
 * Dónde está la biblioteca primaria (ADR 0003). Nunca se escribe su ruta: se busca subiendo por las
 * carpetas hasta encontrar `CATALOGO_MAESTRO.json`, o se indica con `BIBLIOTECA_RAIZ`. Si la variable
 * apunta a un sitio sin catálogo (`BIBLIOTECA_RAIZ=/no/existe`), no hay biblioteca y se usa la instantánea.
 */
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

export const CATALOGO = 'CATALOGO_MAESTRO.json';

export function localizarBiblioteca(
  entorno: Readonly<Record<string, string | undefined>>,
  desde: string,
  existe: (ruta: string) => boolean = existsSync,
): string | null {
  const indicada = entorno['BIBLIOTECA_RAIZ'];
  if (indicada !== undefined && indicada !== '') {
    const raiz = resolve(desde, indicada);
    return existe(join(raiz, CATALOGO)) ? raiz : null;
  }
  for (let carpeta = resolve(desde); ; carpeta = dirname(carpeta)) {
    if (existe(join(carpeta, CATALOGO))) return carpeta;
    if (dirname(carpeta) === carpeta) return null;
  }
}
