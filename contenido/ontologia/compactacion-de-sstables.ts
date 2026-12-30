import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compactacion-de-sstables',
  nombre: 'compactación',
  ingles: 'compaction',
  variantes: ['compactaciones', 'compactación de SSTables', 'compactación mayor', 'compactación menor'],
  necesidad:
    'Cada volcado deja una SSTable más, y una búsqueda puede tener que mirar en todas. Además, las versiones viejas y lo borrado siguen ocupando sitio.',
  definicion:
    'Fundir varias SSTables en otras nuevas, quedándose con la versión más reciente de cada clave, y tirar las de antes. Se hace en segundo plano y es la mayor parte de lo que escribe un árbol LSM.',
  frontera:
    'Google llama compactación menor a volcar la memtable, que no funde nada, y compactación mayor a la que junta todas las tablas en una. Solo cuando no queda nada más viejo debajo se pueden tirar las entradas de borrado.',
  falsosAmigos: [
    {
      palabra: 'compactación',
      idioma: 'es',
      aclaracion:
        'También se llama compactar a mover trozos de memoria para que no queden huecos entre ellos. Una compactación de SSTables escribe archivos nuevos y tira los viejos.',
    },
    {
      palabra: 'compression',
      idioma: 'en',
      aclaracion: 'Comprimir es guardar lo mismo en menos bytes. Compactar es quitar lo que sobra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'sstable', vinculo: 'presupone', explicacion: 'Lo que se funde son SSTables enteras.' },
    {
      termino: 'mezcla-rodante',
      vinculo: 'se-distingue-de',
      explicacion: 'La mezcla rodante hacía el mismo trabajo poco a poco y sin acabar nunca.',
    },
    {
      termino: 'amplificacion-de-escritura',
      vinculo: 'se-distingue-de',
      explicacion: 'La compactación es el trabajo. La amplificación dice cuánto ha costado.',
    },
  ],
  citas: [
    { recurso: '16_pap_2006_chang_dean_ghemawat_bigtable_osdi', lugar: '§5.4, p. 6' },
    { recurso: 'arxiv-2019-luo-carey-lsm-survey', lugar: '§2.2.1, p. 3' },
  ],
});
