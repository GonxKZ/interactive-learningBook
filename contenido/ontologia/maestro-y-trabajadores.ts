import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'maestro-y-trabajadores',
  nombre: 'maestro y trabajadores',
  ingles: 'master/worker',
  variantes: ['master/worker', 'granja de tareas', 'task farm'],
  necesidad:
    'Si unos trozos de trabajo cuestan mucho más que otros y se reparten a partes iguales, los hilos que acaban pronto se quedan esperando a los demás.',
  definicion:
    'Manera de repartir en la que nadie tiene nada asignado. Hay una lista de trabajos, y cada [[hilo|hilo]] coge uno, lo hace y vuelve a por otro.',
  frontera:
    'Nunca acaba antes que el trabajo más largo. Y si los trabajos son muy pequeños, todos se pasan el tiempo peleándose por la lista.',
  falsosAmigos: [
    {
      palabra: 'robo de trabajo',
      idioma: 'es',
      aclaracion:
        'Con el robo cada hilo tiene su propia lista, y solo va a la de otro cuando la suya está vacía.',
    },
  ],
  lenguajes: {
    c: {
      como: 'OpenMP lo hace con un bucle, si se le pide que reparta sobre la marcha.',
      codigo: '#pragma omp parallel for schedule(dynamic, 10)',
    },
    cpp: {
      como: 'Un contador atómico hace de maestro.',
      codigo: 'int desde = siguiente.fetch_add(10);',
    },
    java: {
      como: 'Un `ExecutorService` tiene la cola y los hilos.',
      codigo: 'Executors.newFixedThreadPool(8).submit(trabajo);',
    },
    python: {
      como: '`multiprocessing.Pool`, y se le dice de cuántos en cuántos.',
      codigo: 'Pool(8).imap_unordered(f, trabajos, chunksize=10)',
    },
    rust: {
      como: 'Un `AtomicUsize` que cuenta por dónde se va.',
      codigo: 'let desde = siguiente.fetch_add(10, Ordering::Relaxed);',
    },
    cuda: {
      como: 'Con un contador en la memoria de la GPU, del que piden todos los bloques.',
      codigo: 'int desde = atomicAdd(&siguiente, 10);',
    },
  },
  vecinos: [{ termino: 'tarea', vinculo: 'presupone', explicacion: 'Es lo que hay en la lista.' }],
  citas: [
    { recurso: '16_pap_2005_massingill_mattson_sanders_parallel_pattern_language_plpp', lugar: 'p. 4' },
  ],
});
