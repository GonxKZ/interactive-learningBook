import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipo-nuevo',
  nombre: 'tipo nuevo',
  ingles: 'newtype',
  variantes: ['tipos nuevos', 'newtype', 'newtypes'],
  necesidad:
    'Unos kilómetros y unas millas se guardan igual, en un `f64`. Si los dos son `f64` también para el compilador, sumarlos es legal y el resultado no significa nada.',
  definicion:
    'Estructura con un solo campo, que existe para que el compilador distinga lo que lleva dentro de cualquier otra cosa guardada igual. Ocupa lo mismo que el campo.',
  frontera:
    'No comprueba nada por su cuenta. Que un `Kilometros` sea de verdad una distancia depende de quien lo construye, y por eso el campo suele ser privado. Tampoco hereda lo que sabía hacer lo de dentro, y hay que escribir cada función que se quiera conservar.',
  falsosAmigos: [
    {
      palabra: 'alias',
      idioma: 'es',
      aclaracion:
        '`type Kilometros = f64;` da otro nombre al mismo tipo, y se puede seguir sumando con cualquier otro `f64`.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Con una `struct` de un miembro. Un `typedef` solo hace un alias.',
      codigo: 'struct kilometros { double valor; };',
    },
    cpp: {
      como: 'Con una `struct` de un miembro. Se escribe `Kilometros{19.6}`, y un `double` suelto no vale.',
      codigo: 'struct Kilometros { double valor; };',
    },
    java: {
      como: 'Con un `record` de un campo, que es otro objeto en el montón.',
    },
    python: {
      como: '`typing.NewType` lo distingue para el que comprueba los tipos. Al ejecutar es el mismo valor.',
      codigo: "Kilometros = NewType('Kilometros', float)",
    },
    rust: {
      como: 'Con una estructura cuyo campo no tiene nombre.',
      codigo: 'struct Kilometros(f64);',
    },
    cuda: { como: 'Como en C++, también en el código de la GPU.' },
  },
  vecinos: [
    {
      termino: 'estado-de-tipo',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí el tipo cambia según lo que se haya hecho con el valor. Aquí es siempre el mismo.',
    },
  ],
  citas: [{ recurso: '10-2026-rust-design-patterns-print', lugar: '«Newtype»' }],
});
