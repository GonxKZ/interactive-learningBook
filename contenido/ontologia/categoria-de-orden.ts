import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'categoria-de-orden',
  nombre: 'categoría de orden',
  ingles: 'comparison category',
  variantes: [
    'categorías de orden',
    'categoría de comparación',
    'comparison category',
    'std::strong_ordering',
    'std::weak_ordering',
    'std::partial_ordering',
  ],
  necesidad:
    'Al comparar dos números hay tres respuestas, menor, igual o mayor. Con un NaN hay otra, que no se pueden ordenar. Quien ordena o busca necesita saber si eso puede pasar.',
  definicion:
    'El tipo de lo que devuelve `<=>`. `strong_ordering` si lo que sale igual es intercambiable, `weak_ordering` si puede haber cosas equivalentes que se distinguen, y `partial_ordering` si además puede haber parejas sin orden.',
  frontera:
    'No es un número. El único número con el que se compara es un 0 escrito tal cual, `(a <=> b) < 0`. También se puede preguntar por una respuesta concreta, `== std::partial_ordering::unordered`. La categoría la promete quien escribe el operador, y el compilador no puede comprobar que sea verdad.',
  falsosAmigos: [
    {
      palabra: 'strcmp',
      idioma: 'en',
      aclaracion:
        'Devuelve un entero negativo, cero o positivo. La idea es la misma, pero el tipo no dice nada de lo que se promete.',
    },
    {
      palabra: 'categoría de valor',
      idioma: 'es',
      aclaracion: 'Es otra cosa. Dice si una expresión es un objeto con sitio propio o un resultado de paso.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Las funciones de comparar devuelven un `int` y se ponen de acuerdo por escrito.' },
    cpp: { como: 'Tres clases de `<compare>`.', codigo: 'std::strong_ordering orden = a <=> b;' },
    java: { noExiste: '`compareTo` devuelve un `int`, y lo que promete se cuenta en su documentación.' },
    python: { noExiste: 'Cada comparación es un método aparte que devuelve `True` o `False`.' },
    rust: {
      como: '`Ord` devuelve un `Ordering`, y `PartialOrd`, un `Option<Ordering>`, que es `None` si no hay orden.',
    },
    cuda: { como: 'Como en C++20.' },
  },
  vecinos: [
    {
      termino: 'nan',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el valor que obliga a que `double` tenga orden parcial.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§17.11.2' },
    { recurso: '07-book-2026-brokken-cpp-annotations', lugar: '§11.7.2' },
  ],
});
