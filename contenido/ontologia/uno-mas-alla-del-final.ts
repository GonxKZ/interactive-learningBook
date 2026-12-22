import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'uno-mas-alla-del-final',
  nombre: 'uno más allá del final',
  ingles: 'one past the end',
  variantes: ['one past the last element', 'past-the-end'],
  necesidad:
    'Un puntero que recorre un array avanza después de visitar el último elemento, justo antes de que el bucle descubra que ha terminado. Si esa dirección no fuera legal, no lo sería casi ningún recorrido con punteros.',
  definicion:
    'Posición que sigue al último elemento de un array. Un puntero puede estar en ella, compararse con otros del mismo array, restarse y volver atrás, pero no se puede leer ni escribir a través de él.',
  frontera:
    'La regla vale para una sola posición y solo por detrás. No hay una posición equivalente antes del primer elemento. Si justo ahí empieza otro objeto, el puntero puede comparar igual que uno que apunte a ese objeto, y sigue sin servir para leerlo.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Es la dirección `a + n` de un array de `n` elementos. Sirve de tope, y así `fin - a` es el número de elementos.',
      codigo:
        'int a[5];\nint *fin = a + 5;                      /* se puede calcular */\nfor (int *p = a; p != fin; p++) { }    /* y comparar, no leer */',
    },
    cpp: {
      como: 'Lo mismo con punteros, y con iteradores en general. `end()` devuelve la posición que sigue al último elemento.',
    },
    java: {
      noExiste:
        'No hay punteros que dejar ahí. El índice `a.length` se puede calcular, porque es un entero, y usarlo lanza una excepción.',
    },
    python: {
      noExiste:
        'Tampoco hay punteros. La idea se conserva en los rangos, que excluyen el final, y por eso `range(5)` acaba en 4.',
    },
    rust: {
      como: 'Un puntero crudo puede quedarse ahí, igual que en C. En código seguro la idea aparece en los rangos `0..n`, que no incluyen `n`.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'aritmetica-de-punteros',
      vinculo: 'parte-de',
      explicacion: 'Es el límite que la norma pone a las sumas con punteros.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.7, párr. 9' },
    { recurso: '04-especificacion-2003-wg14-c99-rationale', lugar: '§6.5.6' },
  ],
});
