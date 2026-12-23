import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'spmd',
  nombre: 'SPMD',
  ingles: 'single program, multiple data',
  variantes: ['single program, multiple data'],
  necesidad:
    'Con ocho hilos no hay problema en escribir ocho funciones. Con mil, o cuando no se sabe cuántos habrá, hace falta un solo programa que sirva para todos.',
  definicion:
    'Forma de escribir un programa paralelo en la que todos los [[hilo|hilos]] ejecutan el mismo código, y cada uno sabe por su número qué parte de los datos es suya.',
  frontera:
    'Que el código sea el mismo no quiere decir que vayan a la vez. Cada uno puede ir por una línea distinta, y si alguien necesita algo de otro tiene que esperarlo.',
  falsosAmigos: [
    {
      palabra: 'SIMD',
      idioma: 'en',
      aclaracion:
        'Ahí es una sola instrucción la que se hace sobre varios datos a la vez. En SPMD cada hilo lleva su camino.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con MPI es lo normal, un proceso en cada núcleo o en cada máquina.',
      codigo: 'MPI_Comm_rank(MPI_COMM_WORLD, &yo);',
    },
    cpp: {
      como: 'Se crean los hilos en un bucle y a cada uno se le pasa su número.',
      codigo: 'equipo.emplace_back(hacer, yo);',
    },
    java: {
      como: 'Igual que en C++, con un hilo por número.',
      codigo: 'Thread.ofPlatform().start(() -> hacer(yo));',
    },
    python: {
      como: 'Con procesos y `mpi4py`.',
      codigo: 'yo = MPI.COMM_WORLD.Get_rank()',
    },
    rust: {
      como: 'Con `std::thread::scope`, que espera a todos al acabar.',
      codigo: 'thread::scope(|s| for yo in 0..8 { s.spawn(move || hacer(yo)); });',
    },
    cuda: {
      como: 'Un *kernel* se escribe así. Cada hilo mira su número y el de su bloque.',
      codigo: 'int yo = blockIdx.x * blockDim.x + threadIdx.x;',
    },
  },
  vecinos: [
    {
      termino: 'barrera-de-hilos',
      vinculo: 'se-implementa-con',
      explicacion: 'Es donde se esperan los que van por el mismo código a distinto paso.',
    },
    {
      termino: 'maestro-y-trabajadores',
      vinculo: 'alternativa-a',
      explicacion: 'Aquí cada uno sabe desde el principio lo que le toca.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2005_massingill_mattson_sanders_parallel_pattern_language_plpp',
      lugar: 'p. 4, 11 y 12',
    },
  ],
});
