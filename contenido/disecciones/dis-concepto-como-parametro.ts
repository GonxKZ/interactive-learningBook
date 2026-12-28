import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N5050 = '07-spec-2026-wg21-cpp26-n5050';
const P2841 = '08-paper-2025-jabot-p2841r7-concept-template-params';

const texto = `template <typename T, template <typename> concept C>
constexpr bool cumplen = false;
`;

const diseccion: Diseccion = {
  id: 'dis-concepto-como-parametro',
  titulo: 'Un hueco para un concepto',
  pregunta: '¿Qué se pone en `C` al usar esta plantilla?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Cumplen es una plantilla de variable con dos huecos, un tipo T y un concepto C que se le pregunta a un tipo. De entrada vale false.',
  tramos: {
    tipo: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    concepto: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 52 }],
    'concepto/forma': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 42 }],
    'concepto/palabra': [{ linea: 1, columna: 43, lineaFinal: 1, columnaFinal: 50 }],
    variable: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 31 }],
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: '`typename T`',
      categoria: 'norma',
      queEs: 'Un hueco para un tipo.',
      porQue: 'Es donde irá el `std::tuple` con todos los tipos que se quieren comprobar.',
      termino: 'parametro-de-plantilla',
    },
    {
      id: 'concepto',
      padre: null,
      nombre: '`template <typename> concept C`',
      categoria: 'norma',
      queEs: 'Un hueco para un concepto.',
      porQue: 'Se rellena con el nombre solo, sin tipos detrás, como en `cumplen<Tupla, std::integral>`.',
      sinElla: 'Habría que escribir una `cumplen` para cada concepto.',
      cita: { recurso: N5050, lugar: '§13.2, párr. 2.5' },
    },
    {
      id: 'concepto/forma',
      padre: 'concepto',
      nombre: '`template <typename>`',
      categoria: 'norma',
      queEs: 'A qué se le pregunta.',
      porQue: 'Dice que `C` recibe un tipo. `std::same_as`, que recibe dos, no cabría.',
      cita: { recurso: N5050, lugar: '§13.2, párr. 1' },
    },
    {
      id: 'concepto/palabra',
      padre: 'concepto',
      nombre: '`concept`',
      categoria: 'norma',
      queEs: 'Lo que hace que sea un concepto.',
      porQue: 'En ese sitio, `typename` querría decir una plantilla de clase, y `auto`, una de variable.',
      sinElla: 'No se sabría qué clase de plantilla se espera.',
      termino: 'concepto',
      cita: { recurso: N5050, lugar: '§13.2, párr. 1' },
    },
    {
      id: 'variable',
      padre: null,
      nombre: '`cumplen`',
      categoria: 'norma',
      queEs: 'Una plantilla de variable.',
      porQue: 'Vale `false` para lo que no sea una tupla. La especialización de después es la que pregunta.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'tipo', hacia: 'variable', explicacion: 'Es lo que se comprueba.' },
    { tipo: 'controla', desde: 'concepto', hacia: 'variable', explicacion: 'Es la pregunta que se hace.' },
    { tipo: 'describe', desde: 'concepto/forma', hacia: 'concepto', explicacion: 'Dice qué recibe.' },
    { tipo: 'describe', desde: 'concepto/palabra', hacia: 'concepto', explicacion: 'Dice de qué clase es.' },
  ],
  recorridos: [
    {
      id: 'usarla',
      titulo: '`cumplen<std::tuple<int, long>, std::integral>`',
      pasos: [
        { pieza: 'tipo', texto: '`T` es la tupla.' },
        { pieza: 'concepto', texto: '`C` es `std::integral`, sin nada detrás.' },
        { pieza: 'concepto/forma', texto: '`std::integral` recibe un tipo, y encaja.' },
        { pieza: 'variable', texto: 'Se usa la especialización, que pregunta `C<int> && C<long>`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N5050, lugar: '§13.2' },
    { recurso: P2841, lugar: '«Abstract»' },
  ],
};

export default diseccion;
