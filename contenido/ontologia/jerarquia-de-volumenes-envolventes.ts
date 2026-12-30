import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'jerarquia-de-volumenes-envolventes',
  nombre: 'jerarquía de cajas',
  ingles: 'bounding volume hierarchy',
  variantes: [
    'jerarquías de cajas',
    'jerarquía de volúmenes envolventes',
    'jerarquías de volúmenes envolventes',
    'BVH',
    'árbol de cajas',
    'árboles de cajas',
  ],
  necesidad:
    'Si nueve mil cosas tienen cada una su caja, un disparo tiene que probar las nueve mil. Metiéndolas en cajas más grandes se descartan muchas de una vez.',
  definicion:
    'Árbol binario en el que cada hoja es la caja de un objeto y cada nodo de dentro es la caja que contiene a sus dos hijos. Si algo no toca un nodo, no toca nada de lo que cuelga de él.',
  frontera:
    'Las cajas de dos hermanos pueden solaparse, y entonces hay que bajar por los dos. El orden de los hijos da igual, al revés que en un árbol de búsqueda.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'caja-envolvente-alineada',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada nodo guarda una. También se puede hacer con esferas.',
    },
  ],
  citas: [{ recurso: '15_pap_2019_catto_dynamic_bounding_volume_hierarchies_gdc', lugar: 'pp. 16–22' }],
});
