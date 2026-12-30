import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'continuacion',
  nombre: 'continuación',
  ingles: 'continuation',
  variantes: ['continuaciones', 'continuation', 'continuations'],
  necesidad:
    'Un programa está en mitad de una cuenta y quiere dejar para luego lo que le falta, o hacerlo varias veces. Lo que falta está repartido entre la pila, los registros y el código que viene detrás, y no se puede guardar en una variable.',
  definicion:
    'Lo que queda por hacer a partir de un punto de un programa, convertido en un valor que se puede guardar y usar.',
  frontera:
    'La completa llega hasta el final del programa, y usarla abandona lo que se estuviera haciendo. La parcial llega hasta un límite y después vuelve, como una función. La de un solo uso da un error la segunda vez.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'corutina-con-pila',
      vinculo: 'se-distingue-de',
      explicacion: 'Con ella se puede hacer lo mismo que con una continuación de un solo uso.',
    },
    {
      termino: 'clausura',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una función que escribe el programa. La continuación es lo que ya estaba por hacer.',
    },
  ],
  citas: [
    { recurso: '09-2004-moura-ierusalimschy-revisiting-coroutines-mcc15-04', lugar: '§4.2, pp. 14 y 15' },
  ],
});
