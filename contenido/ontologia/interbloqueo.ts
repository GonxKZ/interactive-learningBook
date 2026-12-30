import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'interbloqueo',
  nombre: 'interbloqueo',
  ingles: 'deadlock',
  variantes: ['abrazo mortal', 'deadlock', 'bloqueo mutuo'],
  necesidad:
    'Un programa se para sin fallar y sin gastar procesador. Cada hilo está esperando su turno, que es algo normal, y ninguno de esos turnos va a llegar.',
  definicion:
    'Situación en la que cada uno de unos hilos espera algo que tiene otro de ellos, de modo que ninguno puede seguir.',
  frontera:
    'No se arregla con el tiempo. Un hilo que espera a otro que está trabajando no está en un interbloqueo, por mucho que tarde. Con un hilo basta, si pide un cerrojo que ya tiene.',
  falsosAmigos: [
    {
      palabra: 'bloqueo',
      idioma: 'es',
      aclaracion:
        'Un hilo bloqueado está dormido esperando algo, y casi siempre lo recibe. En un interbloqueo no lo va a recibir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloqueo-vivo',
      vinculo: 'se-distingue-de',
      explicacion: 'En el bloqueo vivo los hilos no paran de moverse, y tampoco avanzan.',
    },
    {
      termino: 'exclusion-mutua',
      vinculo: 'presupone',
      explicacion: 'Si dos hilos pudieran tener lo mismo a la vez, nadie esperaría.',
    },
    {
      termino: 'cerrojo',
      vinculo: 'presupone',
      explicacion:
        'Es lo que se espera casi siempre, aunque también puede ser un mensaje o un hueco en una cola.',
    },
  ],
  citas: [
    { recurso: 'mckenney-2026-perfbook', lugar: '§7.1.1, p. 119 del PDF' },
    { recurso: '03-libro-2023-ostep-32-threads-bugs', lugar: '§32.3, p. 5' },
  ],
});
