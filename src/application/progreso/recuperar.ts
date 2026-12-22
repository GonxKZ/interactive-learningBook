/** Lo que se apuntó y no llegó al almacén, porque la página se cerró antes, se pasa al abrirlo. */
import type { AlmacenQueDura, Diario } from './diario.ts';
import { esMarca, esQuitada } from './marca.ts';

export async function recuperar(almacen: AlmacenQueDura, diario: Diario): Promise<void> {
  for (const apunte of diario.pendientes()) {
    if (esQuitada(apunte)) await almacen.quitar(apunte.clase, apunte.elemento);
    else if (esMarca(apunte)) await almacen.guardar(apunte);
    else continue;
    if (await almacen.persistente()) diario.tachar(apunte);
  }
}
