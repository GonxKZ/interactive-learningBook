import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'localidad',
  nombre: 'localidad',
  ingles: 'locality',
  variantes: ['localidad temporal', 'localidad espacial', 'locality of reference', 'localidad de referencia'],
  necesidad:
    'Una memoria pequeña delante de una grande solo sirve si se puede adivinar qué va a pedir el programa. Hay que nombrar la costumbre que lo hace posible.',
  definicion:
    'Tendencia de los programas a usar en cada momento una parte pequeña de sus datos. Es temporal cuando vuelven a lo que acaban de usar y espacial cuando van a lo que está al lado.',
  frontera:
    'Describe lo que suelen hacer los programas y no obliga a ninguno. Recorrer una lista desordenada o buscar en una tabla enorme casi no tiene localidad. Tampoco es una propiedad solo del algoritmo, porque los mismos pasos con los datos guardados de otra manera pueden tenerla o no.',
  falsosAmigos: [
    {
      palabra: 'local',
      idioma: 'es',
      aclaracion:
        'Una variable local lo es por el trozo de programa en el que se puede usar su nombre. Suele tener buena localidad, pero son dos ideas distintas.',
    },
    {
      palabra: 'data locality',
      idioma: 'en',
      aclaracion:
        'En sistemas distribuidos se llama así a llevar el cálculo a la máquina que tiene los datos. Es la misma preocupación a otra escala, con una red en lugar de un chip.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'La localidad es una costumbre del programa. La caché es el circuito que saca partido de ella.',
    },
    {
      termino: 'linea-de-cache',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las líneas aprovechan la localidad espacial, porque traen los vecinos de lo que se ha pedido.',
    },
  ],
  citas: [
    {
      recurso: 'cmu-15213-2015-11-memory-hierarchy',
      lugar: 'p. 44',
    },
    {
      recurso: 'mutlu-eth-2022-lec23-caches',
      lugar: 'pp. 42 y 43',
    },
  ],
});
