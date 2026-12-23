import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'enumeracion-con-ambito',
  nombre: 'enumeración con ámbito',
  ingles: 'scoped enumeration',
  variantes: ['enumeraciones con ámbito', 'enum class', 'enum struct', 'scoped enumeration'],
  necesidad:
    'Con un `enum` de C, la dificultad de un juego se puede comparar con el estado de una puerta y sumar con un entero, y dos listas del mismo archivo no pueden tener las dos un valor que se llame `normal`.',
  definicion:
    'Una [[enumeracion|enumeración]] cuyos valores se nombran con el nombre del tipo delante, `Color::Rojo`, y que no se convierte en entero si no se pide.',
  frontera:
    'Sigue siendo un entero con nombres. Con `static_cast<Color>(7)` se le puede dar un valor que no está en la lista, y está permitido.',
  falsosAmigos: [
    {
      palabra: 'enum class',
      idioma: 'en',
      aclaracion:
        'No es una clase, aunque lleve la palabra. No tiene funciones propias ni constructores, y `enum struct` quiere decir exactamente lo mismo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Los nombres de un `enum` quedan sueltos en el ámbito donde se escribe, y son enteros.' },
    cpp: {
      como: 'Con `enum class`, desde C++11. Se puede elegir el entero que la guarda.',
      codigo: 'enum class Color : std::uint8_t { Rojo, Verde, Azul };',
    },
    java: {
      como: 'Todas las enumeraciones son así, y además sus valores son objetos.',
      codigo: 'enum Color { ROJO, VERDE, AZUL }',
    },
    python: {
      como: 'Las del módulo `enum` se usan como `Color.ROJO` y no se comparan con enteros, salvo que se pida con `IntEnum`.',
    },
    rust: {
      como: 'Todas lo son, y cada valor puede llevar datos.',
      codigo: 'enum Color { Rojo, Verde, Azul }',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'enumeracion',
      vinculo: 'es-un',
      explicacion: 'Es una de las dos clases que hay en C++. La otra es la que viene de C.',
    },
    {
      termino: 'tipo-subyacente',
      vinculo: 'presupone',
      explicacion: 'Si no se dice otra cosa, es `int`.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.7.1, párrs. 2, 5 y 11' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'Enum.3' },
  ],
});
