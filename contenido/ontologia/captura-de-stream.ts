import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'captura-de-stream',
  nombre: 'captura de un stream',
  ingles: 'stream capture',
  variantes: ['stream capture', 'capturar un stream', 'captura de streams'],
  necesidad:
    'Escribir un grafo nodo a nodo es largo, y los kernels que lanza una biblioteca por dentro no se ven.',
  definicion:
    'Hacer un [[grafo-cuda|grafo]] apuntando lo que se mete en un stream entre dos llamadas. Mientras dura, los kernels y las copias no se ejecutan.',
  frontera:
    'Se apuntan las llamadas con los argumentos de ese momento. Lo que haga el programa de la CPU entre una y otra no entra, y tampoco se puede esperar a la GPU, porque no hay nada ejecutándose.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'grafo-cuda',
      vinculo: 'presupone',
      explicacion: 'Es lo que devuelve. La otra manera de hacerlo es añadir los nodos uno a uno.',
    },
    {
      termino: 'evento-cuda',
      vinculo: 'presupone',
      explicacion: 'Las esperas entre streams que haya en medio se convierten en flechas del grafo.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.2.2.1.2' }],
});
