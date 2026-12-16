/**
 * Límites de las simulaciones, los mismos al construir el sitio y en el navegador: una pregunta que
 * se contesta al construir se contesta igual en la página.
 */

/**
 * Límite de estados mirados en una búsqueda. En `buscarHistorias` cuenta parejas de estado y paso
 * (un mismo estado alcanzado en dos pasos distintos cuenta dos veces); en `buscarCamino` y en la
 * revisión de invariantes cuenta estados distintos.
 */
export const MAXIMO_DE_ESTADOS = 10_000;
