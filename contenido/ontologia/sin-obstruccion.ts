import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sin-obstruccion',
  nombre: 'sin obstrucción',
  ingles: 'obstruction-free',
  variantes: ['obstruction-free'],
  necesidad:
    'Asegurar que siempre acabe alguno obliga a menudo a que unos hilos terminen el trabajo de otros, y eso complica mucho el programa. Hay una garantía más floja que se consigue con menos.',
  definicion:
    'Garantía de una estructura compartida en la que un hilo acaba su operación si los demás se están quietos el tiempo suficiente, los hayan pillado donde los hayan pillado.',
  frontera:
    'Si dos hilos no paran, pueden estorbarse siempre y no acabar ninguno. Hay que añadir algo que haga esperar a uno de ellos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sin-cerrojos',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa asegura que alguno acabe también cuando se estorban.',
    },
    {
      termino: 'bloqueo-vivo',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que puede pasar con solo esta garantía, todos trabajando y nadie acabando.',
    },
  ],
  citas: [{ recurso: 'herlihy-2003-obstruction-free', lugar: 'p. 1' }],
});
