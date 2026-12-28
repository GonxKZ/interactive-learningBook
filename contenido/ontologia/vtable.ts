import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vtable',
  nombre: 'vtable',
  ingles: 'virtual table',
  variantes: [
    'tabla virtual',
    'tabla de funciones virtuales',
    'tablas virtuales',
    'vtbl',
    'virtual table',
    'vtables',
  ],
  necesidad:
    'Todos los números usan la misma función `valor`. Guardar su dirección en cada uno sería repetirla un millón de veces.',
  definicion:
    'Tabla que el compilador escribe para cada clase con funciones virtuales. Guarda la dirección de la versión que le toca a esa clase de cada una de ellas, y alguna cosa más.',
  frontera:
    'No está en la norma de C++, que no dice cómo se hace. GCC y Clang siguen la ABI de Itanium, que fija qué hay en cada posición. Está en la memoria de solo lectura del programa, y hay una por clase y no una por objeto.',
  falsosAmigos: [
    {
      palabra: 'tabla de saltos',
      idioma: 'es',
      aclaracion: 'La que usa un `switch`, con una dirección por caso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'vptr',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el puntero que lleva cada objeto y que señala aquí.',
    },
    { termino: 'despacho-dinamico', vinculo: 'parte-de', explicacion: 'De ella sale la función.' },
    {
      termino: 'puntero-a-funcion',
      vinculo: 'presupone',
      explicacion: 'Es lo que hay en casi todas las posiciones.',
    },
  ],
  citas: [{ recurso: '06-2026-itanium-cxx-abi', lugar: '§2.5.1 y §2.5.2' }],
});
