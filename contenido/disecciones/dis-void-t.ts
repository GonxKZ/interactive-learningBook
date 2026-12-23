import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename T, typename = void>
struct TieneClear : std::false_type {};

template <typename T>
struct TieneClear<T, std::void_t<decltype(std::declval<T&>().clear())>> : std::true_type {};
`;

const diseccion: Diseccion = {
  id: 'dis-void-t',
  titulo: 'Una pregunta escrita como un error',
  pregunta: '¿Dónde está la pregunta?',
  gramatica: 'cpp',
  texto,
  seLee:
    'TieneClear dice que no, salvo que con un objeto de tipo T se pueda escribir una llamada a clear. Entonces dice que sí.',
  tramos: {
    general: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 39 }],
    hueco: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 38 }],
    si: [{ linea: 5, columna: 73, lineaFinal: 5, columnaFinal: 89 }],
    molde: [{ linea: 5, columna: 22, lineaFinal: 5, columnaFinal: 34 }],
    tipo: [{ linea: 5, columna: 34, lineaFinal: 5, columnaFinal: 43 }],
    objeto: [{ linea: 5, columna: 43, lineaFinal: 5, columnaFinal: 61 }],
    pregunta: [{ linea: 5, columna: 61, lineaFinal: 5, columnaFinal: 69 }],
  },
  piezas: [
    {
      id: 'general',
      padre: null,
      nombre: '`TieneClear : std::false_type`',
      categoria: 'norma',
      queEs: 'La respuesta de siempre, no.',
      porQue: 'Es la que queda cuando la otra se retira.',
      termino: 'rasgo-de-tipo',
    },
    {
      id: 'hueco',
      padre: null,
      nombre: '`typename = void`',
      categoria: 'norma',
      queEs: 'Un segundo hueco, que nadie rellena.',
      porQue: 'Quien pregunta escribe `TieneClear<T>`, y se completa como `TieneClear<T, void>`.',
      sinElla: 'No habría dónde poner la expresión.',
    },
    {
      id: 'si',
      padre: null,
      nombre: '`std::true_type`',
      categoria: 'norma',
      queEs: 'La otra respuesta, sí.',
      porQue: 'Solo se llega a ella si se ha podido formar todo lo de delante.',
    },
    {
      id: 'molde',
      padre: null,
      nombre: '`std::void_t<…>`',
      categoria: 'norma',
      queEs: 'Convierte lo que le den en `void`.',
      porQue:
        'Tiene que salir `void`, que es lo que se ha puesto por defecto. Con cualquier otro tipo, la especialización no encajaría.',
      sinElla: 'Saldría lo que devuelva `clear`, y si no fuera `void`, diría que no lo tiene.',
      cita: { recurso: N4950, lugar: '§21.3.3' },
    },
    {
      id: 'tipo',
      padre: null,
      nombre: '`decltype(…)`',
      categoria: 'norma',
      queEs: 'El tipo de una expresión que no se ejecuta.',
      porQue: 'Para saberlo, la expresión tiene que ser válida.',
      sinElla: 'Se estaría llamando a `clear` donde se espera un tipo.',
      termino: 'especificador-decltype',
    },
    {
      id: 'objeto',
      padre: null,
      nombre: '`std::declval<T&>()`',
      categoria: 'norma',
      queEs: 'Algo de tipo `T&`, sin tener que construirlo.',
      porQue: 'Puede que `T` no tenga ningún constructor que se pueda usar.',
      sinElla: 'Con `T{}`, un tipo sin constructor por defecto diría que no tiene `clear`.',
      cita: { recurso: N4950, lugar: '§22.2.6' },
    },
    {
      id: 'pregunta',
      padre: null,
      nombre: '`.clear()`',
      categoria: 'norma',
      queEs: 'La pregunta.',
      porQue: 'Si no se puede escribir, falla la sustitución y la especialización se retira.',
      sinElla: 'Diría que sí para cualquier tipo.',
      termino: 'idioma-de-deteccion',
      cita: { recurso: N4950, lugar: '§13.10.3.1, párr. 8' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'objeto', hacia: 'pregunta', explicacion: 'Es sobre lo que se pregunta.' },
    { tipo: 'alimenta', desde: 'pregunta', hacia: 'tipo', explicacion: 'Si es válida, tiene un tipo.' },
    { tipo: 'transforma', desde: 'molde', hacia: 'tipo', explicacion: 'Lo cambia por `void`.' },
    {
      tipo: 'necesita',
      desde: 'molde',
      hacia: 'hueco',
      explicacion: 'Tiene que coincidir con lo que haya por defecto.',
    },
    { tipo: 'controla', desde: 'pregunta', hacia: 'si', explicacion: 'Si vale, se llega al sí.' },
    {
      tipo: 'compite',
      desde: 'si',
      hacia: 'general',
      explicacion: 'Gana la especialización, si se ha podido formar.',
    },
  ],
  recorridos: [
    {
      id: 'con-un-vector',
      titulo: 'Con un `std::vector<int>`',
      pasos: [
        { pieza: 'hueco', texto: 'Se completa con `void`.' },
        { pieza: 'objeto', texto: 'Se supone que hay un vector.' },
        { pieza: 'pregunta', texto: '`clear()` se puede llamar.' },
        { pieza: 'tipo', texto: 'Tiene un tipo.' },
        { pieza: 'molde', texto: 'Que se cambia por `void`, y encaja.' },
        { pieza: 'si', texto: 'La respuesta es sí.' },
      ],
    },
    {
      id: 'con-un-int',
      titulo: 'Con un `int`',
      pasos: [
        { pieza: 'objeto', texto: 'Se supone que hay un `int`.' },
        { pieza: 'pregunta', texto: 'Un `int` no tiene `clear`. La especialización se retira.' },
        { pieza: 'general', texto: 'Queda la general, que dice que no.' },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.10.3.1, párr. 8' },
    { recurso: N4950, lugar: '§21.3.3' },
  ],
};

export default diseccion;
