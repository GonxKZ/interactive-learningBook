import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const HOPL4 = '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020';

const texto = `template <typename T>
constexpr T pi = T(3.14159265358979323846L);

float vuelta = 2 * pi<float>;
`;

const diseccion: Diseccion = {
  id: 'dis-plantilla-de-variable',
  titulo: 'Una variable con un hueco',
  pregunta: '¿Cuántas variables hay aquí?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para cada tipo T hay una constante pi de tipo T, que vale el número escrito convertido a T; vuelta es un float que se inicia con dos veces la pi de float.',
  tramos: {
    hueco: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 22 }],
    constante: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 10 }],
    tipo: [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 12 }],
    nombre: [{ linea: 2, columna: 13, lineaFinal: 2, columnaFinal: 15 }],
    numero: [{ linea: 2, columna: 20, lineaFinal: 2, columnaFinal: 43 }],
    conversion: [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 20 }],
    uso: [{ linea: 4, columna: 20, lineaFinal: 4, columnaFinal: 29 }],
  },
  piezas: [
    {
      id: 'hueco',
      padre: null,
      nombre: '`template <typename T>`',
      categoria: 'norma',
      queEs: 'El hueco, igual que en una función o en una clase.',
      porQue: 'Aquí va delante de una variable, y eso se puede desde C++14.',
      sinElla: '`T` no significaría nada.',
      termino: 'plantilla-de-variable',
      cita: { recurso: N4950, lugar: '§13.1, párr. 1' },
    },
    {
      id: 'constante',
      padre: null,
      nombre: '`constexpr`',
      categoria: 'norma',
      queEs: 'El valor se calcula al compilar y ya no cambia.',
      porQue: 'Para un número como este no hay motivo para esperar a que el programa arranque.',
      sinElla: 'Serían variables corrientes, y cualquiera podría cambiarlas.',
      capitulo: 'evaluar-al-compilar',
    },
    {
      id: 'tipo',
      padre: null,
      nombre: 'La `T` de delante',
      categoria: 'norma',
      queEs: 'El tipo de la variable.',
      porQue: 'Con `pi<float>` es un `float`, y con `pi<double>`, un `double`.',
      sinElla: 'Todas serían del mismo tipo, y no haría falta la plantilla.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`pi`',
      categoria: 'norma',
      queEs: 'El nombre de la plantilla.',
      porQue: 'A secas no es ninguna variable. Hay que decir para qué tipo.',
    },
    {
      id: 'numero',
      padre: null,
      nombre: 'El número',
      categoria: 'norma',
      queEs: 'Un `long double`, por la `L` del final.',
      porQue: 'Es el tipo con más cifras de los tres. Así cada uno pierde solo las que no le caben.',
      sinElla: 'No habría nada que guardar.',
      detalle: ['Sin la `L` sería un `double`, y a un `long double` le faltarían cifras.'],
    },
    {
      id: 'conversion',
      padre: null,
      nombre: '`T(…)`',
      categoria: 'norma',
      queEs: 'Convierte el número al tipo de la variable.',
      porQue: 'Dice que perder cifras es a propósito.',
      sinElla: 'También compilaría, con una conversión que no se ve.',
      capitulo: 'conversiones',
    },
    {
      id: 'uso',
      padre: null,
      nombre: '`pi<float>`',
      categoria: 'norma',
      queEs: 'Una de las variables, la de `float`.',
      porQue: 'No hay paréntesis, porque no se llama a nadie. Es el nombre de una variable.',
      sinElla: 'Habría que elegir una precisión para todos.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'hueco', hacia: 'tipo', explicacion: 'Es la misma `T`.' },
    { tipo: 'alimenta', desde: 'hueco', hacia: 'conversion', explicacion: 'Es la misma `T`.' },
    { tipo: 'describe', desde: 'constante', hacia: 'nombre', explicacion: 'Ninguna de ellas cambia.' },
    { tipo: 'describe', desde: 'tipo', hacia: 'nombre', explicacion: 'Una por cada tipo.' },
    { tipo: 'necesita', desde: 'conversion', hacia: 'numero', explicacion: 'Es lo que convierte.' },
    { tipo: 'alimenta', desde: 'conversion', hacia: 'nombre', explicacion: 'Le da su valor.' },
    { tipo: 'necesita', desde: 'uso', hacia: 'hueco', explicacion: 'Pone `float` en él.' },
  ],
  recorridos: [
    {
      id: 'de-uno-a-otro',
      titulo: 'De las cifras a la variable',
      pasos: [
        { pieza: 'numero', texto: 'Está escrito una vez, con todas sus cifras.' },
        { pieza: 'uso', texto: 'Alguien pide la versión de `float`.' },
        { pieza: 'conversion', texto: 'El número se convierte y se queda en 3.1415927.' },
        {
          pieza: 'nombre',
          texto: 'Ya hay una variable `pi<float>`. La de `double` no existe hasta que alguien la pida.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: N4950, lugar: '§13.1' },
    { recurso: HOPL4, lugar: '§5.2, pág. 65' },
  ],
};

export default diseccion;
