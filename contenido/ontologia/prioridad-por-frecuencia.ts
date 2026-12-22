import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prioridad-por-frecuencia',
  nombre: 'prioridades por frecuencia',
  ingles: 'rate-monotonic scheduling',
  variantes: ['rate monotonic', 'rate-monotonic', 'RM', 'tasa monótona'],
  necesidad:
    'Un planificador por prioridades obedece los números que le den. Hace falta una forma de elegirlos que no dependa de qué tarea le parezca más importante a cada uno.',
  definicion:
    'Regla que da más prioridad a la tarea cuyo periodo es más corto y no la cambia nunca. Entre todas las formas de repartir prioridades fijas, si alguna consigue que las tareas cumplan sus plazos, esta también.',
  frontera:
    'Eso vale con tareas periódicas e independientes cuyo plazo sea su periodo. Si el plazo es más corto que el periodo, conviene ordenarlas por plazo. Y la regla no sabe nada de importancia: si el sistema se queda sin procesador, sufren las de periodo largo aunque de ellas dependa todo.',
  falsosAmigos: [
    {
      palabra: 'monotonic',
      idioma: 'en',
      aclaracion:
        'Aquí quiere decir que la prioridad crece con la frecuencia, sin saltos hacia atrás. En `CLOCK_MONOTONIC` quiere decir que el reloj no retrocede.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'plazo-mas-cercano-primero',
      vinculo: 'alternativa-a',
      explicacion:
        'Decide en cada momento por el plazo del trabajo que hay entre manos, así que la prioridad de una tarea va cambiando.',
    },
    {
      termino: 'analisis-de-tiempo-de-respuesta',
      vinculo: 'presupone',
      explicacion:
        'Con las prioridades ya puestas, es la cuenta que dice si cada tarea llega a su plazo cuando la cota no lo asegura.',
    },
  ],
  citas: [
    {
      recurso: 'liu-layland-1973-hard-real-time',
      lugar: '§4, teorema 2, p. 50 y 51 de la revista (5 y 6 del PDF)',
    },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.2, teorema 12.1, p. 349 del PDF' },
  ],
});
