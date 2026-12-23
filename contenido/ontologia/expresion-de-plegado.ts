import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion-de-plegado',
  nombre: 'expresión de plegado',
  ingles: 'fold expression',
  variantes: ['expresiones de plegado', 'plegado', 'plegados', 'fold'],
  necesidad:
    'Una expansión da una lista separada por comas. Para sumar los elementos hace falta una expresión con un `+` entre cada dos.',
  definicion:
    'Un paquete unido por un operador, `(... + n)`. El compilador pone el operador entre los elementos, empezando a juntar por la izquierda o por la derecha según dónde estén los puntos.',
  frontera:
    'Los paréntesis son obligatorios. Si el paquete está vacío, solo tiene valor con `&&`, con `||` y con la coma, o si se le da un valor inicial.',
  falsosAmigos: [
    {
      palabra: 'fold',
      idioma: 'en',
      aclaracion:
        'Es doblar o plegar, como un papel. En los lenguajes funcionales *fold* es una función que hace lo mismo con una lista, al ejecutar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay paquetes.' },
    cpp: { como: 'Desde C++17.', codigo: '(0 + ... + n)' },
    java: { como: 'Con una lista y al ejecutar, `lista.stream().reduce(0, Integer::sum)`.' },
    python: {
      como: 'Con una secuencia y al ejecutar, `functools.reduce`, o `sum`, `all` y `any` para los casos corrientes.',
    },
    rust: { como: 'Con un iterador, `iter.fold(0, |a, b| a + b)`.' },
    cuda: { como: 'Como en C++, también dentro de un kernel.' },
  },
  vecinos: [
    {
      termino: 'expansion-de-paquete',
      vinculo: 'es-un',
      explicacion: 'Es la que pone un operador en vez de comas.',
    },
  ],
  citas: [
    { recurso: '08-paper-2014-sutton-n4295-fold-expressions', lugar: '«Wording»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.5.6 y §13.7.4, párr. 10' },
  ],
});
