import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'medio-sincrono-medio-asincrono',
  nombre: 'medio síncrono, medio asíncrono',
  ingles: 'Half-Sync/Half-Async',
  variantes: ['Half-Sync/Half-Async', 'medio síncrono y medio asíncrono'],
  necesidad:
    'Lo que llega de la red o de un aparato hay que recogerlo enseguida y sin dormirse. Lo que se hace con ello puede tardar, y es mucho más fácil de escribir si puede esperar.',
  definicion:
    'Repartir un programa en dos capas con una cola en medio. La de abajo recoge lo que llega y nunca espera. La de arriba son hilos corrientes que sacan de la cola y pueden dormirse todo lo que necesiten.',
  frontera:
    'Pasar algo por la cola cuesta aunque sea muy poco lo que hay que hacer. Hay que guardarlo en memoria, coger un cerrojo y despertar a otro hilo.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Un hilo con `epoll_wait` y otros con una cola, un mutex y una variable de condición.' },
    cpp: { como: 'Igual que en C, con `std::jthread` y `std::condition_variable`.' },
    java: { como: 'Un hilo con el `Selector` y un `ExecutorService` para el trabajo.' },
    python: {
      como: 'El bucle de `asyncio` abajo, y `to_thread` para subir lo que tarda.',
      codigo: 'await asyncio.to_thread(analiza, partida)',
    },
    rust: { como: 'En Tokio, `spawn_blocking` manda lo que tarda a otros hilos.' },
    cuda: { como: 'La CPU deja encargos en un flujo y la GPU los hace. La cola es el flujo.' },
  },
  vecinos: [
    {
      termino: 'lider-y-seguidores',
      vinculo: 'alternativa-a',
      explicacion: 'Allí no hay cola. El hilo que recibe algo es el que lo atiende.',
    },
    {
      termino: 'reactor',
      vinculo: 'se-implementa-con',
      explicacion: 'La capa de abajo suele ser un Reactor que en vez de atender deja encargos.',
    },
  ],
  citas: [{ recurso: '16_pap_1995_schmidt_cranor_half_sync_half_async_pattern', lugar: 'p. 1 y 5' }],
});
