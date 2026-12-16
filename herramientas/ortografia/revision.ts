/**
 * Junta todas las comprobaciones de la ortografía del grafo. La orden `comprobar.ts` y la prueba de los
 * datos no añaden reglas propias: las dos se fían de lo que devuelve `revisar`.
 */
import { avisosDeOrtografia } from './avisos.ts';
import { aplicar, type Correcciones, defectosContraElGrafo, defectosDeForma } from './correcciones.ts';
import { type GrafoLeido } from './grafo.ts';
import { defectosContraElSello, type Sello, sellar } from './sello.ts';

/** El grafo original tal como está en la biblioteca, con el SHA-256 de su archivo. */
export interface Original {
  readonly grafo: GrafoLeido;
  readonly sha256: string;
}

export interface Entrada {
  readonly correcciones: Correcciones;
  readonly sello: Sello | null;
  /** null cuando no hay biblioteca en disco. */
  readonly original: Original | null;
}

export interface Revision {
  /** Fallos de las correcciones: de forma y, con la biblioteca, contra los textos originales. */
  readonly defectos: readonly string[];
  /** Fallos del sello guardado. Se arreglan volviendo a sellar. */
  readonly defectosDelSello: readonly string[];
  /** Lo que todavía parece mal escrito. No hace fallar nada. */
  readonly avisos: readonly string[];
  /** El sello que corresponde a las correcciones; solo con la biblioteca y sin defectos. */
  readonly selloNuevo: Sello | null;
}

const FALTA_EL_SELLO =
  'Falta datos/ortografia/sello.json; créalo con «node herramientas/ortografia/comprobar.ts --sellar».';

export function revisar({ correcciones, sello, original }: Entrada): Revision {
  const defectos = [
    ...defectosDeForma(correcciones),
    ...(original === null ? [] : defectosContraElGrafo(original.grafo, correcciones)),
  ];
  const defectosDelSello =
    sello === null ? [FALTA_EL_SELLO] : [...defectosContraElSello(sello, correcciones)];
  if (sello !== null && original !== null && sello.sha256DelGrafo !== original.sha256) {
    defectosDelSello.push(
      'El grafo original ha cambiado desde que se selló. Si las correcciones siguen valiendo, vuelve a sellar.',
    );
  }
  const textosFinales = original === null ? correcciones : aplicar(original.grafo.textos, correcciones);
  const avisos = avisosDeOrtografia(textosFinales);
  const selloNuevo =
    original !== null && defectos.length === 0 ? sellar(original.grafo, correcciones, original.sha256) : null;
  return { defectos, defectosDelSello, avisos, selloNuevo };
}
