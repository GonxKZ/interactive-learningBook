/**
 * Las ejecuciones grabadas del repositorio: `ejemplos/<capítulo>/<nombre>/ejecucion.json`.
 */
import { join } from 'node:path';
import { defectosDeEjecucion } from '#dominio/evidencia/ejecucion.ts';
import type { CarpetaDeEjecucion } from '#dominio/evidencia/ejecucion.ts';
import { queSeObserva } from '#dominio/evidencia/huella.ts';
import {
  buscarEjemplos,
  carpetaDeEjemplo,
  huellaDe,
  leerEjemplo,
  leerJson,
  nombresDeEstaMaquina,
  sha256,
} from './carpetas.ts';
import { leerEjecucionGuardada } from './esquemas.ts';

export type LecturaDeEjecucion =
  | { readonly bien: true; readonly carpeta: CarpetaDeEjecucion }
  | { readonly bien: false; readonly defectos: readonly string[] };

/** Lee todo lo que hace falta para juzgar la ejecución de un ejemplo. No juzga: eso lo hace el dominio. */
export async function leerEjecucion(
  raiz: string,
  id: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<LecturaDeEjecucion> {
  const lectura = await leerEjemplo(raiz, id, nombresDeLaMaquina);
  if (!lectura.bien) return lectura;
  const { manifiesto } = lectura.carpeta;
  const observado = queSeObserva(manifiesto);
  const completas = manifiesto.archivos.every((archivo) => lectura.bytes.has(archivo));
  const huella =
    observado === null || !completas
      ? null
      : huellaDe(
          observado,
          manifiesto.archivos.map((nombre) => ({ nombre, huella: sha256(lectura.bytes.get(nombre) ?? '') })),
        );
  const guardada = await leerJson(join(carpetaDeEjemplo(raiz, id), 'ejecucion.json'));
  const ejecucion = ((): CarpetaDeEjecucion['ejecucion'] => {
    if (guardada.estado !== 'leido') return guardada;
    const valida = leerEjecucionGuardada(guardada.valor);
    return valida.bien
      ? { estado: 'leido', valor: valida.valor }
      : { estado: 'ilegible', motivo: valida.motivo };
  })();
  return {
    bien: true,
    carpeta: { id, manifiesto, fuentes: lectura.fuentes, ejecucion, huella, nombresDeLaMaquina },
  };
}

/**
 * Todo lo que está mal en las ejecuciones grabadas del repositorio, con la carpeta delante. Lo que está
 * mal en el propio ejemplo lo dice `revisarEjemplos`.
 */
export async function revisarEjecuciones(
  raiz: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<readonly string[]> {
  const { ejemplos } = await buscarEjemplos(raiz);
  const problemas: string[] = [];
  for (const id of ejemplos) {
    const lectura = await leerEjecucion(raiz, id, nombresDeLaMaquina);
    if (!lectura.bien) continue;
    problemas.push(...defectosDeEjecucion(lectura.carpeta).map((defecto) => `ejemplos/${id}: ${defecto}`));
  }
  return problemas;
}
