import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ordenacion-estable',
  nombre: 'ordenación estable',
  ingles: 'stable sort',
  variantes: ['ordenaciones estables', 'ordenación estable', 'stable sort', 'stable sorting'],
  necesidad:
    'Se ordena una lista por una cosa y después por otra, y se quiere que los que empatan en la segunda sigan como los dejó la primera.',
  definicion: 'Ordenación en la que dos elementos que empatan quedan en el mismo orden en que estaban.',
  frontera:
    'Solo se nota si los que empatan se distinguen en algo. Dos números iguales no se distinguen, y da lo mismo cuál va antes.',
  falsosAmigos: [
    {
      palabra: 'estabilidad numérica',
      idioma: 'es',
      aclaracion: 'Que un algoritmo no agrande los errores de redondeo. No tiene nada que ver con el orden.',
    },
  ],
  lenguajes: {
    c: {
      como: '`qsort` no lo promete.',
    },
    cpp: {
      como: '`std::stable_sort`. `std::sort` no lo es.',
      codigo: 'std::stable_sort(v.begin(), v.end());',
    },
    java: {
      como: '`Collections.sort` lo es, y `Arrays.sort` también cuando ordena objetos.',
    },
    python: {
      como: '`sorted` y `list.sort`.',
      codigo: 'personas.sort(key=lambda p: p.edad)',
    },
    rust: {
      como: '`sort` lo es y `sort_unstable`, no.',
      codigo: 'v.sort_by_key(|p| p.edad);',
    },
    cuda: {
      como: 'Depende de la biblioteca. Radix lo es.',
    },
  },
  vecinos: [
    {
      termino: 'mergesort',
      vinculo: 'se-implementa-con',
      explicacion: 'Es estable si al empatar pasa antes el de la izquierda.',
    },
  ],
  citas: [
    {
      recurso: '08-spec-2026-eel-alg-sorting',
      lugar: '[alg.sorting.general], párr. 8',
    },
    {
      recurso: 'mehlhorn-sanders-2007-toolbox',
      lugar: 'p. 116',
    },
  ],
});
