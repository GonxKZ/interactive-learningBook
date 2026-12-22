import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'union',
  nombre: 'unión',
  ingles: 'union',
  variantes: ['uniones', 'union', 'unions'],
  necesidad:
    'Una figura puede ser un círculo, y entonces tiene un radio, o una caja, y entonces tiene un ancho y un alto. Nunca es las dos cosas. Guardar siempre los tres números gasta sitio en los que no se usan.',
  definicion:
    'Tipo cuyos miembros empiezan todos en el mismo byte. Mide lo que el mayor de ellos, más el relleno que pida su alineación, y en cada momento guarda el valor de uno como mucho.',
  frontera:
    'La unión no sabe cuál de sus miembros se escribió. Hay que recordarlo aparte, casi siempre en un campo que va al lado y hace de etiqueta. En C se puede leer un miembro distinto del último que se escribió, y se obtienen los mismos bytes vistos como otro tipo. En C++ eso es comportamiento indefinido.',
  falsosAmigos: [
    {
      palabra: 'unión',
      idioma: 'es',
      aclaracion:
        'En matemáticas y en las bases de datos es juntar los elementos de dos conjuntos. Aquí pasa lo contrario, porque de los miembros solo está uno.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se declara como una `struct`, con otra palabra. Dentro de una `struct` puede ir sin nombre, y sus miembros se usan como si fueran de ella.',
      codigo: 'struct forma {\n    enum clase clase;\n    union { double radio; double lado; };\n};',
    },
    cpp: {
      como: 'Existe, pero lo corriente es `std::variant`, que lleva la etiqueta dentro y no deja leer el miembro equivocado. Para ver un valor como otro tipo está `std::bit_cast`.',
      codigo:
        'std::variant<int, double> v = 2.5;\nstd::get<double>(v);   // 2.5\nstd::get<int>(v);      // lanza una excepción',
    },
    java: {
      noExiste:
        'Se usa una interfaz `sealed` con un `record` por caso, y `switch` obliga a tratarlos todos. Cada caso es un objeto distinto con su propio tamaño.',
    },
    python: {
      como: 'Una variable ya puede guardar cualquier cosa. Para compartir bytes con código en C está `ctypes.Union`.',
    },
    rust: {
      como: 'Hay `union`, y leer un miembro exige `unsafe`. Lo corriente es un `enum` con datos, que lleva la etiqueta y se lee con `match`.',
      codigo: 'enum Forma {\n    Circulo(f64),\n    Caja { ancho: f64, alto: f64 },\n}',
    },
    cuda: { como: 'La de C++, con los miembros en el mismo sitio que en la CPU.' },
  },
  vecinos: [
    {
      termino: 'relleno',
      vinculo: 'presupone',
      explicacion:
        'También puede llevarlo, solo al final: con un `double` y un array de tres `int` mide 16 bytes, y el array ocupa 12.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.3.2, párr. 18' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.5' },
  ],
});
