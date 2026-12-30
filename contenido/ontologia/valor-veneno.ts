import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'valor-veneno',
  nombre: 'valor envenenado',
  ingles: 'poison value',
  variantes: ['poison', 'poison value', 'valor veneno', 'valores envenenados'],
  necesidad:
    'Si una suma que no cabe fuera un error en el acto, no se podría sacar de un bucle que quizá no dé ninguna vuelta. Hace falta que se pueda calcular sin consecuencias mientras nadie use lo que sale.',
  definicion:
    'En LLVM, el resultado de una operación que se ha saltado su promesa, como una suma `nsw` que no cabe. Casi todo lo que se calcula con él sale envenenado, y el programa solo pasa a ser indefinido si decide un salto con él, lo usa de dirección o divide entre él.',
  frontera:
    'Existe en la representación intermedia. En el procesador hay un número cualquiera, y no queda ninguna marca.',
  falsosAmigos: [
    {
      palabra: 'undef',
      idioma: 'en',
      aclaracion:
        'Es otro valor de LLVM, que puede ser un número distinto cada vez que se mira. Uno envenenado da más permiso, porque ni siquiera hace como que es un número.',
    },
    {
      palabra: 'NaN',
      idioma: 'en',
      aclaracion:
        'También se contagia, y es un valor de verdad, con sus bits, que se puede preguntar si está.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'comportamiento-indefinido',
      vinculo: 'se-distingue-de',
      explicacion: 'Con un valor envenenado el error queda aplazado hasta que alguien lo usa.',
    },
    {
      termino: 'representacion-intermedia',
      vinculo: 'parte-de',
      explicacion: 'Solo lo hay en la de LLVM y en las que se le parecen.',
    },
  ],
  citas: [
    { recurso: '06-2026-llvm-language-reference-manual', lugar: '«Poison Values»' },
    { recurso: '06-2017-lee-regehr-lopes-taming-ub-in-llvm', lugar: '§2.4, págs. 3 y 4' },
  ],
});
