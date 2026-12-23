import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'intervalo-de-confianza',
  nombre: 'intervalo de confianza',
  ingles: 'confidence interval',
  variantes: ['confidence interval', 'intervalos de confianza'],
  necesidad:
    'La media de treinta medidas no es la que saldría midiendo sin parar. Hace falta decir cuánto se puede alejar una de la otra.',
  definicion:
    'Par de valores que se calcula con las medidas y que, repitiendo el experimento entero muchas veces, dejaría dentro el valor buscado en una parte de ellas fijada de antemano, que suele ser el 95 %.',
  frontera:
    'No dice dónde caerá la próxima medida, que puede salir muy lejos. Y el 95 % solo se cumple si las medidas son independientes y si son bastantes para que las raras hayan tenido ocasión de salir.',
  falsosAmigos: [
    {
      palabra: 'confianza',
      idioma: 'es',
      aclaracion:
        'Es la parte de las veces que acierta la manera de calcularlo, y no lo seguro que está quien lo calcula.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'percentil',
      vinculo: 'se-distingue-de',
      explicacion:
        'El percentil 95 es una medida concreta, con un 95 % de las demás por debajo. El 95 % del intervalo cuenta cuántas veces acierta, y no habla de las medidas.',
    },
  ],
  citas: [{ recurso: 'georges-2007-statistical-eval', lugar: '§3.2, pp. 6 y 7' }],
});
