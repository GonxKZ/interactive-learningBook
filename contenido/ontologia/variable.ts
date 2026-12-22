import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'variable',
  nombre: 'variable',
  ingles: 'variable',
  variantes: ['variables'],
  necesidad:
    'La palabra se usa para el nombre escrito, para el sitio de la memoria y para lo que hay en él, y al hablar de copiar, de compartir o de cuándo desaparece algo cada uno da una respuesta distinta.',
  definicion:
    'En C, un [[objeto|objeto]] con nombre. En C++, un objeto o una referencia que introduce una declaración.',
  frontera:
    'Hay muchos objetos que no son variables, como los elementos de un array, los miembros de una `struct` o lo que da `malloc`. Y en C++ hay variables que no son objetos, las referencias, que son otro nombre de algo que ya existía.',
  falsosAmigos: [
    {
      palabra: 'variable',
      idioma: 'es',
      aclaracion:
        'En matemáticas es una letra que representa un número desconocido y que vale lo mismo en toda la ecuación. En un programa, `x = x + 1` tiene sentido porque `x` nombra un sitio cuyo contenido cambia.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se llama así a un objeto declarado con un nombre. La norma casi no usa la palabra y habla de objetos e identificadores.',
    },
    cpp: {
      como: 'La introduce la declaración de un objeto o la de una referencia. Una referencia que es miembro no estático de una clase no cuenta.',
      codigo: 'int x = 0;      // variable y objeto\nint& y = x;     // variable, y no un objeto nuevo',
    },
    java: {
      como: 'Es un sitio con un tipo, que guarda un valor primitivo o una referencia. También se llaman variables los campos y los elementos de un array.',
    },
    python: {
      como: 'Es un nombre atado a un objeto. Asignar no cambia el objeto, ata el nombre a otro.',
    },
    rust: {
      como: 'Es una parte del marco de una función, con nombre o sin él. No cambia de valor salvo que se declare con `mut`.',
    },
    cuda: {
      como: 'La de C++, con un espacio de memoria que se elige al declararla, por ejemplo `__shared__`.',
    },
  },
  vecinos: [
    {
      termino: 'nombre',
      vinculo: 'presupone',
      explicacion:
        'El nombre es la palabra escrita en el programa. Una función que se llama a sí misma tiene una sola palabra `n` y tantas variables `n` como llamadas en marcha.',
    },
    {
      termino: 'objeto',
      vinculo: 'se-distingue-de',
      explicacion: 'Un objeto puede no tener nombre, y en C++ una variable puede ser una referencia.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.1, párr. 6' },
    { recurso: '09-2026-jls27', lugar: '§4.12' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Variables»' },
  ],
});
