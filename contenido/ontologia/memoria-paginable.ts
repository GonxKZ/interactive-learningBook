import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-paginable',
  nombre: 'memoria paginable',
  ingles: 'pageable memory',
  variantes: ['pageable'],
  necesidad:
    'Al sistema operativo le conviene poder cambiar de sitio lo que guarda un proceso, o sacarlo al disco si falta memoria.',
  definicion:
    'La memoria corriente de un proceso, la que dan `malloc`, `new` y `mmap`. El sistema operativo puede mover sus páginas o sacarlas de la RAM cuando quiera, y el programa no se entera.',
  frontera:
    'El programa no nota el cambio porque sus direcciones son virtuales y siguen valiendo. Quien lo nota es un dispositivo, que lee la RAM por su cuenta.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-fijada',
      vinculo: 'se-distingue-de',
      explicacion: 'La fijada no se puede mover, y a esta sí.',
    },
    {
      termino: 'paginacion-por-demanda',
      vinculo: 'presupone',
      explicacion: 'Las páginas se dan, se quitan y se cambian de marco mientras el programa corre.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.3' },
    { recurso: '17-2012-harris-optimize-data-transfers', lugar: '§Pinned Host Memory' },
  ],
});
