import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-fuerte',
  nombre: 'tipo fuerte',
  ingles: 'strong type',
  variantes: ['tipos fuertes', 'strong typedef', 'envoltorio fuerte'],
  necesidad:
    'El identificador de un usuario y el de un proyecto son dos enteros, y al compilador le da igual uno que otro. Para que los distinga, tienen que ser dos tipos.',
  definicion:
    'Un [[tipo|tipo]] hecho para una sola cosa del programa, que guarda dentro uno corriente y no se mezcla con los demás que guardan lo mismo.',
  frontera:
    'Impide confundir dos cosas distintas. No impide poner un valor equivocado, porque `IdUsuario{-3}` se crea sin problemas si el constructor no mira el número.',
  falsosAmigos: [
    {
      palabra: 'tipado fuerte',
      idioma: 'es',
      aclaracion:
        'Se dice de un lenguaje entero, y cada autor entiende una cosa. Un tipo fuerte se puede escribir en un lenguaje al que nadie llamaría así.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una `struct` con un solo miembro. No hay constructores, así que se crea entre llaves.',
      codigo: 'struct id_usuario { int valor; };',
    },
    cpp: {
      como: 'Una `struct` con un miembro y, si se quiere que haya que nombrarla para crearla, un constructor `explicit`.',
      codigo: 'struct IdUsuario {\n    explicit IdUsuario(int v) : valor{v} {}\n    int valor;\n};',
    },
    java: {
      como: 'Un `record` con un campo. Es un objeto aparte, con su cabecera.',
      codigo: 'record IdUsuario(int valor) {}',
    },
    python: {
      como: '`typing.NewType` lo separa solo para el comprobador de tipos. Al ejecutar es el valor de siempre.',
      codigo: "IdUsuario = NewType('IdUsuario', int)",
    },
    rust: {
      como: 'Una `struct` con un campo sin nombre. Allí se llama *newtype*.',
      codigo: 'struct IdUsuario(u32);',
    },
    cuda: { como: 'Como en C++. Los operadores que se usen en la GPU necesitan `__device__`.' },
  },
  vecinos: [
    {
      termino: 'alias-de-tipo',
      vinculo: 'se-distingue-de',
      explicacion: 'Con un alias hay dos nombres y un solo tipo.',
    },
    {
      termino: 'enumeracion-con-ambito',
      vinculo: 'alternativa-a',
      explicacion: 'Si los valores posibles caben en una lista corta, la enumeración los nombra uno a uno.',
    },
  ],
  citas: [
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'I.4' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.8.2' },
  ],
});
