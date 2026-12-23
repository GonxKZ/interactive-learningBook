import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'stream-cuda',
  nombre: 'stream',
  ingles: 'CUDA stream',
  variantes: ['CUDA stream', 'streams', 'streams de CUDA', 'cudaStream_t'],
  necesidad:
    'Mientras la GPU calcula con unos datos, los siguientes podrían ir llegando. Hay que poder decirle qué cosas van una detrás de otra y cuáles no tienen nada que ver.',
  definicion:
    'Cola de trabajos para la GPU. Los que están en la misma se hacen en el orden en que se pidieron. Los de dos colas distintas se pueden hacer a la vez, si hay sitio.',
  frontera:
    'Que se puedan solapar no quiere decir que se solapen. Dos subidas en dos streams siguen yendo por el mismo cable. Y tampoco hay ningún orden entre ellos, salvo que se ponga con un [[evento-cuda|evento]].',
  falsosAmigos: [
    {
      palabra: 'stream',
      idioma: 'en',
      aclaracion:
        'En C++ es un flujo de caracteres, como `std::cout`, y en las redes, una secuencia de bytes. Aquí lo que va en fila son copias y kernels.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'motor-de-copia',
      vinculo: 'se-implementa-con',
      explicacion:
        'Con las copias en un stream y los kernels en otro, el motor de copia y los núcleos trabajan a la vez.',
    },
    {
      termino: 'asincronia',
      vinculo: 'presupone',
      explicacion: 'Lo que se mete en un stream se queda apuntado, y la CPU sigue con lo suyo.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.5.2' },
    { recurso: '17-2012-harris-overlap-data-transfers', lugar: '§CUDA Streams' },
  ],
});
