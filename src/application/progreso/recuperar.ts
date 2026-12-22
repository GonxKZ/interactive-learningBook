/** Lo que se apuntó y no llegó al almacén, porque la página se cerró antes, se pasa al abrirlo. */
import type { AlmacenQueDura, Diario } from './diario.ts';
import { juntar } from './ejercicio.ts';
import { esMarca, esQuitada } from './marca.ts';
import type { Marca } from './progreso.ts';

const aCiegas = (apunte: Readonly<object>): boolean => 'aCiegas' in apunte;

/** Una respuesta escrita sin poder leer la de otros días no la sustituye: se pone detrás. */
async function conLaDeAntes(marca: Marca, almacen: AlmacenQueDura): Promise<Marca> {
  if (marca.clase !== 'nota') return marca;
  const { clase, elemento, texto, cuando } = marca;
  const antes = (await almacen.todas()).find((una) => una.clase === 'nota' && una.elemento === elemento);
  return { clase, elemento, texto: antes?.clase === 'nota' ? juntar(antes.texto, texto) : texto, cuando };
}

/** Deja de pasar cosas en cuanto `sigue` dice que no: quien esperaba el almacén se ha cansado. */
export async function recuperar(
  almacen: AlmacenQueDura,
  diario: Diario,
  sigue: () => boolean = () => true,
): Promise<void> {
  // Primero se abre: mientras tanto, otra pestaña puede guardar algo más nuevo y tachar lo que había.
  await almacen.persistente();
  for (const apunte of diario.pendientes()) {
    if (!sigue()) return;
    // Vaciar una caja en la que no se veía lo de otros días no es borrarlo.
    if (esQuitada(apunte)) {
      if (!aCiegas(apunte)) await almacen.quitar(apunte.clase, apunte.elemento);
    } else if (esMarca(apunte)) {
      await almacen.guardar(aCiegas(apunte) ? await conLaDeAntes(apunte, almacen) : apunte);
    } else continue;
    if (await almacen.persistente()) diario.tachar(apunte);
  }
}
