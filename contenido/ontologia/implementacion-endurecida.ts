import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'implementacion-endurecida',
  nombre: 'implementación endurecida',
  ingles: 'hardened implementation',
  variantes: [
    'hardened implementation',
    'biblioteca endurecida',
    'hardened precondition',
    'precondición endurecida',
  ],
  necesidad:
    '`v[3]` con un vector de tres enteros lee fuera, y la biblioteca sabía cuánto medía el vector. Cada biblioteca tenía ya su opción para comprobarlo, con un nombre distinto y sin que la norma dijera qué se miraba.',
  definicion:
    'La de una biblioteca estándar que comprueba al ejecutar unas condiciones que la norma señala una por una, como que el índice de un vector sea menor que su tamaño. Si alguna falla se incumple un contrato, y el programa no pasa de ahí.',
  frontera:
    'Comprueba lo que la biblioteca puede saber sin apuntar nada nuevo, que son tamaños y si hay algo dentro. No sabe si una referencia sigue viva, y un array corriente no pasa por ella.',
  falsosAmigos: [
    {
      palabra: 'hardening',
      idioma: 'en',
      aclaracion:
        'Se dice de cualquier defensa que se activa al compilar, como las del montón o la pila. Esta es solo la de la biblioteca, y tiene su lista en la norma.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La biblioteca de C no tiene nada equivalente en la norma. `_FORTIFY_SOURCE` es de glibc y de los compiladores.',
    },
    cpp: {
      como: 'Desde C++26, y cada biblioteca decide cómo se pide. En libstdc++ 15 ya hace casi lo mismo `_GLIBCXX_ASSERTIONS`.',
      codigo: 'g++ -D_GLIBCXX_ASSERTIONS',
    },
    java: { como: 'Los índices se miran siempre, y fallar lanza una excepción.' },
    python: { como: 'Los índices se miran siempre, y fallar lanza `IndexError`.' },
    rust: {
      como: '`v[3]` se mira siempre. Para no mirar hay que llamar a `get_unchecked` dentro de `unsafe`.',
      codigo: 'v[3]',
    },
    cuda: {
      como: 'Nada de esto llega a los contenedores que se escriban para la tarjeta. Depende de cada biblioteca.',
    },
  },
  vecinos: [
    {
      termino: 'contrato',
      vinculo: 'presupone',
      explicacion:
        'La norma dice lo que pasa al fallar con palabras de los contratos. Se incumple uno, con una semántica que no deja seguir.',
    },
    {
      termino: 'semantica-de-evaluacion',
      vinculo: 'presupone',
      explicacion: 'Tiene que ser una de las que terminan el programa.',
    },
  ],
  citas: [{ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§4.1.1, párr. 8, y §16.3.2.4, párr. 3.5' }],
});
