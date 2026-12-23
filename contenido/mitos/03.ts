import { definirMito } from '#dominio/mitos/mito.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export default definirMito({
  id: 3,
  creencia: 'Todo objeto es una instancia de una clase y vive en el montón.',
  porQueConvence:
    'En Java funciona casi siempre. Los objetos se crean con `new` a partir de una clase, y la memoria sale de una zona que se llama justo así, *heap*. Quien aprende a programar con Java llega a C++ con esa idea puesta.',
  reto: {
    situacion:
      'Un programa de C++ cambia la función con la que `new` pide memoria por otra que lo anuncia en la pantalla. Después crea un `int n = 3`, una `Particula p{0, n}` y otra con `new Particula{0, 3}`. Antes de cada uno escribe su nombre.',
    pregunta: '¿Cuántas veces se anuncia una petición?',
    opciones: [
      {
        texto: 'Tres, una por objeto',
        razonamiento: 'Si todo objeto viviera en el montón, para cada uno habría que pedir memoria.',
        ocurriria: {
          clase: 'exito',
          salida: {
            patron:
              '^un int\\n  piden[^\\n]*\\nuna Particula\\n  piden[^\\n]*\\nnew Particula\\n  piden[^\\n]*$',
          },
        },
      },
      {
        texto: 'Dos, una por cada `Particula`',
        razonamiento:
          'El `int` no sale de ninguna clase, así que no contaría como objeto. Las dos partículas, sí.',
        ocurriria: {
          clase: 'exito',
          salida: { patron: '^un int\\nuna Particula\\n  piden[^\\n]*\\nnew Particula\\n  piden[^\\n]*$' },
        },
      },
      {
        texto: 'Una, la del `new`',
        razonamiento: 'Las variables locales ya tienen su sitio en la función, sean de la clase que sean.',
        ocurriria: {
          clase: 'exito',
          salida: { patron: '^un int\\nuna Particula\\nnew Particula\\n  piden[^\\n]*$' },
        },
      },
    ],
  },
  contraejemplo: { ejemplo: 'formas-de-llegar-a-un-objeto/sin-pedir', paso: 'cpp', archivo: 'pedir.cpp' },
  queHaPasado:
    'Solo ha pedido memoria el `new`. `n` es un [[objeto|objeto]] de tipo `int`, que no es ninguna clase, y `p` es una [[instancia|instancia]] de `Particula` que está dentro del marco de `main`. Los dos desaparecen al acabar la función sin que nadie libere nada.',
  verdad:
    'En C y en C++, un objeto puede ser de cualquier [[tipo|tipo]], también de los que no son clases, y estar en cualquier [[almacenamiento|almacenamiento]] donde quepa.',
  dondeSeRompe:
    'Se rompe en los dos sentidos. Un `int` local de C es un objeto y no sale de ninguna clase. Una `Particula` declarada en una función de C++, o guardada en una variable de Rust, tiene su clase o su `struct` y no pasa por el montón. Y un `new` de C++ tampoco lo garantiza, porque el compilador puede ahorrarse la petición.',
  citas: [
    { recurso: C23, lugar: '§3.18' },
    { recurso: CPP23, lugar: '§6.7.2, párr. 1' },
    { recurso: CPP23, lugar: '§7.6.2.8, párr. 13' },
  ],
});
