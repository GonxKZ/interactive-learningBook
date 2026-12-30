import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `if constexpr (std::is_arithmetic_v<T>)
    return sizeof(x);
else
    return x.size() * sizeof(x[0]);
`;

const diseccion: Diseccion = {
  id: 'dis-if-constexpr',
  titulo: 'Una condición que se mira al compilar',
  pregunta: '¿Qué queda de esto cuando `T` es `int`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Si T es un número, se devuelve lo que ocupa. Si no, lo que ocupan todos sus elementos. Se decide al compilar, y solo se rellena una de las dos ramas.',
  tramos: {
    palabra: [{ linea: 1, columna: 4, lineaFinal: 1, columnaFinal: 13 }],
    condicion: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 38 }],
    si: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 22 }],
    no: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 36 }],
  },
  piezas: [
    {
      id: 'palabra',
      padre: null,
      nombre: '`constexpr`',
      categoria: 'norma',
      queEs: 'Lo que cambia el `if`.',
      porQue: 'Con ella, la condición se calcula al compilar y la rama que sobra no se rellena.',
      sinElla: 'Las dos ramas tendrían que compilar, y un `int` no tiene `size`.',
      termino: 'if-constexpr',
      cita: { recurso: N4950, lugar: '§8.5.2, párr. 2' },
    },
    {
      id: 'condicion',
      padre: null,
      nombre: '`std::is_arithmetic_v<T>`',
      categoria: 'norma',
      queEs: 'La pregunta.',
      porQue: 'Tiene que ser algo que se sepa al compilar. Un rasgo de tipo siempre lo es.',
      sinElla: 'No habría nada que decidir.',
      termino: 'rasgo-de-tipo',
      cita: { recurso: N4950, lugar: '§8.5.2, párr. 2' },
    },
    {
      id: 'si',
      padre: null,
      nombre: 'La rama del sí',
      categoria: 'norma',
      queEs: 'Lo que se compila con un número.',
      porQue: '`sizeof` vale con cualquier tipo, así que esta rama compilaría siempre.',
    },
    {
      id: 'no',
      padre: null,
      nombre: 'La rama del no',
      categoria: 'norma',
      queEs: 'Lo que se compila con lo demás.',
      porQue: 'Pide un `size` y unos corchetes, que un número no tiene.',
      cita: { recurso: N4950, lugar: '§8.5.2, párr. 2' },
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'condicion', hacia: 'si', explicacion: 'Si es cierta, se queda con esta.' },
    { tipo: 'controla', desde: 'condicion', hacia: 'no', explicacion: 'Si es falsa, con esta.' },
    { tipo: 'describe', desde: 'palabra', hacia: 'condicion', explicacion: 'Dice que se mira al compilar.' },
    { tipo: 'compite', desde: 'si', hacia: 'no', explicacion: 'Solo se rellena una.' },
  ],
  recorridos: [
    {
      id: 'con-un-numero',
      titulo: 'Con `T` igual a `int`',
      pasos: [
        { pieza: 'palabra', texto: 'Se decide al compilar.' },
        { pieza: 'condicion', texto: '`int` es un número, así que es cierta.' },
        { pieza: 'si', texto: 'Se rellena esta.' },
        { pieza: 'no', texto: 'Esta se descarta. No se escribe nunca un `x.size()` con un `int`.' },
      ],
    },
    {
      id: 'con-un-texto',
      titulo: 'Con `T` igual a `std::string`',
      pasos: [
        { pieza: 'condicion', texto: 'Un texto no es un número, y es falsa.' },
        { pieza: 'si', texto: 'Esta se descarta.' },
        { pieza: 'no', texto: 'Se rellena esta.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§8.5.2, párr. 2' }],
};

export default diseccion;
