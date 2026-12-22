import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'planificador',
  nombre: 'planificador',
  ingles: 'scheduler',
  variantes: ['scheduler', 'planificadores', 'planificador de procesos'],
  necesidad:
    'Hay más hilos que quieren correr que procesadores donde hacerlo. Alguien tiene que elegir cuáles corren y cuándo se cambia, y no puede ser ninguno de ellos.',
  definicion:
    'La parte de un sistema que decide a quién le toca usar un recurso escaso y durante cuánto. En un sistema operativo, elige qué hilo corre en cada procesador.',
  frontera:
    'Decidir no es cambiar. El planificador dice quién sigue, y quien guarda unos registros y carga otros es el cambio de contexto. Con un mismo mecanismo se pueden usar políticas muy distintas.',
  falsosAmigos: [
    {
      palabra: 'schedule',
      idioma: 'en',
      aclaracion:
        'En OpenMP, `schedule` reparte las vueltas de un bucle entre hilos que ya están corriendo. Lo hace la biblioteca, sin contar con el sistema operativo.',
    },
    {
      palabra: 'planificación',
      idioma: 'es',
      aclaracion:
        'Suena a hacer un plan y seguirlo. Un planificador casi nunca tiene un plan. Decide cada pocos milisegundos con lo que hay en ese momento.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El lenguaje no lo menciona. En Linux se habla con él con `nice`, `sched_setscheduler`, `sched_setattr` y `sched_setaffinity`.',
      codigo: 'sched_yield();  // que corra otro, si lo hay',
    },
    cpp: {
      como: 'Los hilos de `std::thread` los reparte el sistema. C++26 llama *scheduler* a otra cosa, un objeto que dice dónde se va a ejecutar un trabajo.',
    },
    java: {
      como: 'Los hilos de plataforma los reparte el sistema operativo. Los virtuales, la máquina virtual, sobre unos pocos hilos de plataforma.',
      codigo: 'Thread.ofVirtual().start(tarea);',
    },
    python: {
      como: 'Los hilos los reparte el sistema, y el cerrojo del intérprete deja avanzar a uno cada vez. En `asyncio`, el bucle de eventos hace de planificador y nadie es expropiado.',
    },
    rust: {
      como: 'Como en C para los hilos. En `async` lo pone la biblioteca que se elija, y Tokio, por ejemplo, tiene una cola por hilo y robo de trabajo.',
    },
    cuda: {
      como: 'Cada procesador de la GPU tiene varios en el propio circuito. En cada ciclo eligen un grupo de 32 hilos de los que tienen los datos listos.',
    },
  },
  vecinos: [
    {
      termino: 'nucleo-del-sistema-operativo',
      vinculo: 'parte-de',
      explicacion: 'En un sistema operativo está dentro del núcleo, que es quien recupera el procesador.',
    },
    {
      termino: 'expropiacion',
      vinculo: 'presupone',
      explicacion:
        'Sin poder quitar el procesador solo puede elegir cuando alguien lo suelta. Hay planificadores así.',
    },
    {
      termino: 'sistema-operativo',
      vinculo: 'parte-de',
      explicacion: 'Es la pieza que reparte el tiempo, como otras reparten la memoria o el disco.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-07-cpu-sched', lugar: '§7.1 y §7.2' },
    { recurso: '03-especificacion-2025-man-man7_sched', lugar: '«DESCRIPTION»' },
  ],
});
