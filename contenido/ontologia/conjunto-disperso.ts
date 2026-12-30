import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conjunto-disperso',
  nombre: 'conjunto disperso',
  ingles: 'sparse set',
  variantes: ['sparse set', 'conjunto disperso de Briggs y Torczon'],
  necesidad:
    'Se quiere un conjunto de números menores que un tope, que casi siempre tiene pocos dentro y se vacía a menudo. Un bit por número obliga a pasar por todos los posibles cada vez que se recorre o se vacía.',
  definicion:
    'Conjunto hecho con dos arrays y un contador. Uno guarda seguidos los números que hay dentro, y el otro dice, para cada número posible, en qué casilla del primero está. Está dentro si las dos casillas se señalan.',
  frontera:
    'Vaciarlo es poner el contador a cero, y recorrerlo cuesta lo que haya dentro. Ocupa ocho bytes por número posible con enteros de 32 bits, y al sacar uno cambia el orden de los demás.',
  falsosAmigos: [
    {
      palabra: 'matriz dispersa',
      idioma: 'es',
      aclaracion:
        'Es una matriz con casi todo ceros. Se guarda de otras maneras, y lo único que comparten es la palabra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'handle',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con generaciones en el segundo array se consigue un almacén en el que los handles viejos no valen.',
    },
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion: 'Recorrerlo es rápido porque los que están dentro van seguidos.',
    },
  ],
  citas: [{ recurso: 'cox-2008-sparse-sets', lugar: 'el artículo entero' }],
});
