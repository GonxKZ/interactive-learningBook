import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'parametro-de-plantilla',
  nombre: 'parámetro de plantilla',
  ingles: 'template parameter',
  variantes: ['parámetros de plantilla', 'parámetro de tipo', 'parámetros de tipo'],
  necesidad:
    'En `T maximo(T a, T b)` hay que poder hablar de un tipo que todavía no se sabe cuál es, y decir que es el mismo en los tres sitios.',
  definicion:
    'El nombre de un hueco de la [[plantilla]]. Se declara entre `<` y `>`, y dentro se usa como si ya se supiera lo que es. Casi siempre es un tipo, y puede ser también un valor u otra plantilla.',
  frontera:
    'Se rellena al compilar. Los parámetros de la función, que van entre paréntesis, reciben su valor en cada llamada, con el programa en marcha.',
  falsosAmigos: [
    {
      palabra: 'class',
      idioma: 'en',
      aclaracion: 'En `template <class T>` quiere decir «un tipo cualquiera», y `T` puede ser `int`.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: {
      como: 'Con `typename` o con `class` delante, que aquí son lo mismo.',
      codigo: 'template <typename T, int N>',
    },
    java: {
      como: 'Un nombre entre `<` y `>`. Solo pueden ser tipos, y no valen los primitivos, como `int`.',
      codigo: 'class Caja<T>',
    },
    python: { como: 'Solo en las anotaciones.', codigo: 'def primero[T](v: list[T]) -> T:' },
    rust: {
      como: 'Tipos, tiempos de vida y constantes, todos entre `<` y `>`.',
      codigo: "fn primero<'a, T, const N: usize>(v: &'a [T; N]) -> &'a T",
    },
    cuda: { como: 'Los de C++.' },
  },
  vecinos: [
    { termino: 'plantilla', vinculo: 'parte-de', explicacion: 'Son sus huecos.' },
    {
      termino: 'argumento-de-plantilla',
      vinculo: 'se-distingue-de',
      explicacion: 'El parámetro es el hueco, y el argumento es lo que se pone en él.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.2, párr. 1 y 2' },
    { recurso: '08-spec-2026-eel-temp-param', lugar: 'párr. 7' },
  ],
});
