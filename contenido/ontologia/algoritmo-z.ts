import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-z',
  nombre: 'algoritmo Z',
  ingles: 'Z-algorithm',
  variantes: ['array Z', 'Z-array'],
  necesidad:
    'Muchas preguntas sobre una cadena se reducen a saber cuánto se parece cada uno de sus finales al principio, y mirarlo sitio por sitio es cuadrático.',
  definicion:
    'Calcula en un tiempo lineal, para cada posición de una cadena, cuántas letras seguidas a partir de ella coinciden con las del principio.',
  frontera:
    'Para buscar un patrón hay que ponerlo delante del texto con un separador que no salga en ninguno, así que pide memoria para los dos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-de-fallo',
      vinculo: 'alternativa-a',
      explicacion: 'Las dos sirven para buscar y se puede pasar de una a otra.',
    },
  ],
  citas: [{ recurso: 'laaksonen-2018-cph', lugar: 'pp. 257-259' }],
});
