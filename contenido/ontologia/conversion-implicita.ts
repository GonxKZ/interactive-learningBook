import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conversion-implicita',
  nombre: 'conversión implícita',
  ingles: 'implicit conversion',
  variantes: ['conversiones implícitas', 'conversión automática'],
  necesidad:
    'En `double saldo = 7;` hay un entero a la derecha y un `double` a la izquierda. Nadie ha escrito que haya que cambiar nada, y el programa compila.',
  definicion:
    'La que pone el compilador sin que nadie la escriba, para que una expresión de un tipo valga donde se pide otro.',
  frontera:
    'Puede perder información y no avisar. La que está escrita en el programa, aunque haga lo mismo, es una [[conversion-explicita|explícita]].',
  falsosAmigos: [
    {
      palabra: 'implícito',
      idioma: 'es',
      aclaracion: 'No quiere decir que sea gratis ni que no pase nada. Hay instrucciones que la hacen.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Las de los números, como en C++. Además, un `void *` pasa solo a cualquier otro puntero a objeto.',
      codigo: 'double saldo = 7;',
    },
    cpp: {
      como: 'Las de la norma y las que definan las clases del programa.',
      codigo: 'std::string s = "hola";',
    },
    java: {
      como: 'Solo hacia un tipo más ancho. De `int` a `float` también, aunque pierda cifras. Las demás hay que escribirlas.',
      codigo: 'double saldo = 7;',
    },
    python: {
      como: 'Al operar un entero con un decimal, el entero pasa a decimal. Al llamar a una función no se convierte nada.',
    },
    rust: {
      como: 'Entre números no hay ninguna. Las que hay son de referencias, como pasar un `&String` donde se pide un `&str`.',
    },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    {
      termino: 'conversion-explicita',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa la escribe quien programa.',
    },
    {
      termino: 'expresion',
      vinculo: 'presupone',
      explicacion: 'Lo que se convierte es el resultado de una.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.3.1, párrs. 2 y 3' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.1' },
  ],
});
