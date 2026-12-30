import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-intrinseca',
  nombre: 'función intrínseca',
  ingles: 'intrinsic function',
  variantes: ['funciones intrínsecas', 'intrínseca', 'intrínsecas', 'intrinsic function', 'intrinsic'],
  necesidad:
    'Un procesador sabe hacer cosas para las que el lenguaje no tiene ningún signo, como sumar y avisar si no ha cabido, o contar los unos de un número. Llamar a una función escrita en ensamblador costaría más que la propia instrucción.',
  definicion:
    'Una función que se llama como las demás y que el compilador conoce. En lugar de una llamada, escribe las instrucciones que hacen ese trabajo en el procesador para el que compila.',
  frontera:
    'Que se llame como una función no quiere decir que haya una función. No suele tener dirección ni estar en ninguna biblioteca. Tampoco es siempre una sola instrucción, y en algunos procesadores el compilador tiene que acabar llamando a una biblioteca suya.',
  falsosAmigos: [
    {
      palabra: 'inline',
      idioma: 'en',
      aclaracion:
        'Una función `inline` está escrita en el lenguaje, y el compilador puede copiar su cuerpo donde se la llama. El cuerpo de una intrínseca no está escrito en ningún sitio.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No están en la norma, y cada compilador tiene las suyas. Las de GCC y Clang empiezan por `__builtin_`, y las de las instrucciones vectoriales de x86 están en `immintrin.h`.',
      codigo: 'if (__builtin_add_overflow(a, b, &suma)) return -1;',
    },
    cpp: {
      como: 'Las mismas que en C. Algunas funciones de la biblioteca, como `std::popcount`, se apoyan en ellas.',
    },
    java: {
      como: 'La máquina virtual reconoce algunos métodos de la biblioteca, como `Math.addExact`, y los cambia por instrucciones. Quien programa no ve ninguna diferencia.',
    },
    python: {
      como: 'No tiene. Lo más parecido son las funciones escritas en C dentro del intérprete, como `int.bit_count`, y llamarlas cuesta como cualquier otra llamada.',
    },
    rust: {
      como: 'Están en `core::arch`, una por instrucción. Los métodos corrientes, como `checked_add`, usan por dentro las del compilador.',
    },
    cuda: { como: 'Muchas funciones de dispositivo lo son, por ejemplo `__popc` o `__fmaf_rn`.' },
  },
  vecinos: [
    {
      termino: 'desbordamiento-aritmetico',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que averiguan las de la familia `llvm.sadd.with.overflow`.',
    },
    {
      termino: 'convencion-de-llamada',
      vinculo: 'se-distingue-de',
      explicacion: 'Una intrínseca no tiene por qué seguirla, porque al final no hay llamada.',
    },
  ],
  citas: [
    { recurso: '06-2026-llvm-language-reference-manual', lugar: '«Intrinsic Functions»' },
    { recurso: '06-2026-llvm-language-reference-manual', lugar: '«‘llvm.sadd.with.overflow.*’ Intrinsics»' },
  ],
});
