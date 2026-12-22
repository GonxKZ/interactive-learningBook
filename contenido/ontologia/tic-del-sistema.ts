import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tic-del-sistema',
  nombre: 'tic del sistema',
  ingles: 'system tick',
  variantes: ['tick', 'interrupción de tic', 'tic del reloj'],
  necesidad:
    'Una tarea que no cede el procesador deja sin correr a las demás, y una tarea que duerme necesita que alguien cuente el tiempo por ella. Las dos cosas las resuelve algo que interrumpa cada poco, pase lo que pase.',
  definicion:
    'Interrupción periódica de un temporizador con la que un planificador cuenta el tiempo, despierta a las tareas cuya espera ha terminado y decide si cambia de tarea. Por extensión, la unidad en la que ese planificador mide el tiempo.',
  frontera:
    'No es el único momento en que se cambia de tarea. También se cambia cuando la que corre se bloquea o cuando alguien despierta a otra más urgente. Y no hace falta que sea periódico: muchos sistemas lo paran cuando no hay nada que hacer, para que el procesador pueda dormir más rato.',
  falsosAmigos: [
    {
      palabra: 'ciclo de reloj',
      idioma: 'es',
      aclaracion:
        'El reloj del procesador da millones de ciclos por segundo y marca el paso de las instrucciones. El tic suele ocurrir entre cien y mil veces por segundo, así que entre uno y el siguiente caben miles de ciclos.',
    },
    {
      palabra: 'tick',
      idioma: 'en',
      aclaracion:
        'En un motor de videojuegos, *tick* suele ser un paso de la simulación, que no tiene por qué ir ligado a ninguna interrupción.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'interrupcion',
      vinculo: 'es-un',
      explicacion: 'La provoca un temporizador que se programa una vez y se repite solo.',
    },
    {
      termino: 'rtos',
      vinculo: 'parte-de',
      explicacion:
        'Su manejador es del RTOS, que en él adelanta el reloj y mira si hay que cambiar de tarea.',
    },
  ],
  citas: [
    { recurso: 'barry-2024-mastering-freertos', lugar: '§4.6, p. 60 y 61' },
    { recurso: '16_lib_2012_aosa_v2_freertos', lugar: '§3.3, «The System Tick»' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3.2, p. 2-22' },
  ],
});
