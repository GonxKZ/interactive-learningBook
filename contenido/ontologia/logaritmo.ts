import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'logaritmo',
  nombre: 'logaritmo',
  ingles: 'logarithm',
  variantes: ['logaritmos', 'logarithm'],
  necesidad:
    'Hay cuentas que avanzan quitando de en medio la mitad de lo que queda. Para decir cuántas veces se puede hacer eso con un millón de cosas hace falta la pregunta contraria a la de las potencias.',
  definicion:
    'El logaritmo en base 2 de `n`, `log₂ n`, es el número al que hay que elevar 2 para que salga `n`. Cuando `n` es una [[potencia-de-dos]], coincide con las veces que se puede partir por la mitad hasta llegar a 1.',
  frontera:
    'Si `n` no es una potencia de dos, el resultado tiene decimales, y el número de mitades hay que redondearlo. No hay logaritmo de 0 ni, con los números de siempre, de los negativos.',
  falsosAmigos: [
    {
      palabra: 'log',
      idioma: 'en',
      aclaracion:
        'En muchos programas `log(x)` es el logaritmo en base *e*, que es 2,718… En C, el de base 2 se llama `log2`.',
    },
    {
      palabra: 'log',
      idioma: 'en',
      aclaracion:
        'También se llama *log* a un registro de lo que va haciendo un programa. No tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'potencia-de-dos',
      vinculo: 'presupone',
      explicacion: 'Sin doblar no hay de dónde contar las mitades.',
    },
    {
      termino: 'orden-de-crecimiento',
      vinculo: 'se-distingue-de',
      explicacion:
        '`log n` es uno de los órdenes de crecimiento, el que apenas se entera de que `n` se dobla.',
    },
  ],
  citas: [
    {
      recurso: 'dpv-2006-ch02',
      lugar: 'p. 60',
    },
  ],
});
