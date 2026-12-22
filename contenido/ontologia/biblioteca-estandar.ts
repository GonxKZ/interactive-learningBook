import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'biblioteca-estandar',
  nombre: 'biblioteca estándar',
  ingles: 'standard library',
  variantes: ['biblioteca estándar', 'standard library'],
  necesidad:
    'Escribir un texto en la pantalla o medir su longitud hace falta en casi cualquier programa. Si cada cual lo hiciera a su manera, ningún programa se podría llevar a otra máquina sin rehacer esa parte.',
  definicion:
    'Colección de funciones, tipos y nombres que la norma de un lenguaje describe y que quien lo usa puede dar por hecha, esté en la máquina que esté.',
  frontera:
    'La norma dice qué tiene que hacer cada función, y no cómo. Hay varias bibliotecas estándar de C distintas, y se nota en lo que la norma deja abierto, como los mensajes de error o la velocidad.',
  falsosAmigos: [
    {
      palabra: 'librería',
      idioma: 'es',
      aclaracion: 'Es la traducción equivocada de *library*. Una librería es donde se compran libros.',
    },
    {
      palabra: 'sistema operativo',
      idioma: 'es',
      aclaracion:
        'La biblioteca corre dentro del programa. Cuando le hace falta algo del sistema, como escribir en la pantalla, se lo pide.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Ocupa el apartado 7 de la norma. En Linux suele ponerla glibc, y sus declaraciones llegan con cabeceras como `<stdio.h>` y `<string.h>`.',
    },
    cpp: {
      como: 'Incluye la de C y añade contenedores, algoritmos, textos y punteros que liberan solos, casi todo dentro de `std`.',
    },
    java: {
      como: 'Es enorme y viene con la plataforma, desde `java.lang` hasta la red y la criptografía.',
    },
    python: {
      como: 'Viene con el intérprete y se trae con `import`. Mucha gente la usa sin saber que parte de ella está escrita en C.',
    },
    rust: {
      como: 'Se llama `std`. Debajo está `core`, que funciona sin sistema operativo.',
    },
    cuda: {
      como: 'La parte de CPU tiene la de C++ entera. En la GPU solo funciona lo que está preparado para ella, como `printf`, las funciones matemáticas y las de `cuda::std`.',
    },
  },
  vecinos: [
    {
      termino: 'funcion',
      vinculo: 'presupone',
      explicacion: 'Casi todo lo que hay en ella son funciones ya escritas.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§7',
    },
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '§16',
    },
  ],
});
