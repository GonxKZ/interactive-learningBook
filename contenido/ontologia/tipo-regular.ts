import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-regular',
  nombre: 'tipo regular',
  ingles: 'regular type',
  variantes: ['tipos regulares', 'regular type', 'regular types'],
  necesidad:
    'Un algoritmo que copia elementos sin saber qué son da por hecho que la copia vale lo mismo que el original y que no lo toca. Hace falta un nombre para los tipos que lo cumplen.',
  definicion:
    '[[tipo|Tipo]] que se copia, se asigna, se compara y se destruye como un `int`. Después de `b = a`, `b == a` es cierto, y cambiar `b` no cambia `a`.',
  frontera:
    'Es una promesa sobre lo que hacen las operaciones, y no solo sobre cuáles hay. El compilador puede comprobar que existe `==`. Que diga la verdad queda en manos de quien escribe la clase.',
  falsosAmigos: [
    {
      palabra: 'expresión regular',
      idioma: 'es',
      aclaracion: 'Es un patrón para buscar texto. Se llama igual y no tiene nada que ver.',
    },
  ],
  lenguajes: {
    c: { como: 'Los números y los punteros lo son. A una `struct` le falta `==`.' },
    cpp: {
      como: '`std::regular<T>` comprueba, desde C++20, que `T` tiene las operaciones: nacer sin argumentos, copiarse, moverse y compararse con `==`.',
    },
    java: {
      noExiste:
        'Con objetos, `=` da otro nombre al mismo. `equals` y `hashCode` son la parte de la promesa que sí se pide.',
    },
    python: {
      noExiste: 'Asignar no copia. Lo que más se le parece son los objetos que no se pueden cambiar.',
    },
    rust: { como: 'Un tipo que sea `Clone`, `Default` y `Eq` promete algo muy parecido.' },
    cuda: { como: 'El de C++.' },
  },
  vecinos: [
    {
      termino: 'semantica-de-valor',
      vinculo: 'presupone',
      explicacion: 'Sin copias independientes no hay tipo regular.',
    },
  ],
  citas: [
    { recurso: '08-book-2009-stepanov-elements-of-programming', lugar: '§1.5, pp. 7 y 8' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'C.11' },
  ],
});
