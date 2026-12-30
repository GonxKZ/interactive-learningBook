import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-arbol-van-emde-boas',
  titulo: 'Un árbol de van Emde Boas',
  resumen:
    'Unos cuantos números del 0 al 15 guardados en un árbol que se parte por los bits. Se busca el que va detrás de uno, y se ve por qué árboles se pasa.',
  representa: [
    'Que un número de cuatro bits son dos mitades: en qué grupo está y cuál es dentro del grupo.',
    'El menor y el mayor de cada árbol, y el resumen de los grupos que tienen algo.',
    'Los árboles por los que pasa la búsqueda, uno detrás de otro.',
    'La misma búsqueda en un array con una casilla por número.',
  ],
  omite: [
    'Los árboles de un bit por separado. Se cuentan, y se señalan en el grupo que los contiene.',
    'Lo que cuesta meter y sacar, que baja por los mismos sitios.',
    'La memoria. Con 16 números el árbol ocupa más que el array.',
    'Los números grandes, que son para lo que se hizo. Con 32 bits pasaría por seis árboles.',
  ],
  fuentes: [{ recurso: 'mit-6046j-2015-lec04', lugar: 'p. 1 a 5' }],
};
