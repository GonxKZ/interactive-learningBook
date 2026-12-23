import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entrada-de-borrado',
  nombre: 'entrada de borrado',
  ingles: 'tombstone',
  variantes: ['entradas de borrado', 'lápida', 'lápidas', 'tombstones'],
  necesidad:
    'Lo que hay que borrar está en un archivo que no se puede cambiar, y a lo mejor en varios. Aun así, desde ese momento nadie debe encontrarlo.',
  definicion:
    'Entrada que dice que una clave está borrada. Se guarda como cualquier otra escritura, tapa las versiones más viejas y desaparece con ellas cuando una compactación ya no tiene nada más viejo debajo.',
  frontera:
    'Borrar así ocupa más sitio durante un tiempo, y el dato sigue en el disco hasta que le llega su compactación. Si se tira la entrada antes de hora, la versión vieja vuelve a aparecer.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'compactacion-de-sstables',
      vinculo: 'presupone',
      explicacion: 'Es la que la lleva hacia abajo y la acaba quitando.',
    },
    {
      termino: 'sstable',
      vinculo: 'presupone',
      explicacion: 'Hace falta porque una SSTable no se puede modificar.',
    },
  ],
  citas: [
    { recurso: '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree', lugar: '§2.3, p. 8' },
    { recurso: '16_pap_2006_chang_dean_ghemawat_bigtable_osdi', lugar: '§5.4, p. 6' },
  ],
});
