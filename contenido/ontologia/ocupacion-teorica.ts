import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ocupacion-teorica',
  nombre: 'ocupación teórica',
  ingles: 'theoretical occupancy',
  variantes: ['theoretical occupancy'],
  necesidad:
    'Antes de lanzar un kernel se quiere saber cuántos de sus warps van a poder estar a la vez en un SM, para elegir el tamaño del bloque.',
  definicion:
    'La [[ocupacion]] que tendría un SM con todos los bloques que le caben, según sus registros, su memoria compartida, sus hilos por bloque y los límites de la GPU.',
  frontera:
    'Es un máximo que se calcula, y no una medida. Si hay menos bloques que sitios, o si unos acaban mucho antes que otros, la de verdad es menor.',
  falsosAmigos: [
    {
      palabra: 'teórica',
      idioma: 'es',
      aclaracion:
        'No quiere decir que sea aproximada. La cuenta de los bloques que caben es exacta, y lo que no sabe es cuántos habrá.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocupacion',
      vinculo: 'es-un',
      explicacion: 'Es la ocupación con el SM lleno de bloques.',
    },
    {
      termino: 'ocupacion-alcanzada',
      vinculo: 'se-distingue-de',
      explicacion: 'Una se calcula sin ejecutar nada. La otra se mide.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-nsight-kernel-profiling-guide', lugar: '§2.2, tabla 1' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§11.1' },
  ],
});
