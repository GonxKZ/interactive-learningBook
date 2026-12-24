import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-de-segmentos',
  nombre: 'árbol de segmentos',
  ingles: 'segment tree',
  variantes: ['árboles de segmentos', 'segment tree'],
  necesidad:
    'Se pregunta por el mínimo de un trozo de una lista que cambia, y un mínimo no se puede sacar restando.',
  definicion:
    'Árbol binario con un elemento de la lista en cada hoja. Cada nodo de dentro guarda el resultado de juntar sus dos hijos, así que resume un trozo seguido de la lista.',
  frontera:
    'La operación tiene que ser asociativa. No hace falta que sea conmutativa ni que se pueda deshacer.',
  falsosAmigos: [
    {
      palabra: 'segmento',
      idioma: 'es',
      aclaracion:
        'Aquí es un trozo seguido de una lista. No tiene que ver con los segmentos de la memoria ni con los de un ejecutable.',
    },
    {
      palabra: 'segment tree',
      idioma: 'en',
      aclaracion:
        'En geometría se llama igual a otra estructura, que guarda intervalos y dice cuáles contienen un punto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asociatividad',
      vinculo: 'presupone',
      explicacion:
        'Un trozo se junta por partes, y da igual por dónde se parta si la operación es asociativa.',
    },
    {
      termino: 'disposicion-de-eytzinger',
      vinculo: 'se-implementa-con',
      explicacion: 'Los hijos del nodo v están en 2v y 2v + 1, y no hacen falta punteros.',
    },
  ],
  citas: [
    { recurso: 'slotin-2022-alg-12_segment_trees', lugar: '«Segment Tree Structure»' },
    { recurso: 'cpalg-2026-segment_tree', lugar: '«Structure of the Segment Tree»' },
  ],
});
