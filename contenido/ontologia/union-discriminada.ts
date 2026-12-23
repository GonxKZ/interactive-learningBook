import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'union-discriminada',
  nombre: 'unión discriminada',
  ingles: 'discriminated union',
  variantes: ['uniones discriminadas', 'discriminated union', 'tagged union'],
  necesidad:
    'Una `union` ahorra sitio porque guarda una cosa entre varias, y no recuerda cuál. Quien se equivoca al leerla no recibe ningún aviso.',
  definicion:
    'Un sitio en la memoria para una de varias cosas, y al lado un número que dice cuál hay. Es la manera corriente de guardar un [[tipo-suma|tipo suma]].',
  frontera:
    'Ocupa lo que la mayor de sus alternativas, aunque guarde la más pequeña. Y al número hay que hacerle caso, a mano en C y con ayuda de la biblioteca en C++.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Una `struct` con un `enum` y una `union`.',
      codigo: 'struct Valor { enum Clase clase; union { int n; double x; }; };',
    },
    cpp: { como: '`std::variant`, desde C++17.', codigo: 'std::variant<int, double> v;' },
    java: { noExiste: 'Cada alternativa es un objeto de su clase, y la clase dice cuál es.' },
    python: { noExiste: 'Cualquier objeto lleva consigo su clase.' },
    rust: { como: '`enum`.', codigo: 'enum Valor { Entero(i32), Real(f64) }' },
    cuda: { como: 'Como en C, con el número al lado.' },
  },
  vecinos: [
    {
      termino: 'union',
      vinculo: 'se-distingue-de',
      explicacion: 'La unión a secas no guarda qué tiene dentro.',
    },
    {
      termino: 'relleno',
      vinculo: 'presupone',
      explicacion: 'El número suele costar más de un byte, por el relleno que lo sigue.',
    },
  ],
  citas: [
    { recurso: '08-paper-2016-naumann-p0088r3-variant', lugar: '«Results of the LEWG review in Lenexa»' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§22.6.3.1' },
  ],
});
