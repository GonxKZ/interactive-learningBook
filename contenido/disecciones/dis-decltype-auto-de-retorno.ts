import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const AUTO = '08-spec-2026-eel-dcl-spec-auto';
const DECLTYPE = '08-spec-2026-eel-dcl-type-decltype';
const N3638 = '08-paper-2013-merrill-n3638-return-deduction';

const texto = `decltype(auto) elemento(auto& v, std::size_t i) {
    return v[i];
}
`;

const diseccion: Diseccion = {
  id: 'dis-decltype-auto-de-retorno',
  titulo: 'Una función que devuelve lo mismo que otra',
  pregunta: '¿Qué devuelve, si no lo dice?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Elemento es una función que recibe una referencia a lo que sea y una posición, y devuelve exactamente lo que den los corchetes.',
  tramos: {
    retorno: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 15 }],
    nombre: [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 24 }],
    contenedor: [{ linea: 1, columna: 25, lineaFinal: 1, columnaFinal: 32 }],
    posicion: [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 47 }],
    expresion: [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 16 }],
  },
  piezas: [
    {
      id: 'retorno',
      padre: null,
      nombre: '`decltype(auto)`',
      categoria: 'norma',
      queEs: 'Lo que devuelve, sacado del `return` con las reglas de `decltype`.',
      porQue:
        '`v[i]` puede dar una referencia, una referencia constante o un objeto. Aquí se devuelve lo mismo que dé.',
      sinElla: 'Con `auto` saldría siempre una copia, y `elemento(notas, 0) = 10;` no compilaría.',
      termino: 'decltype-auto',
      cita: { recurso: AUTO, lugar: 'dcl.type.auto.deduct, párr. 4' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`elemento`',
      categoria: 'norma',
      queEs: 'El nombre de la función.',
      porQue: 'Hasta que el compilador no ve el cuerpo no se la puede llamar.',
      cita: { recurso: AUTO, lugar: 'dcl.spec.auto.general, párr. 13' },
    },
    {
      id: 'contenedor',
      padre: null,
      nombre: '`auto& v`',
      categoria: 'norma',
      queEs: 'Un parámetro de un tipo cualquiera, por referencia.',
      porQue: 'El `auto` hace de la función una plantilla. El `&` evita copiar el contenedor.',
      sinElla: 'Sin el `&`, `v` sería una copia, y se devolvería una referencia a algo que muere al salir.',
      termino: 'plantilla-abreviada',
      cita: { recurso: N4950, lugar: '§9.3.4.6, párr. 22' },
    },
    {
      id: 'posicion',
      padre: null,
      nombre: '`std::size_t i`',
      categoria: 'norma',
      queEs: 'La posición.',
      porQue: 'Es el tipo con el que los contenedores cuentan sus elementos.',
      sinElla: 'No se sabría qué elemento devolver.',
    },
    {
      id: 'expresion',
      padre: null,
      nombre: '`v[i]`',
      categoria: 'norma',
      queEs: 'Lo que se devuelve, y de donde sale el tipo.',
      porQue: 'Con un `std::vector<int>` es un `int&`. Con uno constante, un `int const&`.',
      sinElla: 'Con el `return` vacío, la función no devolvería nada y su tipo sería `void`.',
      detalle: [
        'Aquí daría igual escribir `(v[i])`, porque ya es una expresión. Con el nombre de una variable, los paréntesis cambian el tipo.',
      ],
      cita: { recurso: DECLTYPE, lugar: 'párr. 1' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'expresion',
      hacia: 'retorno',
      explicacion: 'Su tipo y su categoría deciden lo que se devuelve.',
    },
    {
      tipo: 'necesita',
      desde: 'expresion',
      hacia: 'contenedor',
      explicacion: 'Los corchetes son los del contenedor que llegue.',
    },
    { tipo: 'necesita', desde: 'expresion', hacia: 'posicion', explicacion: 'Dice cuál.' },
    {
      tipo: 'necesita',
      desde: 'nombre',
      hacia: 'retorno',
      explicacion: 'Toda función tiene que tener un tipo de retorno, escrito o deducido.',
    },
  ],
  recorridos: [
    {
      id: 'vector',
      titulo: 'Con un `std::vector<int>`',
      pasos: [
        { pieza: 'contenedor', texto: '`v` es un `std::vector<int>&`.' },
        { pieza: 'expresion', texto: '`v[i]` da un `int&`.' },
        { pieza: 'retorno', texto: '`decltype(auto)` se queda con el `int&`, tal cual.' },
      ],
    },
    {
      id: 'bits',
      titulo: 'Con un `std::vector<bool>`',
      pasos: [
        { pieza: 'contenedor', texto: '`v` es un `std::vector<bool>&`.' },
        { pieza: 'expresion', texto: '`v[i]` da un objeto que sabe a qué bit se refiere, por valor.' },
        { pieza: 'retorno', texto: 'Y por valor se devuelve.' },
      ],
    },
  ],
  fuentes: [
    { recurso: AUTO, lugar: 'dcl.type.auto.deduct' },
    { recurso: N3638, lugar: '«Difference from decltype»' },
  ],
};

export default diseccion;
