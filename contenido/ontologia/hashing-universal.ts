import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hashing-universal',
  nombre: 'hashing universal',
  ingles: 'universal hashing',
  variantes: ['familia universal', 'familias universales', 'universal hashing'],
  necesidad:
    'Para cada función hash hay claves que caen todas en la misma casilla, y quien usa la tabla puede traer justo esas.',
  definicion:
    'Sacar la [[funcion-hash|función hash]] al azar, al crear la tabla, de una familia en la que dos claves distintas cualesquiera chocan como mucho en una de cada `m` funciones, siendo `m` el número de casillas.',
  frontera:
    'El azar está en la función y no en las claves, así que lo que promete vale para cualquier conjunto de claves elegido sin conocer la función. No dice nada de una función concreta, que puede salir mala.',
  falsosAmigos: [
    {
      palabra: 'hash universal',
      idioma: 'es',
      aclaracion:
        'No es una función que valga para todo. La universal es la familia, y una función suelta no lo es ni deja de serlo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funcion-hash',
      vinculo: 'presupone',
      explicacion: 'Es una manera de elegirla.',
    },
    {
      termino: 'caso-medio',
      vinculo: 'se-distingue-de',
      explicacion:
        'El caso medio promedia entre entradas y hay que saber cómo se reparten. Aquí se promedia entre funciones, y el reparto lo pone el programa.',
    },
  ],
  citas: [
    { recurso: 'mit-6046j-2015-lec08', lugar: 'pp. 2 a 5' },
    { recurso: 'mit-6006-2020-lec04', lugar: 'p. 4' },
  ],
});
