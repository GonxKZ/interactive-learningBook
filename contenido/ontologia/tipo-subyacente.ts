import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-subyacente',
  nombre: 'tipo subyacente',
  ingles: 'underlying type',
  variantes: ['tipos subyacentes', 'underlying type'],
  necesidad:
    'Una enumeración es una lista de nombres, y en la memoria tiene que haber un número. Alguien decide cuántos bytes ocupa, y si se va a escribir en un archivo o a mandar por la red hay que saberlo.',
  definicion: 'El tipo entero que guarda los valores de una [[enumeracion|enumeración]].',
  frontera: 'Decide el tamaño y qué números caben. No permite usar la enumeración como si fuera ese entero.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Lo elige el compilador, salvo desde C23, en que se puede escribir.',
      codigo: 'enum color : unsigned char { ROJO, VERDE };',
    },
    cpp: {
      como: 'Se escribe detrás de dos puntos. Sin él, un `enum class` usa `int`, y en un `enum` lo elige el compilador.',
      codigo: 'enum class Color : std::uint8_t { Rojo, Verde };\nstd::to_underlying(Color::Verde)   // 1',
    },
    java: { noExiste: 'Los valores son objetos. `ordinal()` da su posición en la lista.' },
    python: {
      noExiste: 'Cada miembro es un objeto que guarda el valor que se le haya dado, de cualquier tipo.',
    },
    rust: {
      como: 'Lo elige el compilador, que puede usar uno más pequeño que `isize` si le basta. Con `#[repr(u8)]` se fija.',
      codigo: '#[repr(u8)]\nenum Color { Rojo, Verde }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'enumeracion-con-ambito',
      vinculo: 'parte-de',
      explicacion: 'Toda enumeración de C++ tiene uno, con ámbito o sin él.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.7.1, párrs. 5, 7 y 8' }],
});
