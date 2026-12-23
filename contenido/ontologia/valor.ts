import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'valor',
  nombre: 'valor',
  ingles: 'value',
  variantes: ['value'],
  necesidad:
    'Un programa compara 0 y −0, los da por iguales, y sus bytes son distintos. Otro lee los mismos cuatro bytes como un entero y como un texto. Hace falta una palabra para lo que significa un contenido, separada de los bytes con los que se guarda.',
  definicion:
    'Lo que hay guardado en un [[objeto|objeto]], entendido según su [[tipo|tipo]]. Con los mismos bytes y otro tipo, el valor es otro. También es un valor lo que da una expresión, como el resultado de `x + 1`, aunque no llegue a guardarse en ningún objeto.',
  frontera:
    'Que dos valores se comparen iguales con `==` no basta para decir que son el mismo. El 0 y el −0 de un `double` se comparan iguales, y `printf` los escribe distintos. Y un NaN no se compara igual ni a sí mismo.',
  falsosAmigos: [
    {
      palabra: 'value type',
      idioma: 'en',
      aclaracion:
        'En C# y en Swift es un tipo cuyas variables guardan los datos y no una referencia a ellos. La palabra habla ahí de qué guarda la variable.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El significado preciso del contenido de un objeto cuando se interpreta con un tipo determinado. Un contenido puede no representar ningún valor de ese tipo.',
      codigo: 'double a = 0.0, b = -0.0;   /* a == b da 1, y sus bytes son distintos */',
    },
    cpp: {
      como: 'Para los tipos que se pueden copiar byte a byte, es un elemento de un conjunto que fija la implementación, y lo determinan algunos de los bits del objeto. En las clases con sus propias operaciones, qué cuenta como valor lo decide quien escribe la clase.',
    },
    java: {
      como: 'Hay dos clases de valores, los primitivos (un `int`, un `double`) y las referencias. Lo que se guarda en una variable, se pasa y se devuelve es siempre uno de los dos.',
    },
    python: {
      como: 'Una de las tres cosas que tiene todo objeto, junto con su identidad y su tipo. El de una lista puede cambiar y el de un número, no.',
    },
    rust: {
      como: 'Las expresiones se dividen en las que representan un lugar de memoria y las que representan un valor. Usar un lugar donde se pide un valor da el valor que hay guardado en él, copiado o movido según su tipo.',
    },
    cuda: { como: 'El de C++.' },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'El objeto es el sitio con lo que tiene dentro, y el valor, lo que eso significa. Dos objetos pueden tener el mismo valor, y un objeto cambia de valor sin dejar de ser el mismo.',
    },
    {
      termino: 'representacion-de-objeto',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los bytes guardan el valor. Hay valores que se pueden guardar de varias maneras, y bytes que no representan ningún valor.',
    },
    {
      termino: 'tipo',
      vinculo: 'presupone',
      explicacion: 'Sin decir con qué tipo se lee, unos bytes no tienen un valor.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.22' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.8.1, párr. 4' },
    { recurso: '09-2026-jls27', lugar: '§4.1' },
    { recurso: '08-guide-2026-python-datamodel', lugar: '§3.1' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Place expressions and value expressions»' },
  ],
});
