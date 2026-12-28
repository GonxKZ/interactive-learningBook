import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <>
struct Etiqueta<bool> {
    static std::string de(bool x) { return x ? "sí" : "no"; }
};
`;

const diseccion: Diseccion = {
  id: 'dis-especializacion-completa',
  titulo: 'Una versión que ya está hecha',
  pregunta: '¿Qué parte dice para qué tipo es?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Esta es la Etiqueta de bool. No queda ningún hueco, y lo que hay entre las llaves es todo lo que tiene.',
  tramos: {
    huecos: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 12 }],
    nombre: [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 16 }],
    para: [{ linea: 2, columna: 16, lineaFinal: 2, columnaFinal: 22 }],
    cuerpo: [{ linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 62 }],
    'cuerpo/parametro': [{ linea: 3, columna: 27, lineaFinal: 3, columnaFinal: 33 }],
  },
  piezas: [
    {
      id: 'huecos',
      padre: null,
      nombre: '`template <>`',
      categoria: 'norma',
      queEs: 'Una plantilla sin parámetros.',
      porQue:
        'Avisa de que lo que viene es una versión de algo que ya se ha declarado, y de que no queda nada por rellenar.',
      sinElla: 'El compilador diría que falta, porque `Etiqueta<bool>` a secas no se puede declarar.',
      termino: 'especializacion-explicita',
      cita: { recurso: N4950, lugar: '§13.9.4, párr. 1' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`Etiqueta`',
      categoria: 'norma',
      queEs: 'La plantilla de la que es versión.',
      porQue: 'Tiene que estar declarada antes.',
      sinElla: 'No se sabría de qué es versión.',
      termino: 'plantilla-de-clase',
      cita: { recurso: N4950, lugar: '§13.9.4, párr. 4' },
    },
    {
      id: 'para',
      padre: null,
      nombre: '`<bool>`',
      categoria: 'norma',
      queEs: 'El argumento para el que se ha escrito.',
      porQue: 'Con cualquier otro se sigue usando la plantilla.',
      sinElla: 'Sería otra declaración de la plantilla, y no una versión.',
      termino: 'argumento-de-plantilla',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: '`static std::string de(bool x) {…}`',
      categoria: 'norma',
      queEs: 'Lo que tiene dentro.',
      porQue: 'Se escribe entero. De la plantilla no viene nada.',
      sinElla: '`Etiqueta<bool>` existiría, vacía, y `de` no estaría.',
      cita: { recurso: N4950, lugar: '§13.9.4, párr. 6' },
    },
    {
      id: 'cuerpo/parametro',
      padre: 'cuerpo',
      nombre: '`bool x`',
      categoria: 'norma',
      queEs: 'El parámetro, con su tipo ya puesto.',
      porQue: 'Aquí no hay ninguna `T`. En la plantilla era `T const& x`, y no tienen por qué coincidir.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'huecos',
      hacia: 'nombre',
      explicacion: 'Dice que no se está declarando la plantilla otra vez.',
    },
    { tipo: 'describe', desde: 'para', hacia: 'nombre', explicacion: 'Dice para qué argumento.' },
    { tipo: 'necesita', desde: 'para', hacia: 'nombre', explicacion: 'Es un argumento de esa plantilla.' },
    { tipo: 'controla', desde: 'para', hacia: 'cuerpo', explicacion: 'Este cuerpo es solo para ese tipo.' },
    { tipo: 'describe', desde: 'cuerpo/parametro', hacia: 'cuerpo', explicacion: 'Dice qué recibe `de`.' },
  ],
  recorridos: [
    {
      id: 'al-leerla',
      titulo: 'Cómo se lee',
      pasos: [
        { pieza: 'huecos', texto: 'No queda ningún hueco.' },
        { pieza: 'nombre', texto: 'Es una versión de `Etiqueta`.' },
        { pieza: 'para', texto: 'La que se usará con `bool`.' },
        { pieza: 'cuerpo', texto: 'Y esto es todo lo que tiene.' },
      ],
    },
    {
      id: 'al-usarla',
      titulo: 'Cuando alguien escribe `Etiqueta<bool>`',
      pasos: [
        { pieza: 'nombre', texto: 'Se mira si hay versiones de la plantilla.' },
        { pieza: 'para', texto: 'Hay una para `bool`.' },
        { pieza: 'cuerpo', texto: 'Se usa esa, y no se fabrica ninguna.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§13.9.4, párrs. 1, 4 y 6' }],
};

export default diseccion;
