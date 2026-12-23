import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'noexcept-condicional',
  nombre: 'noexcept condicional',
  ingles: 'conditional noexcept',
  variantes: ['noexcept condicionales'],
  necesidad:
    'Un envoltorio no sabe si lo que va a llamar puede lanzar una excepción. Si promete que no, miente a veces, y si no promete nada se pierde la promesa de los que sí la hacían.',
  definicion:
    'Una [[especificacion-noexcept|especificación noexcept]] con una condición entre paréntesis. La función promete no lanzar si la condición, que se calcula al compilar, es verdadera.',
  frontera:
    'En `noexcept(noexcept(f()))` la palabra aparece con sus dos oficios. La de dentro pregunta y la de fuera promete.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'No hay excepciones.' },
    cpp: {
      como: 'La condición va entre los paréntesis.',
      codigo: 'void f(T x) noexcept(std::is_nothrow_move_constructible_v<T>);',
    },
    java: { noExiste: 'Un parámetro de tipo en `throws` se le parece, y dice qué excepción sale.' },
    python: { noExiste: 'No se puede prometer que no se lanza.' },
    rust: { noExiste: 'No hay manera de prometer que no habrá `panic!`.' },
    cuda: { como: 'Como en C++. En la tarjeta gráfica no se pueden lanzar excepciones.' },
  },
  vecinos: [
    { termino: 'especificacion-noexcept', vinculo: 'es-un', explicacion: 'Una que depende de los tipos.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.5, párr. 2' }],
});
