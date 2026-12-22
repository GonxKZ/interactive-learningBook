import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'herencia-de-prioridades',
  nombre: 'herencia de prioridades',
  ingles: 'priority inheritance',
  variantes: ['herencia de prioridad', 'priority inheritance'],
  necesidad:
    'La tarea que tiene el mutex es la única que puede acabar con la espera de la urgente, y el planificador la trata como la última de la cola. Hay que decirle que, mientras lo tenga, corre prisa.',
  definicion:
    'Regla de un mutex por la que la tarea que lo tiene pasa a competir con la prioridad de la más urgente que lo esté esperando, y recupera la suya cuando lo suelta. Así ninguna tarea intermedia puede colarse entre las dos.',
  frontera:
    'Pone un tope a la espera, pero no la quita: la tarea urgente sigue aguardando a que la otra acabe con lo que protege el mutex. Tampoco evita los interbloqueos. Y solo funciona con algo que tenga dueño, así que un semáforo con el que una tarea avisa a otra no puede heredar nada.',
  falsosAmigos: [
    {
      palabra: 'herencia',
      idioma: 'es',
      aclaracion:
        'En la programación orientada a objetos, una clase hereda de otra al escribir el programa. Aquí una tarea hereda un número mientras el programa corre, y lo devuelve.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El `mtx_t` de la biblioteca estándar no permite pedirla. En POSIX se pide al crear el mutex, y si no se pide no se tiene.',
      codigo:
        'pthread_mutexattr_t como;\npthread_mutexattr_init(&como);\npthread_mutexattr_setprotocol(&como, PTHREAD_PRIO_INHERIT);\npthread_mutex_init(&mutex, &como);',
    },
    cpp: {
      noExiste:
        '`std::mutex` no tiene ningún parámetro para pedirla. Quien la necesita crea un `pthread_mutex_t` o usa el mutex de su RTOS.',
    },
    java: {
      noExiste: 'Ni `synchronized` ni `ReentrantLock` dejan pedirla.',
    },
    python: {
      noExiste: 'El módulo `threading` no tiene prioridades, así que no hay nada que heredar.',
    },
    rust: {
      noExiste:
        '`std::sync::Mutex` no permite pedirla. En un microcontrolador se usa el mutex del RTOS, que suele traerla.',
    },
    cuda: {
      noExiste: 'El programa no pone prioridades a los hilos de la GPU ni tiene un mutex que las conozca.',
    },
  },
  vecinos: [
    {
      termino: 'inversion-de-prioridades',
      vinculo: 'presupone',
      explicacion: 'Es el problema al que responde.',
    },
    {
      termino: 'mutex',
      vinculo: 'parte-de',
      explicacion: 'Es una propiedad del mutex: se elige al crearlo o viene puesta.',
    },
  ],
  citas: [
    { recurso: 'ref-sha-rajkumar-lehoczky-1990-pip', lugar: 'ficha' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.4.2, p. 356 y 357 del PDF' },
    { recurso: 'barry-2024-mastering-freertos', lugar: '§8.3.3, p. 211 y 212' },
  ],
});
