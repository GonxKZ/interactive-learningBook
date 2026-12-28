import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asignador-ordenado-por-stream',
  nombre: 'asignador ordenado por stream',
  ingles: 'stream-ordered memory allocator',
  variantes: ['stream-ordered memory allocator', 'cudaMallocAsync', 'cudaFreeAsync'],
  necesidad:
    'Para soltar un búfer hay que saber que ningún kernel lo está usando. `cudaFree` lo averigua esperando a que acaben todos.',
  definicion:
    'Pedir y soltar memoria de la GPU como si fueran un trabajo más del [[stream-cuda|stream]]. La memoria vale desde ese punto de la cola hasta el punto en que se suelta. Lo soltado se queda en una reserva, y de ahí sale lo siguiente que se pida.',
  frontera:
    'La reserva se vacía cada vez que se espera a la GPU, salvo que se le ponga un umbral. Y desde otro stream esa memoria solo se puede tocar si un evento garantiza que ya se ha pedido y que todavía no se ha soltado.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'stream-cuda',
      vinculo: 'presupone',
      explicacion: 'El orden de la cola es lo que dice cuándo se puede volver a usar un búfer.',
    },
    {
      termino: 'pool',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquel reparte casillas iguales. Esta reserva da trozos de cualquier tamaño.',
    },
  ],
  citas: [
    { recurso: '17-2021-brennan-stream-ordered-allocator', lugar: '§Stream-ordered allocation semantics' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.3' },
  ],
});
