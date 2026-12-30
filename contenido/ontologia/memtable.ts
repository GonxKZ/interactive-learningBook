import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memtable',
  nombre: 'memtable',
  ingles: 'memtable',
  variantes: ['memtables'],
  necesidad:
    'Lo que acaba de llegar tiene que poder encontrarse aunque todavía no esté en ningún archivo ordenado, y tiene que salir en orden cuando se escriba.',
  definicion:
    'Tabla ordenada que está en la memoria y guarda las escrituras más recientes de un árbol LSM. Cuando llega a su tope se congela, se escribe entera en una SSTable y la sustituye otra vacía.',
  frontera:
    'No sobrevive a un corte de luz. Lo que tiene dentro se recupera volviendo a leer el registro, así que sin registro se pierde.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-lsm',
      vinculo: 'parte-de',
      explicacion: 'Es la parte que recibe todas las escrituras.',
    },
    {
      termino: 'skip-list',
      vinculo: 'se-implementa-con',
      explicacion: 'Muchas son una skip list, que admite lectores mientras se inserta.',
    },
    {
      termino: 'sstable',
      vinculo: 'se-distingue-de',
      explicacion:
        'La memtable cambia con cada escritura y está en la memoria. La SSTable está en el disco y no cambia.',
    },
  ],
  citas: [
    { recurso: '16_pap_2006_chang_dean_ghemawat_bigtable_osdi', lugar: '§5.3-5.4, p. 6' },
    { recurso: '16_gui_2024_cmu_15445_09_indexes2', lugar: '§2, p. 1' },
  ],
});
