/** Las tablas escritas a mano que necesitan los datos de juguete de `datos.ts`. */
import type { Correcciones } from '../preparar.ts';

/** El acceso de la norma, que el catálogo llama borrador, y los dos prerrequisitos que no son obras. */
export const CORRECCIONES: Correcciones = {
  accesos: new Map([['norma-c', { acceso: 'borrador-de-norma', motivo: 'Es el borrador N1570.' }]]),
  prerrequisitos: new Map([
    ['c_basico', { clase: 'saber', texto: 'C básico' }],
    ['libro-abierto-c', { clase: 'obra', id: 'norma-c' }],
  ]),
  grafo: [],
  ortografia: new Map(),
  fichas: [],
  catalogo: [],
};
