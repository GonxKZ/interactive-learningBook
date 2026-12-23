import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-perfil-causal',
  titulo: 'Acelerar un hilo y ver si se nota',
  resumen:
    'Varios hilos trabajan a la vez y cada ronda acaba con el último. Se puede acelerar la función de uno de ellos, o dejarla como está y parar un poco a los demás cada vez que la ejecuta.',
  representa: [
    'Lo que dura la ronda, que es lo que tarda el hilo más lento.',
    'La parte de la CPU que se lleva cada función, que es lo que da un perfil.',
    'Las pausas de los demás hilos, y lo que queda al descontarlas.',
  ],
  omite: [
    'Coz no sabe cuándo acaba cada trozo. Toma muestras, y reparte las pausas según cuántas caen en la línea elegida.',
    'Hay un procesador para cada hilo. Con menos procesadores que hilos también contaría quién está ejecutándose.',
    'Los hilos solo se esperan al final de la ronda. Si compartieran un cerrojo, acelerar a uno podría hacer esperar más a otro.',
    'Las pausas y los trozos duran milisegundos enteros, y lo que tarda en enterarse cada hilo no se cuenta.',
  ],
  fuentes: [
    { recurso: 'curtsinger-berger-2015-coz', lugar: '§2, p. 3 y figura 3' },
    { recurso: 'curtsinger-berger-2015-coz', lugar: '§3.4, p. 5' },
  ],
};
