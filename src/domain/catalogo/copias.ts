/**
 * Las copias. 85 obras están archivadas dos veces porque interesan a dos carpetas: el mismo archivo, con
 * el mismo SHA-256, tiene una ficha original y una o más copias (`is_canonical_sha_copy: false`).
 */
import type { IdRecurso } from '../compartido/identificadores.ts';
import type { ObraOriginal } from './original.ts';

/**
 * Copia → original. Una copia entra solo si entre las fichas que comparten su archivo hay exactamente
 * una original; si no, la coherencia del catálogo ya lo señala como defecto.
 */
export function originalesDeLasCopias(obras: readonly ObraOriginal[]): ReadonlyMap<IdRecurso, IdRecurso> {
  const porId = new Map(obras.map((obra) => [obra.id, obra]));
  const originales = new Map<IdRecurso, IdRecurso>();
  for (const obra of obras) {
    if (obra.is_canonical_sha_copy) continue;
    const candidatas = obra.shared_sha256_ids.filter((id) => porId.get(id)?.is_canonical_sha_copy === true);
    const [unica, ...otras] = candidatas;
    if (unica !== undefined && otras.length === 0) originales.set(obra.id, unica);
  }
  return originales;
}
