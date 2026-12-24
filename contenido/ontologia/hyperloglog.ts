import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hyperloglog',
  nombre: 'HyperLogLog',
  ingles: 'HyperLogLog',
  variantes: ['HLL'],
  necesidad:
    'Para contar cuántas cosas distintas han pasado hay que acordarse de todas las que ya se han visto.',
  definicion:
    'Unos miles de registros. El hash de cada cosa elige uno, y ese registro guarda el mayor número de ceros con que ha empezado un hash de los suyos, más uno. De todos juntos sale una estimación de cuántas distintas había.',
  frontera:
    'No sabe cuáles eran. Con m registros se equivoca de media en 1,04 entre la raíz de m. Dos se juntan quedándose con el mayor de cada registro, y no se pueden restar.',
  falsosAmigos: [
    {
      palabra: 'log log',
      idioma: 'en',
      aclaracion:
        'No es un registro de sucesos. Es el logaritmo del logaritmo, lo que ocupa cada registro según crece la cuenta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'count-min-sketch',
      vinculo: 'se-distingue-de',
      explicacion: 'El otro dice cuántas veces ha pasado una cosa. Este, cuántas cosas distintas han pasado.',
    },
  ],
  citas: [{ recurso: 'flajolet-2007-hyperloglog', lugar: '§1, pp. 3-4, y §4, pp. 13-15' }],
});
