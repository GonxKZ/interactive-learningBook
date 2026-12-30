import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-de-morton',
  nombre: 'código de Morton',
  ingles: 'Morton code',
  variantes: ['códigos de Morton', 'Morton code', 'orden Z'],
  necesidad:
    'Las cosas que están cerca en el espacio deberían acabar cerca en una lista, y un punto tiene tres coordenadas.',
  definicion:
    'Número que sale de intercalar los bits de las coordenadas de un punto. Al ordenar por él, lo que queda seguido en la lista suele estar cerca en el espacio.',
  frontera:
    'A veces falla. A los dos lados del corte de en medio hay puntos que se tocan y tienen códigos muy distintos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'jerarquia-de-volumenes-envolventes',
      vinculo: 'presupone',
      explicacion: 'Con las cosas en este orden, el árbol sale de comparar códigos vecinos.',
    },
    {
      termino: 'arbol-radix',
      vinculo: 'presupone',
      explicacion: 'Los nodos son los grupos de códigos que empiezan por los mismos bits.',
    },
  ],
  citas: [
    { recurso: '15_pap_2012_karras_parallel_bvh_octree_kdtree_nvidia', lugar: 'p. 2' },
    { recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_bvh', lugar: '§ 7.3.3' },
  ],
});
