/** El árbol de segmentos de abajo arriba: la casilla de encima de la k es la mitad de k. */
import { registrar, subir, tomar } from './casillas.ts';
import type { Manera } from './hechos.ts';
import { elementosDe } from './modelo.ts';

export const segmentos: Manera = {
  preguntar: (g, forma, tramo) => {
    /** Los elementos ocupan la segunda mitad del array. */
    const antes = elementosDe(forma) - 1;
    let izquierda = tramo.desde + antes;
    let derecha = tramo.hasta + antes;
    let lleva = 0;
    while (izquierda <= derecha) {
      const extremos = { izquierda, derecha };
      // La de encima de una casilla impar cubre también a la de su izquierda, que no se ha pedido.
      const tomaIzquierda = izquierda % 2 === 1 ? tomar(g, forma, izquierda) : null;
      if (tomaIzquierda !== null) izquierda += 1;
      const tomaDerecha = derecha % 2 === 0 ? tomar(g, forma, derecha) : null;
      if (tomaDerecha !== null) derecha -= 1;
      lleva += (tomaIzquierda?.valor ?? 0) + (tomaDerecha?.valor ?? 0);
      izquierda >>= 1;
      derecha >>= 1;
      const siguen = izquierda <= derecha ? ([izquierda, derecha] as const) : null;
      const registros = registrar(g, { lleva, va: siguen ?? [] });
      g.paso({ tipo: 'piso', ...extremos, tomaIzquierda, tomaDerecha, lleva, siguen, registros });
    }
    return lleva;
  },
  anadir: (g, forma, operacion) => {
    subir(g, forma, operacion, {
      en: 'segmentos',
      primera: (elemento) => elemento + elementosDe(forma) - 1,
      siguiente: (casilla) => casilla >> 1,
    });
  },
};
