import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'lanzamiento-cooperativo',
  nombre: 'lanzamiento cooperativo',
  ingles: 'cooperative launch',
  variantes: ['cooperative launch', 'cudaLaunchCooperativeKernel'],
  necesidad:
    'En un lanzamiento corriente los bloques entran según van quedando huecos. Si los que están dentro esperan a uno que todavía no ha entrado, no acaban y no le dejan sitio.',
  definicion:
    'Forma de lanzar un kernel en la que todos sus bloques están dentro de la GPU a la vez. Permite que se esperen unos a otros con `sync()`, y si no caben da un error.',
  frontera:
    'El kernel no va más rápido por lanzarse así. Cabe un número fijo de bloques, y no se puede superar aunque la GPU esté vacía.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquella junta a los hilos de un bloque en cualquier kernel. Este es el permiso que hace falta para juntar a los de todos.',
    },
    {
      termino: 'ocupacion',
      vinculo: 'presupone',
      explicacion:
        'Los bloques que caben a la vez salen de multiplicar los que admite un SM por el número de SM.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.4.8.1' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.7.3.6.2.1' },
  ],
});
