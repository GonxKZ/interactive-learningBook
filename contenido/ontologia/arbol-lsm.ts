import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-lsm',
  nombre: 'árbol LSM',
  ingles: 'log-structured merge-tree',
  variantes: ['árboles LSM', 'LSM-tree', 'árbol de mezcla'],
  necesidad:
    'Un índice en un árbol B obliga a leer y escribir una página por cada fila que llega con una clave al azar. Hacía falta poder encontrar cada clave sin tener que ir a colocarla en su página en el momento.',
  definicion:
    'Estructura ordenada que recibe los cambios en la memoria y los pasa después al disco por tandas, fundiendo lo nuevo con lo que ya había en escrituras largas y seguidas. Está hecha de varias partes de tamaño creciente, y una misma clave puede tener versiones en más de una.',
  frontera:
    'El artículo de 1996 describe árboles que se funden poco a poco con una mezcla rodante. Los sistemas de hoy funden archivos enteros que no cambian, y también se llaman así. Se parecen en lo que cuestan y no en cómo están hechos.',
  falsosAmigos: [
    {
      palabra: 'log',
      idioma: 'en',
      aclaracion:
        'El *log* del nombre no es el registro en el que se apunta cada cambio antes de confirmarlo, aunque casi todos lleven uno. Viene de los sistemas de archivos que escriben siempre en sitios nuevos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-b',
      vinculo: 'alternativa-a',
      explicacion:
        'Los dos mantienen un índice ordenado en el disco. El árbol B cambia cada página en su sitio, y el LSM junta los cambios y vuelve a escribir.',
    },
    {
      termino: 'memtable',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la parte que está en la memoria y recibe lo nuevo.',
    },
    {
      termino: 'sstable',
      vinculo: 'se-implementa-con',
      explicacion: 'En los sistemas de hoy, cada parte del disco es una o varias de estas tablas.',
    },
  ],
  citas: [
    { recurso: '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree', lugar: '§2, pp. 4-7' },
    { recurso: 'arxiv-2019-luo-carey-lsm-survey', lugar: '§2.1-2.2, pp. 2-4' },
  ],
});
