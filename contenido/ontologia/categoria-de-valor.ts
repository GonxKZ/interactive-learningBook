import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'categoria-de-valor',
  nombre: 'categoría de valor',
  ingles: 'value category',
  variantes: ['categorías de valor', 'categoría de una expresión', 'value category', 'value categories'],
  necesidad:
    'Una variable y un número recién calculado pueden ser los dos `int`. Con la primera hay que tener cuidado, porque alguien la va a volver a leer. Con el segundo se puede hacer lo que se quiera.',
  definicion:
    'Propiedad de una expresión, distinta de su tipo, que dice si designa un objeto con un sitio propio y si se puede aprovechar lo que tiene dentro. Es una de tres, [[lvalue]], [[xvalue]] o [[prvalue]].',
  frontera:
    'Es de las expresiones y no de las variables. Una misma variable `x` da un lvalue escrita sola y un xvalue en `std::move(x)`. Y no se guarda en ninguna parte. El compilador la usa para elegir y después desaparece.',
  falsosAmigos: [
    {
      palabra: 'tipo',
      idioma: 'es',
      aclaracion:
        'El tipo dice qué valores hay y qué se puede hacer con ellos. Dos expresiones del mismo tipo pueden tener distinta categoría.',
    },
  ],
  lenguajes: {
    c: { como: 'Con dos, el lvalue y todo lo demás, que en la norma es «el valor de una expresión».' },
    cpp: { como: 'Con tres, y dos nombres para juntarlas de dos en dos.', codigo: 'decltype((e))' },
    java: { noExiste: 'Solo hay variables y valores, y a la izquierda de `=` va una variable.' },
    python: { noExiste: 'La gramática dice a qué se le puede asignar, y no hay más.' },
    rust: { como: 'Con dos, *place* y *value*. Son el sitio y el valor.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'expresion',
      vinculo: 'parte-de',
      explicacion: 'Toda expresión tiene un tipo y una categoría.',
    },
    { termino: 'tipo', vinculo: 'se-distingue-de', explicacion: 'Se puede cambiar uno sin cambiar el otro.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 1 a 3' }],
});
