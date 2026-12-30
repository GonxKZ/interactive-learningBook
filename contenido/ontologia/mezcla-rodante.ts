import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mezcla-rodante',
  nombre: 'mezcla rodante',
  ingles: 'rolling merge',
  variantes: ['mezclas rodantes'],
  necesidad:
    'El árbol de la memoria se llena y hay que pasar una parte al del disco sin ir a buscar cada página por separado y sin parar a nadie.',
  definicion:
    'Proceso continuo que recorre en orden las claves de dos partes de un árbol LSM, saca entradas de la pequeña, las junta con las de la grande y escribe el resultado en bloques nuevos. Al llegar a la última clave empieza otra vez por la primera.',
  frontera:
    'Es la forma que propuso el artículo de 1996. Los sistemas de hoy no la usan, porque es difícil de programar, y hacen compactaciones de archivos enteros.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-lsm',
      vinculo: 'parte-de',
      explicacion: 'Es lo que mueve las entradas de una parte del árbol a la siguiente.',
    },
    {
      termino: 'compactacion-de-sstables',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una compactación empieza y acaba, y deja archivos completos. La mezcla rodante no termina nunca.',
    },
  ],
  citas: [
    { recurso: '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree', lugar: '§2 y §2.1, pp. 4-7' },
    { recurso: 'arxiv-2019-luo-carey-lsm-survey', lugar: '§2.1, p. 2' },
  ],
});
