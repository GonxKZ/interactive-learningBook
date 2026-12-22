/**
 * Junta todas las comprobaciones de la ortografía del grafo. La orden `comprobar.ts` y la prueba de los
 * datos no añaden reglas propias: las dos se fían de lo que devuelve `revisar`.
 */
import { avisosDeOrtografia } from './avisos.ts';
import { aplicar, type Correcciones, defectosContraElGrafo, defectosDeForma } from './correcciones.ts';
import { type GrafoLeido } from './grafo.ts';

export interface Entrada {
  readonly correcciones: Correcciones;
  /** Los textos originales. */
  readonly grafo: GrafoLeido;
}

export interface Revision {
  /** Fallos de las correcciones: de forma y contra los textos originales. */
  readonly defectos: readonly string[];
  /** Lo que todavía parece mal escrito. No hace fallar nada. */
  readonly avisos: readonly string[];
}

export function revisar({ correcciones, grafo }: Entrada): Revision {
  return {
    defectos: [...defectosDeForma(correcciones), ...defectosContraElGrafo(grafo, correcciones)],
    avisos: avisosDeOrtografia(aplicar(grafo.textos, correcciones)),
  };
}
