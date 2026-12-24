import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operacion-colectiva',
  nombre: 'operación colectiva',
  ingles: 'collective operation',
  variantes: ['colectiva', 'collective'],
  necesidad:
    'Cuando varias tarjetas trabajan juntas se repiten unos pocos intercambios, como que todas acaben con la suma de lo que tiene cada una. Escribirlos con mensajes sueltos es largo, y el orden de los mensajes cambia mucho lo que se tarda.',
  definicion:
    'Intercambio de datos en el que participan a la vez todos los procesadores de un grupo, cada uno con su parte. Las más usadas son Broadcast, Reduce, [[allreduce|AllReduce]], AllGather, ReduceScatter y AlltoAll.',
  frontera:
    'Tienen que llamarla todos, con la misma cantidad y el mismo tipo de dato. Si uno no la llama, los demás se quedan esperando.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'allreduce', vinculo: 'se-implementa-con', explicacion: 'Es la más corriente al entrenar.' },
    {
      termino: 'barrera-de-hilos',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una barrera hace que todos lleguen a un punto. Una colectiva, además, reparte o junta datos.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-nccl-collectives-guide', lugar: '§Collective Operations' },
    { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: 'pág. 281' },
  ],
});
