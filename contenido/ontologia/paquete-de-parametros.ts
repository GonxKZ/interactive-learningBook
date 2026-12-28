import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'paquete-de-parametros',
  nombre: 'paquete de parámetros',
  ingles: 'parameter pack',
  variantes: ['paquetes de parámetros', 'paquete', 'paquetes'],
  necesidad:
    'Si una función recibe un `int`, un `double` y un texto sin que se sepa de antemano, hace falta un nombre que valga por los tres a la vez.',
  definicion:
    'Un parámetro que admite cero o más argumentos. Puede ser de plantilla, y entonces es una lista de tipos o de valores, o de función, y entonces es una lista de variables.',
  frontera:
    'No es un array ni una tupla. No tiene dirección ni tamaño en memoria, y no se puede guardar ni recorrer con un `for`. Solo se puede contar, expandir, plegar o, desde C++26, indexar.',
  falsosAmigos: [
    {
      palabra: 'paquete',
      idioma: 'es',
      aclaracion: 'En este libro también es lo que viaja por una red. No tienen nada que ver.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Lo más parecido es `__VA_ARGS__`, el texto de los argumentos de una macro.' },
    cpp: {
      como: 'Con `...` delante del nombre.',
      codigo: 'template <typename... Ts>\nvoid f(Ts... valores);',
    },
    java: { noExiste: '`T... args` es un array.' },
    python: {
      como: '`*args` es una tupla de verdad. En las anotaciones hay algo más cercano, `TypeVarTuple`.',
    },
    rust: { noExiste: 'En una macro, `$($x:expr),*` recoge una lista de expresiones.' },
    cuda: { como: 'Como en C++, también dentro de un kernel.' },
  },
  vecinos: [
    { termino: 'plantilla-variadica', vinculo: 'parte-de', explicacion: 'Es lo que la hace variádica.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.7.4, párrs. 1, 2 y 4' }],
});
