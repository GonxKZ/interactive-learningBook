/**
 * Los rayos X del repositorio: `rayosx/<id>/`, con su manifiesto, el archivo de la construcción y, cuando
 * `pnpm rayosx` lo ha generado, `capas.json`.
 */
import { readdir, readFile } from 'node:fs/promises';
import type { Dirent } from 'node:fs';
import { join } from 'node:path';
import { queSeRadiografia } from '#dominio/evidencia/huella.ts';
import { defectosDeRadiografia } from '#dominio/evidencia/radiografia.ts';
import type { CarpetaDeRadiografia } from '#dominio/evidencia/radiografia.ts';
import { defectosDeRayosX } from '#dominio/evidencia/rayosx.ts';
import { archivosDe, esFalta, huellaDe, leerJson, nombresDeEstaMaquina, sha256 } from './carpetas.ts';
import { leerCapas, leerManifiestoDeRayosX } from './esquemas.ts';

export type LecturaDeRayosX =
  | { readonly bien: true; readonly carpeta: CarpetaDeRadiografia }
  | { readonly bien: false; readonly defectos: readonly string[] };

export const carpetaDeRayosX = (raiz: string, id: string): string => join(raiz, 'rayosx', id);

export async function leerRayosX(
  raiz: string,
  id: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<LecturaDeRayosX> {
  const carpeta = carpetaDeRayosX(raiz, id);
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
  const manifiesto = leido.valor;
  const presentes = await archivosDe(carpeta);
  const { archivo } = manifiesto;
  const bytes = presentes.includes(archivo) ? await readFile(join(carpeta, archivo)) : null;
  const guardadas = await leerJson(join(carpeta, 'capas.json'));
  const capas = ((): CarpetaDeRadiografia['capas'] => {
    if (guardadas.estado !== 'leido') return guardadas;
    const validas = leerCapas(guardadas.valor);
    return validas.bien
      ? { estado: 'leido', valor: validas.valor }
      : { estado: 'ilegible', motivo: validas.motivo };
  })();
  return {
    bien: true,
    carpeta: {
      id,
      manifiesto,
      presentes,
      codigo: bytes === null ? null : bytes.toString('utf8'),
      capas,
      huella:
        bytes === null
          ? null
          : huellaDe(queSeRadiografia(manifiesto), [{ nombre: archivo, huella: sha256(bytes) }]),
      nombresDeLaMaquina,
    },
  };
}

/** Los rayos X que hay y lo que sobra en rayosx/. */
export async function buscarRayosX(
  raiz: string,
): Promise<{ readonly ids: readonly string[]; readonly sueltos: readonly string[] }> {
  const base = join(raiz, 'rayosx');
  let entradas: readonly Dirent[];
  try {
    entradas = await readdir(base, { withFileTypes: true });
  } catch (error) {
    if (esFalta(error)) return { ids: [], sueltos: [] };
    throw error;
  }
  const ids: string[] = [];
  const sueltos: string[] = [];
  for (const entrada of [...entradas].sort((una, otra) => (una.name < otra.name ? -1 : 1))) {
    const suya =
      entrada.isDirectory() && (await archivosDe(join(base, entrada.name))).includes('manifiesto.json');
    (suya ? ids : sueltos).push(entrada.name);
  }
  return { ids, sueltos };
}

/** Todo lo que está mal en los rayos X del repositorio, con la carpeta delante. */
export async function revisarRayosX(
  raiz: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<readonly string[]> {
  const { ids, sueltos } = await buscarRayosX(raiz);
  const problemas = sueltos.map(
    (nombre) =>
      `rayosx/${nombre}: no es la carpeta de unos rayos X, porque le falta manifiesto.json; bórralo o escribe su manifiesto`,
  );
  for (const id of ids) {
    const lectura = await leerRayosX(raiz, id, nombresDeLaMaquina);
    const defectos = ((): readonly string[] => {
      if (!lectura.bien) return lectura.defectos;
      // Que no se haya generado todavía es un aviso: un capítulo puede llegar antes que sus capas.
      const { carpeta } = lectura;
      return carpeta.capas.estado === 'falta' ? defectosDeRayosX(carpeta) : defectosDeRadiografia(carpeta);
    })();
    problemas.push(...defectos.map((defecto) => `rayosx/${id}: ${defecto}`));
  }
  return problemas;
}

/** Los rayos X a los que les falta `capas.json`, con la orden que lo genera. */
export async function rayosXSinGenerar(raiz: string): Promise<readonly string[]> {
  const avisos: string[] = [];
  for (const id of (await buscarRayosX(raiz)).ids) {
    const lectura = await leerRayosX(raiz, id);
    if (lectura.bien && lectura.carpeta.capas.estado === 'falta') {
      avisos.push(`rayosx/${id}: falta capas.json, y la página lo deja en obras: «pnpm rayosx ${id}»`);
    }
  }
  return avisos;
}
