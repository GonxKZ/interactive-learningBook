import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'motor-de-copia',
  nombre: 'motor de copia',
  ingles: 'copy engine',
  variantes: ['copy engine', 'motores de copia'],
  necesidad:
    'Si los núcleos de la GPU tuvieran que mover los datos que llegan de la CPU, no podrían calcular mientras tanto.',
  definicion:
    'Parte de la GPU que solo copia. Lee y escribe por el bus sin gastar núcleos, y trabaja a la vez que los kernels.',
  frontera:
    'Cada uno lleva una copia a la vez en un sentido. Con dos se puede subir y bajar al mismo tiempo, y dos subidas siguen yendo una detrás de otra.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dma',
      vinculo: 'se-implementa-con',
      explicacion: 'Copia por DMA, sin que la CPU toque los datos.',
    },
    {
      termino: 'memoria-fijada',
      vinculo: 'presupone',
      explicacion: 'Lee direcciones de la RAM que no pueden cambiar mientras copia.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1.2' }],
});
