import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'barrera-de-hilos',
  nombre: 'barrera de hilos',
  ingles: 'barrier',
  variantes: ['barreras de hilos', 'barrera reutilizable'],
  necesidad:
    'Ocho hilos calculan cada uno un trozo de una imagen, y para la pasada siguiente necesitan los trozos de los vecinos. Nadie puede empezar la segunda hasta que todos hayan acabado la primera.',
  definicion: 'Punto del programa del que no pasa ningún [[hilo|hilo]] hasta que han llegado todos.',
  frontera:
    'Avanza lo que avance el más lento. Los demás esperan en cada ronda, y si uno falla y no llega, no sale ninguno.',
  falsosAmigos: [
    {
      palabra: 'barrera de memoria',
      idioma: 'es',
      aclaracion: 'También se llama valla. Ordena las lecturas y escrituras de un hilo, y no espera a nadie.',
    },
    {
      palabra: 'latch',
      idioma: 'en',
      aclaracion: '`std::latch` es una cuenta atrás que se usa una sola vez.',
    },
  ],
  lenguajes: {
    c: { como: '`pthread_barrier_t`, de POSIX.', codigo: 'pthread_barrier_wait(&b);' },
    cpp: {
      como: '`std::barrier` se puede usar muchas veces, y `std::latch`, una.',
      codigo: 'b.arrive_and_wait();',
    },
    java: { como: '`CyclicBarrier`, y `CountDownLatch` para una sola vez.', codigo: 'b.await();' },
    python: { como: '`threading.Barrier`.', codigo: 'b.wait()' },
    rust: { como: '`std::sync::Barrier`.', codigo: 'b.wait();' },
    cuda: { como: 'Dentro de un bloque de hilos, con una función del lenguaje.', codigo: '__syncthreads();' },
  },
  vecinos: [
    {
      termino: 'variable-de-condicion',
      vinculo: 'se-implementa-con',
      explicacion: 'El último en llegar avisa a todos.',
    },
    { termino: 'hilo', vinculo: 'presupone', explicacion: 'Se sabe de antemano cuántos tienen que llegar.' },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§33.9.3, párr. 1' },
    { recurso: 'downey-2016-semaphores', lugar: '§3.7.5, p. 53 del PDF' },
  ],
});
