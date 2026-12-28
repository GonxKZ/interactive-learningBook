import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nccl',
  nombre: 'NCCL',
  ingles: 'NVIDIA Collective Communications Library',
  variantes: ['NVIDIA Collective Communications Library'],
  necesidad:
    'La mejor manera de sumar entre ocho GPU depende de qué cables las unen, y nadie quiere reescribir el programa para cada máquina.',
  definicion:
    'Biblioteca de NVIDIA con las [[operacion-colectiva|operaciones colectivas]] y el envío de mensajes entre GPU. Mira cómo están conectadas y elige el algoritmo. Cada operación es un kernel que se encola en un stream.',
  frontera:
    'No reparte el trabajo ni lanza procesos. Sus funciones se parecen a las de MPI, y no es una versión de MPI.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [{ termino: 'operacion-colectiva', vinculo: 'presupone', explicacion: 'Es lo que ofrece.' }],
  citas: [{ recurso: '17-2026-nvidia-nccl-overview', lugar: '§Overview of NCCL' }],
});
