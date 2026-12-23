import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tableta',
  nombre: 'tableta',
  ingles: 'tablet',
  variantes: ['tabletas', 'tablets'],
  necesidad:
    'Una tabla de miles de millones de filas no cabe en una máquina, y se quiere que las filas vecinas sigan juntas.',
  definicion:
    'Tramo de filas seguidas de una tabla de Bigtable, de entre 100 y 200 MB. Lo atiende un solo servidor, y es lo que se mueve de una máquina a otra.',
  frontera:
    'El servidor que la atiende no es quien guarda los datos. Están en GFS, y por eso cambiarla de servidor no obliga a copiarlos.',
  falsosAmigos: [
    { palabra: 'tablet', idioma: 'en', aclaracion: 'Nada que ver con el ordenador que se usa con el dedo.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'particion-horizontal',
      vinculo: 'es-un',
      explicacion: 'Se corta por rangos de la clave de fila.',
    },
    {
      termino: 'sstable',
      vinculo: 'se-implementa-con',
      explicacion: 'Lo que ya no está en memoria son unas cuantas SSTables.',
    },
  ],
  citas: [{ recurso: '16_pap_2006_chang_dean_ghemawat_bigtable_osdi', lugar: '§2, p. 2, y §5, p. 4' }],
});
