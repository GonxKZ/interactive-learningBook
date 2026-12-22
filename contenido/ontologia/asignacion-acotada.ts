import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asignacion-acotada',
  nombre: 'asignación acotada',
  ingles: 'bounded-time allocation',
  variantes: ['bloques de tamaño fijo', 'memory pool', 'fixed-size block pool'],
  necesidad:
    'Pedir memoria a un asignador corriente tarda más o menos según cómo esté el montón. Si una tarea con plazo lo hace, nadie puede decir cuánto dura esa tarea.',
  definicion:
    'Forma de repartir memoria en la que pedir y devolver cuestan, como mucho, un tiempo que se conoce de antemano. La más corriente es una reserva de bloques iguales enlazados: pedir es coger el primero y devolver, ponerlo delante. La más sencilla es no pedir nada y reservarlo todo antes de arrancar.',
  frontera:
    'Acota el tiempo, no la cantidad. La reserva puede quedarse vacía, y entonces hay que decidir qué hace el programa. A cambio de esa rapidez se desperdicia la parte de cada bloque que no se usa. Y si la comparten dos tareas, hay que protegerla, y el tiempo de esa protección también cuenta.',
  falsosAmigos: [
    {
      palabra: 'memory pool',
      idioma: 'en',
      aclaracion:
        'A veces se llama así a cualquier reserva que se pide de una vez y se reparte después, aunque los trozos sean de tamaños distintos y buscarlos no tenga un tope.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una matriz estática de bloques y un puntero al primero libre. No hace falta ninguna biblioteca.',
      codigo: 'static Bloque bolsa[32];\nstatic Bloque *libre;',
    },
    cpp: {
      como: 'Lo mismo que en C, o `std::pmr::monotonic_buffer_resource` sobre una matriz propia, que solo avanza un puntero y no devuelve nada hasta el final.',
    },
    java: {
      como: 'El programa puede guardar objetos usados y volver a usarlos. Lo que tarda `new`, y cuándo entra el recolector de basura, no lo decide él.',
    },
    python: {
      noExiste: 'Casi cualquier expresión crea objetos, y el intérprete no promete cuánto tarda.',
    },
    rust: {
      como: 'Con `#![no_std]` y sin la biblioteca `alloc` no hay montón, así que todo se reserva al compilar o vive en la pila.',
    },
    cuda: {
      como: 'Lo habitual es pedirlo todo desde el anfitrión antes de lanzar el trabajo y no pedir nada dentro.',
    },
  },
  vecinos: [
    {
      termino: 'fragmentacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con bloques iguales no quedan huecos inservibles entre medias. El desperdicio pasa dentro de cada bloque.',
    },
    {
      termino: 'wcet',
      vinculo: 'se-distingue-de',
      explicacion: 'Que pedir memoria esté acotado permite que lo esté la tarea que la pide.',
    },
  ],
  citas: [
    { recurso: 'barry-2024-mastering-freertos', lugar: '§3.1.3 a §3.1.5, p. 33 y 34' },
    { recurso: 'wilhelm-2008-wcet-survey', lugar: '§1, p. 36:1 y 36:2' },
  ],
});
