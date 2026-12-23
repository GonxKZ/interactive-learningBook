import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-suma',
  nombre: 'tipo suma',
  ingles: 'sum type',
  variantes: ['tipos suma', 'unión etiquetada'],
  necesidad:
    'Una conexión está parada, o conectando, o ha fallado por algo. Nunca dos cosas a la vez, y solo en el último caso hay algo que contar.',
  definicion:
    'El tipo cuyos valores son uno solo de entre varios tipos, junto con cuál de ellos es. Tiene tantos valores como suman los de sus partes.',
  frontera:
    'Una `union` de C guarda uno de varios y no recuerda cuál. Le falta la etiqueta, y leer el que no es no lo detecta nadie.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Una `union` con un `enum` al lado, y la disciplina de mirarlo siempre.' },
    cpp: {
      como: '`std::variant`, `std::optional` y `std::expected`.',
      codigo: 'std::variant<Parada, Conectada> c;',
    },
    java: {
      como: 'Una interfaz `sealed` con un `record` para cada caso.',
      codigo: 'sealed interface Conexion permits Parada, Conectada {}',
    },
    python: {
      como: 'Una anotación con `|`, que comprueban las herramientas y no el intérprete.',
      codigo: 'Conexion = Parada | Conectada',
    },
    rust: {
      como: '`enum`, con datos distintos en cada caso.',
      codigo: 'enum Conexion { Parada, Fallida(Fallo) }',
    },
    cuda: {
      como: 'Una `union` con su etiqueta al lado, como en C.',
    },
  },
  vecinos: [
    { termino: 'tipo', vinculo: 'es-un', explicacion: 'Está hecho con otros.' },
    {
      termino: 'tipo-producto',
      vinculo: 'se-distingue-de',
      explicacion: 'El producto lleva todas las partes y la suma, una.',
    },
  ],
  citas: [
    { recurso: '08-book-2019-milewski-ctfp', lugar: 'cap. 6, §§6.3 y 6.4' },
    { recurso: '05-2016-harper-practical-foundations-programming-languages-abridged', lugar: 'cap. 11' },
  ],
});
