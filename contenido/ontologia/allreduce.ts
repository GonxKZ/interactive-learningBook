import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'allreduce',
  nombre: 'AllReduce',
  ingles: 'allreduce',
  variantes: ['all-reduce', 'allreduce'],
  necesidad:
    'Si cada tarjeta ha calculado el gradiente con sus ejemplos, a todas les hace falta la suma de los gradientes de todas, y no solo a una.',
  definicion:
    '[[operacion-colectiva|Operación colectiva]] en la que cada procesador pone un vector y todos acaban con la suma, número a número, de los vectores de todos. En lugar de una suma puede ser un máximo o un mínimo.',
  frontera:
    'Da lo mismo que un ReduceScatter seguido de un AllGather, y suele hacerse así cuando el vector es largo. La memoria no se comparte, y cada uno se queda con su copia del resultado.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reduccion',
      vinculo: 'es-un',
      explicacion: 'La reducción deja el resultado en un sitio. Aquí lo tienen todos.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-nccl-collectives-guide', lugar: '§AllReduce' },
    { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: 'pág. 284' },
  ],
});
