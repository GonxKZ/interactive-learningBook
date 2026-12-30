/** Dónde va cada ámbito sobre el texto del programa, que se escribe con un renglón por línea. */
import type { SucesoDeBusqueda } from '#dominio/lenguaje-l/index.ts';

export interface Recuadro {
  readonly id: number;
  /** Cuántos tiene alrededor. El de lo que ya viene con L es el 0. */
  readonly nivel: number;
  /** La primera línea que rodea y la última. El de lo que ya viene con L empieza en la 0, que no es del programa. */
  readonly desde: number;
  readonly hasta: number;
  readonly dentro: readonly Recuadro[];
}

/**
 * Todos los que se abren en la historia, también los que faltan, unos dentro de otros. Así nada se mueve al abrirse. Lo
 * que abre un ámbito se queda fuera de él: la cabecera de una función, donde se declara su nombre, y las llaves.
 */
export function recuadrar(guion: readonly SucesoDeBusqueda[], lineas: number): readonly Recuadro[] {
  let i = 0;
  const leer = (nivel: number): readonly Recuadro[] => {
    const hermanos: Recuadro[] = [];
    while (i < guion.length) {
      const suceso = guion[i];
      i += 1;
      if (suceso?.tipo === 'cierra') break;
      if (suceso?.tipo !== 'abre') continue;
      const { ambito, ocupa } = suceso;
      const [primera, ultima] = [ocupa?.inicio.linea ?? 0, ocupa?.fin.linea ?? lineas];
      const conLlaves = ambito.clase !== 'inicial' && ambito.clase !== 'programa' && ultima - primera > 1;
      hermanos.push({
        id: ambito.id,
        nivel,
        desde: conLlaves ? primera + 1 : primera,
        hasta: Math.min(lineas, conLlaves ? ultima - 1 : ultima),
        dentro: leer(nivel + 1),
      });
    }
    return hermanos;
  };
  return leer(0);
}

/** El de más adentro de los que rodean una línea. */
export const elDeLaLinea = (recuadros: readonly Recuadro[], linea: number): Recuadro | undefined => {
  const suyo = recuadros.find(({ desde, hasta }) => desde <= linea && linea <= hasta);
  return suyo === undefined ? undefined : (elDeLaLinea(suyo.dentro, linea) ?? suyo);
};
