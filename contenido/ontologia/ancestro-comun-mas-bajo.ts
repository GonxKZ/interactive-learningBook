import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ancestro-comun-mas-bajo',
  nombre: 'ancestro común más bajo',
  ingles: 'lowest common ancestor',
  variantes: ['LCA', 'lowest common ancestor', 'least common ancestor', 'ancestro común'],
  necesidad:
    'Hay que saber cuál es la carpeta más pequeña que contiene dos archivos, o dónde se separaron dos ramas de un historial.',
  definicion:
    'De los nodos de un árbol que tienen debajo a dos nodos dados, el que está más lejos de la raíz.',
  frontera:
    'Si uno de los dos está debajo del otro, la respuesta es el de arriba. En un árbol hay uno solo. En un grafo con varios padres por nodo puede haber más de uno.',
  falsosAmigos: [
    {
      palabra: 'más bajo',
      idioma: 'es',
      aclaracion:
        'Los árboles se dibujan con la raíz arriba. El más bajo es el que está más hondo, el más cercano a los dos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-dispersa',
      vinculo: 'se-implementa-con',
      explicacion: 'Paseando por el árbol, la pregunta se convierte en el mínimo de un trozo de una lista.',
    },
  ],
  citas: [{ recurso: 'cpalg-2026-lowest_common_ancestor_lca', lugar: 'introducción' }],
});
