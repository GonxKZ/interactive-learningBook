import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'representacion-de-valor',
  nombre: 'representación de valor',
  ingles: 'value representation',
  variantes: ['value representation', 'representación de objeto', 'object representation'],
  necesidad:
    'Dos objetos que valen lo mismo pueden tener bytes distintos. Hace falta separar los bits que cuentan de los que solo ocupan sitio.',
  definicion:
    'Los bits de un objeto que deciden cuánto vale. Todos los bytes que ocupa, cuenten o no, son su representación de objeto.',
  frontera:
    'En un `uint32_t` coinciden las dos. En una struct con huecos o en un `long double` de x86, que ocupa 16 bytes y usa 10, no.',
  falsosAmigos: [
    {
      palabra: 'valor',
      idioma: 'es',
      aclaracion:
        'El valor es el número o la letra. La representación son los bits con los que está escrito.',
    },
  ],
  lenguajes: {
    c: {
      como: '`memcpy` copia la representación de objeto, y `memcmp` la compara, con huecos incluidos.',
      codigo: 'unsigned char bytes[sizeof x];\nmemcpy(bytes, &x, sizeof x);',
    },
    cpp: {
      como: '`std::has_unique_object_representations_v<T>` dice si en un tipo todos los bits cuentan. `std::bit_cast` lleva los bytes de un tipo a otro.',
    },
    java: { noExiste: 'El lenguaje no deja ver los bytes de un objeto.' },
    python: {
      noExiste:
        'No se ven los bytes de un objeto. `struct` y `memoryview` trabajan con copias o con búferes que tú creas.',
    },
    rust: {
      como: 'La referencia habla de los bytes de un valor y de bytes sin inicializar, y los huecos son de estos últimos.',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'alineacion',
      vinculo: 'presupone',
      explicacion: 'Los huecos que no cuentan aparecen al respetar la alineación de los miembros.',
    },
    {
      termino: 'complemento-a-dos',
      vinculo: 'se-distingue-de',
      explicacion: 'El complemento a dos dice cómo se leen los bits que cuentan en un entero con signo.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.6.1, párr. 4 y 6, y §6.2.6.2, párr. 1' },
  ],
});
