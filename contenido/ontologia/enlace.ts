import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enlace',
  nombre: 'enlace',
  ingles: 'linkage',
  variantes: ['linkage'],
  necesidad:
    '`banco.c` y `cajero.c` se compilan por separado y los dos dicen `saldo`. A veces tiene que ser la misma variable y a veces dos que se llaman igual por casualidad. Algo en la declaración tiene que decir cuál de las dos cosas se quiere.',
  definicion:
    'Propiedad de un [[nombre]] que decide si dos declaraciones suyas, escritas en lugares distintos, se refieren a lo mismo. Con enlace externo vale para todo el programa. Con enlace interno, para el archivo que se está compilando y lo que incluye. Sin enlace, cada declaración nombra algo nuevo.',
  frontera:
    'Es una idea de C y de C++, que compilan cada archivo sin ver los demás y los unen después. No dice cuánto dura lo nombrado ni en qué líneas se puede escribir el nombre. Tampoco protege nada, porque con un puntero se llega desde cualquier archivo a una variable de enlace interno.',
  falsosAmigos: [
    {
      palabra: 'linking',
      idioma: 'en',
      aclaracion:
        'Es enlazar, el trabajo del programa que une los archivos ya compilados. El enlace es una propiedad del nombre, y ese programa la usa para saber qué nombres puede emparejar.',
    },
    {
      palabra: 'extern "C"',
      idioma: 'en',
      aclaracion:
        'En C++ pide enlace *con el lenguaje C*, es decir, que la función se llame y se nombre como lo haría C. No es otra manera de escribir que el enlace es externo.',
    },
    {
      palabra: 'static',
      idioma: 'en',
      aclaracion:
        'Fuera de las funciones da enlace interno. Dentro de una, el nombre sigue sin tener enlace y lo que cambia es la [[duracion-de-almacenamiento|duración]].',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo declarado fuera de las funciones tiene enlace externo, salvo que lleve `static` o sea una variable `constexpr`. Las variables locales y los parámetros no tienen.',
      codigo:
        'int saldo;             /* externo */\nstatic int intentos;   /* interno */\nvoid f(void) {\n    int n;             /* sin enlace */\n}',
    },
    cpp: {
      como: 'Como en C, con tres diferencias. Una variable `const` de fuera de las funciones lo tiene interno, lo que va en un `namespace` sin nombre también, y hay enlace de módulo, que llega a los archivos de un mismo módulo.',
      codigo:
        'const int tope = 7;            // interno; en C sería externo\nnamespace { int intentos; }    // interno',
    },
    java: {
      noExiste:
        'En Java todo está dentro de alguna clase, y cada clase se busca por su nombre completo. Quién puede usar un nombre lo deciden `public`, `protected`, `private` y el paquete.',
    },
    python: {
      noExiste:
        'Cada archivo es un módulo con sus propios nombres, y otro archivo los alcanza con `import` mientras el programa corre.',
    },
    rust: {
      noExiste:
        'Qué partes del programa pueden usar un nombre lo decide `pub`, y lo comprueba el compilador. Lo más parecido es `#[unsafe(no_mangle)]`, que deja en el archivo compilado una función con su nombre tal cual para que la llame código de otro lenguaje.',
    },
    cuda: {
      como: 'Las funciones de la GPU lo tienen externo, como en C++. Desde CUDA 13, los kernels y las variables `__device__`, `__managed__` y `__constant__` lo tienen interno si no se dice otra cosa. Para compartir una entre archivos hay que declararla `extern` y compilar con `-rdc=true`.',
    },
  },
  vecinos: [
    {
      termino: 'nombre',
      vinculo: 'presupone',
      explicacion:
        'Lo que tiene o no tiene enlace es un nombre. Un objeto pedido con `malloc`, que no tiene nombre, tampoco tiene enlace.',
    },
    {
      termino: 'ambito',
      vinculo: 'se-distingue-de',
      explicacion:
        'El ámbito dice en qué líneas se puede escribir un nombre. El enlace, si al escribirlo en dos ámbitos distintos se habla de lo mismo.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una variable `static` de una función dura todo el programa y no tiene enlace. Otra de fuera, sin `static`, dura lo mismo y lo tiene externo.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.6 y §9.11' },
    {
      recurso: '10-2026-the-rust-reference-print',
      lugar: '«Visibility and privacy» y «The no_mangle attribute»',
    },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.7.3.3' },
  ],
});
