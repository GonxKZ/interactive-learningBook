/**
 * Los rayos X del repositorio: `rayosx/<id>/manifiesto.json` y el archivo que declara. Hasta que
 * `pnpm rayosx` genere `capas.json`, se revisa lo que se puede ver sin generar nada.
 */
import type { Dirent } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defectosDeRayosX } from '#dominio/evidencia/rayosx.ts';
import type { CarpetaDeRayosX } from '#dominio/evidencia/rayosx.ts';
import { archivosDe, esFalta, leerJson } from './carpetas.ts';
import { leerManifiestoDeRayosX } from './esquemas.ts';

export type LecturaDeRayosX =
  | { readonly bien: true; readonly carpeta: CarpetaDeRayosX }
  | { readonly bien: false; readonly defectos: readonly string[] };

export async function leerRayosX(raiz: string, id: string): Promise<LecturaDeRayosX> {
  const carpeta = join(raiz, 'rayosx', id);
  const datos = await leerJson(join(carpeta, 'manifiesto.json'));
  if (datos.estado === 'falta') {
    return { bien: false, defectos: [`no hay ningunos rayos X «${id}»: falta su manifiesto.json`] };
  }
  if (datos.estado === 'ilegible') {
    return { bien: false, defectos: [`manifiesto.json no es JSON válido (${datos.motivo})`] };
  }
  const leido = leerManifiestoDeRayosX(datos.valor);
  if (!leido.bien) {
    return { bien: false, defectos: [`manifiesto.json no encaja con lo esperado (${leido.motivo})`] };
  }
  const presentes = await archivosDe(carpeta);
  const { archivo } = leido.valor;
  const codigo = presentes.includes(archivo) ? await readFile(join(carpeta, archivo), 'utf8') : null;
  return { bien: true, carpeta: { id, manifiesto: leido.valor, presentes, codigo } };
}

/** Todo lo que está mal en los rayos X del repositorio, con la carpeta delante. */
export async function revisarRayosX(raiz: string): Promise<readonly string[]> {
  const base = join(raiz, 'rayosx');
  let entradas: readonly Dirent[];
  try {
    entradas = await readdir(base, { withFileTypes: true });
  } catch (error) {
    if (esFalta(error)) return [];
    throw error;
  }
  const problemas: string[] = [];
  for (const entrada of [...entradas].sort((una, otra) => (una.name < otra.name ? -1 : 1))) {
    const nombre = entrada.name;
    if (!entrada.isDirectory() || !(await archivosDe(join(base, nombre))).includes('manifiesto.json')) {
      problemas.push(
        `rayosx/${nombre}: no es la carpeta de unos rayos X, porque le falta manifiesto.json; bórralo o escribe su manifiesto`,
      );
      continue;
    }
    const lectura = await leerRayosX(raiz, nombre);
    const defectos = lectura.bien ? defectosDeRayosX(lectura.carpeta) : lectura.defectos;
    problemas.push(...defectos.map((defecto) => `rayosx/${nombre}: ${defecto}`));
  }
  return problemas;
}
