import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bufer-de-fila',
  nombre: 'búfer de fila',
  ingles: 'row buffer',
  variantes: ['búferes de fila', 'row buffer', 'row-buffer'],
  necesidad:
    'Una celda no puede empujar ella sola el dato hasta el procesador, y al leerla lo pierde. Algo tiene que recogerlo, amplificarlo y guardarlo mientras la fila está abierta.',
  definicion:
    'Hilera de amplificadores de lectura de un [[banco-de-memoria|banco]], uno por columna, que retiene la fila abierta. Todas las lecturas y escrituras pasan por él.',
  frontera:
    'Suele explicarse como una pequeña caché de la última fila, y para calcular tiempos funciona. Pero no guarda una copia: con la fila abierta, el dato bueno es el del búfer, y las celdas siguen conectadas a él.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'banco-de-memoria',
      vinculo: 'parte-de',
      explicacion: 'Cada banco tiene el suyo y solo cabe una fila.',
    },
    {
      termino: 'cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los dos hacen barato volver a lo que se acaba de usar. La caché elige qué guarda y tiene muchos sitios. El búfer tiene uno, y lo ocupa la fila que se haya abierto.',
    },
  ],
  citas: [
    { recurso: 'kim-mutlu-2014-rowhammer', lugar: '§2.2, p. 2' },
    { recurso: 'kim-mutlu-2012-salp-dram', lugar: '§2.1, p. 3' },
  ],
});
