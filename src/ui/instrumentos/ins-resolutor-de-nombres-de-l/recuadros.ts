/** Dónde va cada ámbito sobre el texto del programa, que se escribe con un renglón por línea. */
import type { SucesoDeBusqueda } from '#dominio/lenguaje-l/index.ts';

export interface Recuadro {
  readonly id: number;
  readonly clase: Extract<SucesoDeBusqueda, { tipo: 'abre' }>['ambito']['clase'];
  /** Cuántos tiene alrededor. El de lo que ya viene con L es el 0. */
  readonly nivel: number;
  /** La primera línea que rodea y la última. Es `null` si lo que hay en él no está en el programa. */
  readonly lineas: readonly [desde: number, hasta: number] | null;
}

/** Todos los que se abren en la historia, también los que faltan. Así nada se mueve al abrirse. */
export function recuadrar(guion: readonly SucesoDeBusqueda[]): readonly Recuadro[] {
  const recuadros: Recuadro[] = [];
  let nivel = 0;
  for (const suceso of guion) {
    if (suceso.tipo === 'cierra') nivel -= 1;
    if (suceso.tipo !== 'abre') continue;
    const { ambito, ocupa } = suceso;
    const [desde, hasta] = [ocupa?.inicio.linea ?? 0, ocupa?.fin.linea ?? 0];
    // Las llaves de un bloque se quedan fuera, si están en otra línea.
    const dentro = ambito.clase === 'bloque' && hasta - desde > 1;
    recuadros.push({
      id: ambito.id,
      clase: ambito.clase,
      nivel,
      lineas: ocupa === null ? null : dentro ? [desde + 1, hasta - 1] : [desde, hasta],
    });
    nivel += 1;
  }
  return recuadros;
}
