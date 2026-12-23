/**
 * Las mediciones del repositorio: `ejemplos/<capítulo>/<nombre>/medidas.json`.
 */
import { join } from 'node:path';
import { queSeMide } from '#dominio/evidencia/huella.ts';
import { defectosDeMedicion } from '#dominio/evidencia/medicion.ts';
import type { CarpetaDeMedicion } from '#dominio/evidencia/medicion.ts';
import {
  buscarEjemplos,
  carpetaDeEjemplo,
  huellaDe,
  leerEjemplo,
  leerJson,
  nombresDeEstaMaquina,
  sha256,
} from './carpetas.ts';
import { leerMedidas } from './esquemas.ts';

export type LecturaDeMedicion =
  | { readonly bien: true; readonly carpeta: CarpetaDeMedicion }
  | { readonly bien: false; readonly defectos: readonly string[] };

/** Lee todo lo que hace falta para juzgar lo que mide un ejemplo. No juzga: eso lo hace el dominio. */
export async function leerMedicion(
  raiz: string,
  id: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<LecturaDeMedicion> {
  const lectura = await leerEjemplo(raiz, id, nombresDeLaMaquina);
  if (!lectura.bien) return lectura;
  const { manifiesto, resultado } = lectura.carpeta;
  const medido = queSeMide(manifiesto);
  const completas = manifiesto.archivos.every((archivo) => lectura.bytes.has(archivo));
  const huella =
    medido === null || !completas
      ? null
      : huellaDe(
          medido,
          manifiesto.archivos.map((nombre) => ({ nombre, huella: sha256(lectura.bytes.get(nombre) ?? '') })),
        );
  const guardadas = await leerJson(join(carpetaDeEjemplo(raiz, id), 'medidas.json'));
  const medidas = ((): CarpetaDeMedicion['medidas'] => {
    if (guardadas.estado !== 'leido') return guardadas;
    const validas = leerMedidas(guardadas.valor);
    return validas.bien
      ? { estado: 'leido', valor: validas.valor }
      : { estado: 'ilegible', motivo: validas.motivo };
  })();
  return { bien: true, carpeta: { id, manifiesto, resultado, medidas, huella, nombresDeLaMaquina } };
}

/**
 * Todo lo que está mal en las mediciones del repositorio, con la carpeta delante. Lo que está mal en el propio
 * ejemplo lo dice `revisarEjemplos`. Que falten las medidas es un aviso: un capítulo puede llegar antes que ellas.
 */
export async function revisarMediciones(
  raiz: string,
  nombresDeLaMaquina: readonly string[] = nombresDeEstaMaquina(),
): Promise<readonly string[]> {
  const problemas: string[] = [];
  for (const id of (await buscarEjemplos(raiz)).ejemplos) {
    const lectura = await leerMedicion(raiz, id, nombresDeLaMaquina);
    if (!lectura.bien || faltan(lectura.carpeta)) continue;
    problemas.push(...defectosDeMedicion(lectura.carpeta).map((defecto) => `ejemplos/${id}: ${defecto}`));
  }
  return problemas;
}

const faltan = ({ manifiesto, medidas }: CarpetaDeMedicion): boolean =>
  manifiesto.medicion !== undefined && medidas.estado === 'falta';

/** Los ejemplos que dicen medir algo y todavía no tienen sus medidas. */
export async function medicionesSinGuardar(raiz: string): Promise<readonly string[]> {
  const avisos: string[] = [];
  for (const id of (await buscarEjemplos(raiz)).ejemplos) {
    const lectura = await leerMedicion(raiz, id);
    if (lectura.bien && faltan(lectura.carpeta))
      avisos.push(...defectosDeMedicion(lectura.carpeta).map((defecto) => `ejemplos/${id}: ${defecto}`));
  }
  return avisos;
}
