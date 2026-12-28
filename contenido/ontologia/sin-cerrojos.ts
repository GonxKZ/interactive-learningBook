import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sin-cerrojos',
  nombre: 'sin cerrojos',
  ingles: 'lock-free',
  variantes: ['lock-free'],
  necesidad:
    'Se quiere que un hilo parado no pare a los demás, y pedir además que nadie repita más de unas cuantas veces suele salir caro.',
  definicion:
    'Garantía de una estructura compartida en la que, mientras haya hilos dando pasos, alguno acaba su operación, aunque los demás estén parados en cualquier sitio.',
  frontera:
    'No dice cuál acaba. Uno puede repetir muchas veces mientras otros terminan. Y no basta con quitar los cerrojos del código, porque un bucle que espera a que otro cambie una variable sigue siendo un cerrojo.',
  falsosAmigos: [
    {
      palabra: 'lock-free',
      idioma: 'en',
      aclaracion:
        'En artículos de los noventa se llama así a algoritmos que no usan cerrojos y en los que un hilo lento sí para a los demás. La garantía de la que se habla aquí la llamaban *non-blocking*.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sin-obstruccion',
      vinculo: 'se-distingue-de',
      explicacion: 'Con ella puede que no acabe nadie si se estorban entre todos.',
    },
    {
      termino: 'comparar-e-intercambiar',
      vinculo: 'presupone',
      explicacion: 'Casi todas estas estructuras son un bucle alrededor de esa operación.',
    },
    {
      termino: 'cerrojo',
      vinculo: 'alternativa-a',
      explicacion: 'Con un cerrojo, quien se para con él cogido para a todos.',
    },
  ],
  citas: [
    { recurso: 'herlihy-2003-obstruction-free', lugar: 'p. 1' },
    { recurso: 'michael-scott-1996-queues', lugar: 'p. 1' },
  ],
});
