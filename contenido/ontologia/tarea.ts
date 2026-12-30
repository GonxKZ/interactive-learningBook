import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tarea',
  nombre: 'tarea',
  ingles: 'task',
  variantes: ['task', 'tareas'],
  necesidad:
    'Crear un hilo por cada cosa que hay que hacer cuesta más que muchas de esas cosas, y el número de hilos que conviene depende de la máquina. Hace falta poder decir qué hay que hacer sin decir quién lo hace.',
  definicion:
    'Un trabajo descrito aparte de quien lo ejecuta. Espera en algún sitio hasta que un hilo lo coge, y puede dejar un resultado para quien la encargó.',
  frontera:
    'Una tarea puede acabar ejecutándose en un hilo nuevo, en uno que ya existía o en el mismo que la encargó, como hace `std::launch::deferred`. Si el programa necesita que haya un hilo distinto para funcionar, con una tarea no basta.',
  falsosAmigos: [
    {
      palabra: 'task',
      idioma: 'en',
      aclaracion:
        'En el núcleo de Linux, `task_struct` es la ficha de un hilo, y en FreeRTOS una *task* tiene su pila y su prioridad. En los dos casos es lo que este libro llama hilo.',
    },
    {
      palabra: 'job',
      idioma: 'en',
      aclaracion:
        'En los motores de videojuegos es lo mismo que una tarea. En una terminal es un grupo de procesos lanzado con una sola orden.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El lenguaje no las tiene. Se usan las de OpenMP, o una cola de punteros a función hecha a mano.',
      codigo: '#pragma omp task\ntrabaja(dato);',
    },
    cpp: {
      como: '`std::async` encarga una y devuelve el futuro donde aparecerá su resultado. `std::packaged_task` la guarda para que la ejecute quien quieras.',
      codigo: 'auto r = std::async(cuenta, dato);\nusar(r.get());',
    },
    java: {
      como: 'Un `Runnable` o un `Callable` que se entrega a un `ExecutorService`.',
      codigo: 'Future<Long> r = ejecutor.submit(() -> cuenta(dato));',
    },
    python: {
      como: 'Con `concurrent.futures` va a un grupo de hilos o de procesos. En `asyncio`, una `Task` es una corutina apuntada en el bucle.',
      codigo: 'r = grupo.submit(cuenta, dato)\nr.result()',
    },
    rust: {
      como: 'La biblioteca estándar no trae un ejecutor. Las ponen bibliotecas como Rayon, para calcular, o Tokio, para esperar.',
      codigo: 'rayon::join(|| cuenta(izquierda), || cuenta(derecha));',
    },
    cuda: {
      noExiste:
        'Lo que se manda a la tarjeta es una función para muchos hilos a la vez, y no hay una cola de trabajos distintos de la que cada hilo coja el suyo, salvo que se escriba.',
    },
  },
  vecinos: [
    {
      termino: 'hilo',
      vinculo: 'se-distingue-de',
      explicacion: 'La tarea es el trabajo. El hilo es quien lo hace, y va haciendo muchas.',
    },
    {
      termino: 'fibra',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una fibra guarda la pila de un trabajo a medias. Una tarea sin empezar no tiene nada que guardar.',
    },
  ],
  citas: [
    { recurso: 'mit-6172-2018-lec06', lugar: 'diapositivas 40 y 53' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '[futures.async]' },
  ],
});
