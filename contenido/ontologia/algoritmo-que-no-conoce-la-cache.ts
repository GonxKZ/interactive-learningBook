import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-que-no-conoce-la-cache',
  nombre: 'algoritmo que no conoce la caché',
  ingles: 'cache-oblivious algorithm',
  variantes: [
    'algoritmos que no conocen la caché',
    'no conoce la caché',
    'no conocen la caché',
    'cache-oblivious',
  ],
  necesidad:
    'Un ordenador tiene varias cachés, dos TLB y a veces un disco, cada uno con su tamaño. Un programa ajustado a uno de ellos no lo está a los demás, ni al ordenador de al lado.',
  definicion:
    'Algoritmo que mueve pocos bloques entre una memoria pequeña y otra grande sin usar en ningún sitio el tamaño de la pequeña ni el del bloque. Como no los usa, la cuenta vale para todos los niveles a la vez.',
  frontera:
    'No quiere decir que la caché dé igual, ni que sea el más rápido. Está hecho para ella, y lo que promete es quedarse a un factor fijo del mejor. Quien lo analiza sí usa los dos tamaños, y a veces necesita que la caché sea alta.',
  falsosAmigos: [
    {
      palabra: 'oblivious',
      idioma: 'en',
      aclaracion:
        'Es que no está enterado de algo. No tiene que ver con olvidar, aunque a veces se traduzca así.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modelo-de-cache-ideal',
      vinculo: 'presupone',
      explicacion: 'Es donde se cuentan los bloques que mueve.',
    },
    {
      termino: 'teselado',
      vinculo: 'se-distingue-de',
      explicacion: 'La tesela lleva un lado que hay que elegir para cada caché.',
    },
  ],
  citas: [
    { recurso: 'demaine-2002-cache-oblivious', lugar: 'p. 1' },
    { recurso: 'bender-demaine-2005-cobtree', lugar: 'p. 1' },
  ],
});
