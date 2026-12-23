import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'type-id',
  nombre: 'type-id',
  ingles: 'type-id',
  variantes: ['type-ids', 'tipo sin nombre', 'tipos sin nombre'],
  necesidad:
    'Entre los ángulos de `std::vector` o dentro de `sizeof` hay que escribir un tipo, y ahí no se está declarando nada a lo que ponerle nombre.',
  definicion:
    'Un tipo escrito como la [[declaracion|declaración]] de una variable a la que se le ha quitado el nombre, `int (*)(double)`.',
  frontera:
    'No lleva `static`, `extern` ni nada que hable de una variable, porque no hay ninguna. Un alias o el nombre de una clase también son un type-id, de una sola palabra.',
  falsosAmigos: [
    {
      palabra: 'typeid',
      idioma: 'en',
      aclaracion:
        'Sin guion es un operador de C++, que dice al ejecutar de qué tipo es algo. Lo que recibe puede ser un type-id.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma lo llama *type name*. Sale en los moldes, en `sizeof` y en los literales compuestos.',
      codigo: 'sizeof(int *[3])',
    },
    cpp: {
      como: 'Además, en los argumentos de plantilla, `using`, `new` y los `static_cast`.',
      codigo: 'std::vector<int (*)(double)>',
    },
    java: {
      como: 'El tipo se escribe igual con nombre que sin él, porque no rodea al nombre.',
      codigo: 'new int[3][4]',
    },
    python: {
      como: 'Una anotación es una expresión corriente que da un tipo.',
      codigo: 'Callable[[float], int]',
    },
    rust: {
      como: 'Los tipos se escriben siempre sin nombre, y se leen de izquierda a derecha.',
      codigo: 'Vec<fn(f64) -> i32>',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'declarador-abstracto',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la parte que queda alrededor del hueco.',
    },
    {
      termino: 'declaracion',
      vinculo: 'se-distingue-de',
      explicacion: 'La declaración presenta un nombre. El type-id solo dice un tipo.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.2, párr. 1' }],
});
