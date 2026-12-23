import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sstable',
  nombre: 'SSTable',
  ingles: 'sorted string table',
  variantes: ['SSTables'],
  necesidad:
    'Al volcar la memoria en un archivo hace falta un formato en el que se pueda encontrar una clave sin leerlo entero y que se pueda escribir de una vez.',
  definicion:
    'Archivo que guarda un mapa ordenado de claves a valores y que no cambia después de escribirse. Está partido en bloques, y al final lleva un índice con el que se sabe en qué bloque buscar cada clave.',
  frontera:
    'El nombre no fija un formato. La de Bigtable, la de LevelDB y la de Cassandra se parecen, y ninguna puede leer los archivos de otra. En algunos textos es un trozo de un nivel, y en otros, el nivel entero.',
  falsosAmigos: [
    {
      palabra: 'table',
      idioma: 'en',
      aclaracion:
        'No es una tabla de la base de datos. Una tabla de Bigtable está repartida en muchas SSTables, y para verla entera hay que juntarlas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memtable',
      vinculo: 'se-distingue-de',
      explicacion: 'La SSTable es lo que queda en el disco cuando se vuelca una memtable.',
    },
    {
      termino: 'filtro-de-bloom',
      vinculo: 'se-implementa-con',
      explicacion: 'Casi siempre lleva uno, para no leer la tabla cuando la clave no está.',
    },
  ],
  citas: [
    { recurso: '16_pap_2006_chang_dean_ghemawat_bigtable_osdi', lugar: '§4, pp. 3-4' },
    { recurso: 'arxiv-2019-luo-carey-lsm-survey', lugar: '§2.2.1, p. 3' },
  ],
});
