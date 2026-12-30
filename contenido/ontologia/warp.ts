import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'warp',
  nombre: 'warp',
  ingles: 'warp',
  variantes: ['warps', 'wavefront'],
  necesidad:
    'Decidir en cada ciclo qué hace cada uno de mil hilos costaría más circuito que hacer las cuentas. Decidirlo por grupos sale mucho más barato.',
  definicion:
    'Grupo de 32 hilos seguidos de un mismo bloque a los que el [[sm|SM]] da las instrucciones de una en una, la misma para todos.',
  frontera:
    'No sale en el programa ni se puede elegir su tamaño. Si el número de hilos del bloque no es múltiplo de 32, el último warp va con carriles vacíos. Dos bloques nunca comparten uno.',
  falsosAmigos: [
    {
      palabra: 'warp',
      idioma: 'en',
      aclaracion:
        'Es la urdimbre, los hilos paralelos que se tensan en un telar. No es la deformación ni la velocidad *warp*.',
    },
    { palabra: 'wavefront', idioma: 'en', aclaracion: 'Es como lo llama AMD, y su tamaño puede ser otro.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hilo',
      vinculo: 'presupone',
      explicacion: 'Un warp está hecho de hilos de CUDA, y no del sistema operativo.',
    },
    {
      termino: 'sm',
      vinculo: 'presupone',
      explicacion: 'Es quien parte los bloques en warps y les da instrucciones.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.1 y §3.2.2.2' },
    { recurso: '17-2024-eth-mutlu-gpu-architecture', lugar: 'diap. 18' },
  ],
});
