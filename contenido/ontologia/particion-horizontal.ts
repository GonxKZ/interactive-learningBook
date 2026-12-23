import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'particion-horizontal',
  nombre: 'partición horizontal',
  ingles: 'horizontal partitioning',
  variantes: ['particiones horizontales', 'partición de datos', 'sharding', 'shard'],
  necesidad: 'Una tabla no cabe en una máquina, o cabe y no la puede atender ella sola.',
  definicion:
    'Reparto de las filas de una tabla en grupos que no se solapan, cada uno en una máquina, según el valor de una columna.',
  frontera:
    'Todas las filas conservan todas sus columnas. Si se reparten las columnas es una partición vertical, y si se guardan las mismas filas en varios sitios son copias.',
  falsosAmigos: [
    {
      palabra: 'partition',
      idioma: 'en',
      aclaracion:
        'También se llama así a un corte de la red que deja a las máquinas en dos grupos que no se hablan.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hashing-consistente',
      vinculo: 'se-implementa-con',
      explicacion: 'Es una manera de decidir a qué máquina va cada fila.',
    },
  ],
  citas: [{ recurso: '16_gui_2024_cmu_15445_22_distributed', lugar: '§4, pp. 3-4' }],
});
