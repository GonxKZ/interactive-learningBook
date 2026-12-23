/** Qué reproduce la mesa `sin-cerrojos`, qué deja fuera y de dónde sale. */
import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab09/sin-cerrojos',
  titulo: 'Sin cerrar nada',
  resumen:
    'Una pila y una cola que varios hilos usan a la vez sin cerrojos. Lo difícil llega al quitar un nodo: hay que saber cuándo no lo mira nadie para poder borrarlo.',
  representa: [
    'La pila de Treiber y la cola de Michael y Scott, con los nodos en memoria y los accesos compartidos de uno en uno.',
    'Cada CAS, con lo que esperaba y lo que encontró.',
    'Las direcciones que se repiten. Cada hilo vuelve a usar la última que liberó, como hace `malloc` en glibc con su caché por hilo.',
    'Cinco maneras de no equivocarse: no liberar, un contador al lado del puntero, punteros de peligro, épocas y RCU.',
    'Si lo que devuelven las operaciones se puede explicar haciéndolas de una en una, que es la definición de linealizable de Herlihy y Wing.',
  ],
  omite: [
    'El orden de memoria. Aquí cada escritura llega a todos en el acto, y el código que se enseña es `seq_cst`. Con menos no basta: entre anotar un puntero de peligro y volver a mirar hace falta una valla, también en x86. El porqué está en la mesa `intercalar`.',
    'Al retirar un nodo se lee su valor, se borra lo anotado y se deja en la lista, todo en un paso. En el programa son tres.',
    'Mirar los punteros de peligro de todos los hilos cuenta como un solo paso, y pasar de época también. En un programa son varias lecturas.',
    'Un contador de verdad tiene un número fijo de bits y acaba dando la vuelta.',
    'Con el contador, los nodos no vuelven nunca al sistema. Si volvieran, leer uno liberado sería un error también ahí.',
    'Lo que se tarda, y cuántas veces hay que repetir cuando hay muchos hilos.',
  ],
  fuentes: [
    { recurso: 'michael-scott-1996-queues', lugar: '§2, figura 1' },
    { recurso: 'wg21-2021-p1121r3', lugar: '§3, p. 4-5' },
    { recurso: 'fraser-2004-epoch', lugar: '§5.2.3' },
    { recurso: 'linux-2026-whatis-rcu', lugar: '§2' },
    { recurso: 'desnoyers-mckenney-2012-urcu', lugar: '§2' },
    { recurso: 'herlihy-wing-1990-linearizability', lugar: '§2' },
  ],
};
