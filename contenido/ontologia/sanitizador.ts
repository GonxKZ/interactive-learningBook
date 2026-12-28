import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sanitizador',
  nombre: 'sanitizador',
  ingles: 'sanitizer',
  variantes: ['sanitizadores', 'sanitizer', 'sanitizers', 'ASan', 'MSan', 'TSan', 'UBSan'],
  necesidad:
    'Muchos errores no se notan donde se cometen, y buscarlos leyendo el código lleva días. Hace falta que el programa se vigile a sí mismo mientras corre y se pare en la instrucción que está mal.',
  definicion:
    'Comprobaciones que el compilador añade a un programa, junto con una biblioteca que las acompaña, para que avise en el momento en que comete un error de cierta clase.',
  frontera:
    'Solo ve lo que se ejecuta y solo la clase de error para la que está hecho. Tampoco arregla nada. Un analizador como `gcc -fanalyzer` trabaja sin ejecutar el programa, y Valgrind lo vigila sin recompilarlo, así que ninguno de los dos es un sanitizador.',
  falsosAmigos: [
    {
      palabra: 'sanitize',
      idioma: 'en',
      aclaracion:
        '«Sanear una entrada» es quitarle a un texto lo que podría hacer daño, algo que hace el propio programa con sus datos. Un sanitizador no limpia nada, solo avisa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se pide al compilar con `-fsanitize=`. GCC tiene `address`, `undefined`, `thread` y `leak`, entre otros, y Clang añade `memory` y `type`.',
      codigo: 'gcc -g -fsanitize=address,undefined juego.c -o juego',
    },
    cpp: {
      como: 'Los mismos que en C. UBSan añade comprobaciones de C++, como llamar a un método de un objeto que es de otra clase.',
    },
    java: {
      noExiste:
        'La máquina virtual ya comprueba cada índice y cada conversión, siempre y en todos los programas. En el código nativo al que se llama desde Java sí se pueden usar.',
    },
    python: {
      noExiste:
        'El intérprete comprueba los índices y los tipos en cada operación. Se usan para probar el propio intérprete y las extensiones escritas en C.',
    },
    rust: {
      como: 'El compilador nocturno los admite con `-Zsanitizer=address`. Interesan en el código `unsafe`, para el que además existe Miri, que interpreta el programa y conoce más reglas.',
    },
    cuda: {
      como: '`compute-sanitizer` hace ese papel en la tarjeta. No recompila el programa, así que se parece más a Valgrind.',
    },
  },
  vecinos: [
    {
      termino: 'memoria-sombra',
      vinculo: 'se-distingue-de',
      explicacion:
        'La memoria sombra es el truco con el que varios sanitizadores guardan sus notas. UBSan no la necesita.',
    },
    {
      termino: 'comportamiento-indefinido',
      vinculo: 'presupone',
      explicacion: 'Casi todo lo que buscan es comportamiento indefinido, que por eso no avisa solo.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2025-clang-asan', lugar: '«Introduction»' },
    { recurso: '04-especificacion-2025-clang-ubsan', lugar: '«Introduction»' },
    { recurso: '06-2026-clang-thread-sanitizer', lugar: '«Introduction»' },
  ],
});
