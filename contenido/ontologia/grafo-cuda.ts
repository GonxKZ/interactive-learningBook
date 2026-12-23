import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafo-cuda',
  nombre: 'grafo de CUDA',
  ingles: 'CUDA graph',
  variantes: ['CUDA graph', 'grafos de CUDA', 'cudaGraph_t'],
  necesidad:
    'Dar la orden de lanzar un kernel le cuesta a la CPU unos microsegundos. Si el kernel dura menos que eso, la GPU pasa más tiempo esperando órdenes que calculando.',
  definicion:
    'Una serie de trabajos de la GPU y de quién va antes que quién, preparada de antemano. Se prepara una vez y después se lanza entera con una sola llamada, todas las veces que haga falta.',
  frontera:
    'Los kernels tardan lo mismo. Lo que se ahorra es darles la orden, así que con kernels largos no se nota. Y se queda con los argumentos que había al prepararlo.',
  falsosAmigos: [
    {
      palabra: 'grafo',
      idioma: 'es',
      aclaracion: 'Es un grafo de tareas, sin ciclos. No tiene que ver con recorrer grafos en la GPU.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'captura-de-stream',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la manera más corta de hacer uno, sin escribir a mano sus nodos.',
    },
    {
      termino: 'grafo-de-fotograma',
      vinculo: 'se-distingue-de',
      explicacion:
        'El de un motor de juegos lo prepara el motor en cada fotograma, para saber qué necesita a qué. Este lo ejecuta el controlador de la GPU y se guarda.',
    },
  ],
  citas: [
    { recurso: '17-2019-gray-cuda-graphs', lugar: '§CUDA Graph Implementation' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.2' },
  ],
});
