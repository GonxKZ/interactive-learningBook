import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion-s',
  nombre: 'expresión S',
  ingles: 'S-expression',
  variantes: ['expresiones S', 'S-expression', 'S-expressions', 'sexp', 'expresión simbólica'],
  necesidad:
    'Un programa que maneja frases o fórmulas tiene que guardar datos que llevan otros dentro, sin saber de antemano cuántos. También tiene que poder escribirlos y volver a leerlos.',
  definicion:
    'Un átomo, que es una palabra sin partes, o una pareja de dos expresiones S. La pareja se escribe entre paréntesis y con un punto en medio, y una fila de parejas acabada en `NIL` se abrevia como lista: `(A B)` es `(A . (B . NIL))`.',
  frontera:
    'Es una manera de escribir datos, y no dice nada de lo que valen. `(CAR X)` es una lista de dos átomos. Que además sea una llamada a una función lo decide quien la evalúe.',
  falsosAmigos: [
    {
      palabra: 'expresión',
      idioma: 'es',
      aclaracion:
        'En casi todos los lenguajes, una expresión es un trozo de programa que da un valor. Una expresión S puede ser un programa, pero también la dirección de una persona.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puntero',
      vinculo: 'se-implementa-con',
      explicacion: 'En la IBM 704, cada pareja era una palabra de la memoria con dos direcciones dentro.',
    },
  ],
  citas: [
    { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§3.a, pp. 8 a 10' },
  ],
});
