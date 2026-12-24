import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'count-min-sketch',
  nombre: 'Count-Min',
  ingles: 'Count-Min sketch',
  variantes: ['Count-Min sketch', 'resumen Count-Min', 'CM sketch'],
  necesidad:
    'Se quiere saber cuántas veces ha pasado cada cosa en una lista que no se acaba, y un contador por cosa distinta no cabe.',
  definicion:
    'Tabla de contadores con unas cuantas filas. Cada cosa tiene uno en cada fila, que comparte con otras, y al pasar los suma todos. Su cuenta es el menor de los suyos.',
  frontera:
    'La cuenta que da es la buena o mayor. Lo que se pasa depende de cuánto ha pasado en total, y por eso a lo que sale poco le puede dar muchas veces más de las que son.',
  falsosAmigos: [
    {
      palabra: 'sketch',
      idioma: 'en',
      aclaracion:
        'Es un boceto, un resumen pequeño de muchos datos. En español un «sketch» es una escena cómica.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'filtro-de-bloom',
      vinculo: 'se-distingue-de',
      explicacion:
        'Se parecen en que las cosas comparten sitio. Este cuenta, y el filtro solo dice si algo ha pasado.',
    },
  ],
  citas: [{ recurso: 'cormode-muthukrishnan-2005-cms', lugar: '§3 y §4.1, pp. 5-8' }],
});
