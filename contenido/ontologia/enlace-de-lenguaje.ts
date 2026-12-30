import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enlace-de-lenguaje',
  nombre: 'enlace de lenguaje',
  ingles: 'language linkage',
  variantes: ['language linkage', 'extern "C"'],
  necesidad:
    'Un programa de C++ llama a una función escrita en C. El enlazador la busca con el nombre que le pone un compilador de C++ y en el archivo de C está con otro.',
  definicion:
    'Lo que dice con qué reglas de nombre y de llamada se une una función o una variable con lo escrito en otro lenguaje. En C++ se elige con `extern "C"` y, si no se dice nada, es el de C++.',
  frontera:
    'No cambia el lenguaje de lo que hay dentro. Una función con `extern "C"` puede usar clases y plantillas en su cuerpo. Lo que cambia es cómo se la encuentra y se la llama desde fuera.',
  falsosAmigos: [
    {
      palabra: 'linkage',
      idioma: 'en',
      aclaracion:
        'Sin más apellidos, es el enlace, que dice desde qué partes del programa se ve un nombre. `language linkage` habla de con qué lenguaje se entiende.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Solo hay uno, el suyo. Un compilador de C no entiende `extern "C"`, y por eso se esconde con `#ifdef __cplusplus`.',
    },
    cpp: {
      como: 'Con `extern "C"` delante de una declaración o de un bloque entre llaves.',
      codigo: 'extern "C" int sumar_puntos(int puntos);',
    },
    java: {
      como: 'Los métodos `native` buscan en la biblioteca una función con un nombre fijado, que empieza por `Java_`. Si está escrita en C++, lleva `extern "C"`.',
    },
    python: {
      como: 'El módulo `ctypes` busca las funciones por su nombre de C. Una de C++ sin `extern "C"` hay que pedirla con el nombre adornado.',
    },
    rust: {
      como: 'Con `extern "C"` se elige cómo se la llama, y con `#[unsafe(no_mangle)]` que el nombre se quede como está. Son dos cosas separadas.',
      codigo: '#[unsafe(no_mangle)]\npub extern "C" fn sumar(a: i32, b: i32) -> i32 { a + b }',
    },
    cuda: {
      como: 'Como en C++. Un núcleo con `extern "C"` se puede buscar por su nombre desde el programa que lo carga.',
    },
  },
  vecinos: [
    {
      termino: 'enlace',
      vinculo: 'se-distingue-de',
      explicacion:
        'El enlace dice si un nombre se ve desde otros archivos. Este dice con qué lenguaje se entienden.',
    },
    {
      termino: 'decoracion-de-nombres',
      vinculo: 'presupone',
      explicacion:
        'Con el enlace de C++, el nombre lleva dentro los tipos de los parámetros. Con el de C, va tal cual.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.11, párrs. 1 a 3' }],
});
