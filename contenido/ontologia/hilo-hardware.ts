import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hilo-hardware',
  nombre: 'hilo hardware',
  ingles: 'hardware thread',
  variantes: ['hardware thread', 'hilos hardware', 'procesador lógico', 'SMT', 'Hyper-Threading'],
  necesidad:
    'Un núcleo tiene más unidades de cálculo de las que un solo programa consigue ocupar, y cuando ese programa espera a la memoria quedan todas paradas. Con un segundo juego de registros puede avanzar otro mientras tanto.',
  definicion:
    'Cada uno de los juegos de registros con los que un núcleo del procesador ejecuta instrucciones de hilos distintos a la vez. El sistema operativo ve cada uno como un procesador.',
  frontera:
    'Los registros con nombre y el contador de programa son de cada uno. Casi todo lo demás se comparte o se parte entre los dos, así que dos hilos hardware dan entre algo menos que nada y casi el doble de trabajo, según lo que hagan. Una GPU también llama hilos a los suyos, y allí van de 32 en 32.',
  falsosAmigos: [
    {
      palabra: 'thread',
      idioma: 'en',
      aclaracion:
        'En la caja de un procesador, «16 threads» son dieciséis sitios donde ejecutar. En un programa, un *thread* es algo que se crea, y puede haber miles para esos dieciséis sitios.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En Linux, `/sys/devices/system/cpu/cpu0/topology/thread_siblings_list` dice qué procesadores son del mismo núcleo, y `sched_setaffinity` coloca un hilo en uno.',
    },
    cpp: {
      como: 'La biblioteca dice cuántos hay en total, sin distinguir cuáles son del mismo núcleo.',
      codigo: 'std::thread::hardware_concurrency();',
    },
    java: {
      como: 'Se pregunta a la máquina virtual, que cuenta también los hilos hardware.',
      codigo: 'Runtime.getRuntime().availableProcessors()',
    },
    python: {
      como: '`os.cpu_count()` da el total, y `os.sched_getaffinity(0)`, los que puede usar este proceso.',
      codigo: 'len(os.sched_getaffinity(0))',
    },
    rust: {
      como: 'La biblioteca estándar da una estimación de cuántos conviene usar.',
      codigo: 'std::thread::available_parallelism()?',
    },
    cuda: {
      como: 'Cada procesador de la tarjeta guarda en el circuito los registros de muchos grupos de hilos, y en cada ciclo elige uno que tenga los datos listos.',
    },
  },
  vecinos: [
    {
      termino: 'nucleo-de-procesador',
      vinculo: 'parte-de',
      explicacion: 'Un núcleo tiene uno, dos o más. El núcleo pone las cachés y las unidades de cálculo.',
    },
    {
      termino: 'hilo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El hilo del sistema lo crea un programa. El hilo hardware es el sitio en el que se ejecuta.',
    },
    {
      termino: 'superescalar',
      vinculo: 'presupone',
      explicacion:
        'Compartir un núcleo tiene sentido porque puede empezar varias instrucciones en cada ciclo, y un hilo solo no las encuentra.',
    },
  ],
  citas: [{ recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.14, pp. 44 a 46' }],
});
