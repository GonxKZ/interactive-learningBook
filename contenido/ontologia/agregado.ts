import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'agregado',
  nombre: 'agregado',
  ingles: 'aggregate',
  variantes: ['agregados', 'tipo agregado', 'inicialización de agregados'],
  necesidad:
    'Hay clases que solo juntan unos cuantos datos. Obligar a escribirles un constructor que copie cada argumento en su miembro sería trabajo para nada.',
  definicion:
    'Un array, o una clase sin constructores ni miembros privados, a la que se le pueden dar los valores de sus miembros en orden y entre llaves.',
  frontera:
    'Deja de serlo en cuanto se le declara un constructor, aunque sea `= default`. Las condiciones han cambiado en C++14, en C++17 y en C++20.',
  falsosAmigos: [
    {
      palabra: 'agregar',
      idioma: 'es',
      aclaracion: 'Es añadir algo a lo que ya hay. Un agregado es un conjunto de cosas puestas juntas.',
    },
  ],
  lenguajes: {
    c: { como: 'Son los arrays y las `struct`. Las uniones, no.', codigo: 'struct Punto { int x, y; };' },
    cpp: {
      como: 'Admite nombres desde C++20, en el orden en que están los miembros.',
      codigo: 'Punto p{.x = 3, .y = 4};',
    },
    java: {
      como: 'Lo más cercano es un `record`, que trae su constructor hecho.',
      codigo: 'record Punto(int x, int y) {}',
    },
    python: { como: 'Lo más cercano es una clase con `@dataclass`.' },
    rust: {
      como: 'Cualquier `struct` cuyos campos se vean se construye así, con los nombres y en el orden que se quiera.',
      codigo: 'Punto { x: 3, y: 4 }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'constructor', vinculo: 'se-distingue-de', explicacion: 'Es justo lo que no puede tener.' },
    {
      termino: 'inicializacion-de-lista',
      vinculo: 'presupone',
      explicacion: 'Con llaves es como se le dan los valores.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.2, párrs. 1 a 5' }],
});
