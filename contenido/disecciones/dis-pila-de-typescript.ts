import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MANUAL = '08-guide-2026-typescript-handbook-generics';

const texto = `class Pila<T> {
    private datos: T[] = [];
    meter(x: T): void { this.datos.push(x); }
}
const notas = new Pila<number>();
notas.meter(7);
`;

const diseccion: Diseccion = {
  id: 'dis-pila-de-typescript',
  titulo: 'Lo que se queda y lo que se va',
  pregunta: '¿Qué partes de esta clase existen cuando el programa está en marcha?',
  gramatica: 'cpp',
  texto,
  seLee:
    'La clase, la lista y las llamadas pasan a JavaScript. Todo lo que va detrás de dos puntos o entre ángulos se quita.',
  tramos: {
    clase: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 11 }],
    parametro: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 14 }],
    privado: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 12 }],
    lista: [
      { linea: 2, columna: 13, lineaFinal: 2, columnaFinal: 18 },
      { linea: 2, columna: 24, lineaFinal: 2, columnaFinal: 29 },
    ],
    'tipo-lista': [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 23 }],
    metodo: [
      { linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 12 },
      { linea: 3, columna: 23, lineaFinal: 3, columnaFinal: 46 },
    ],
    argumento: [{ linea: 5, columna: 23, lineaFinal: 5, columnaFinal: 31 }],
    llamada: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 16 }],
  },
  piezas: [
    {
      id: 'clase',
      padre: null,
      nombre: '`class Pila`',
      categoria: 'norma',
      queEs: 'La clase.',
      porQue: 'JavaScript también tiene clases, y esta pasa tal cual.',
      sinElla: 'No se podría crear ninguna pila.',
    },
    {
      id: 'parametro',
      padre: null,
      nombre: '`<T>`',
      categoria: 'norma',
      queEs: 'El parámetro de tipo.',
      porQue: 'Une lo que se mete con lo que se guarda. Solo lo lee el compilador.',
      sinElla: 'Habría que escribir una clase para números y otra para textos.',
      detalle: ['En el archivo que sale no está.'],
      cita: { recurso: MANUAL, lugar: '«Generic Classes»' },
    },
    {
      id: 'privado',
      padre: null,
      nombre: '`private`',
      categoria: 'norma',
      queEs: 'Prohíbe usar `datos` desde fuera.',
      porQue: 'Lo vigila el compilador. En JavaScript, cualquiera puede entrar.',
      sinElla: 'El compilador dejaría escribir `notas.datos` en cualquier sitio.',
      detalle: ['Para que siga prohibido al ejecutar hay que llamarlo `#datos`, que es de JavaScript.'],
    },
    {
      id: 'lista',
      padre: null,
      nombre: '`datos = []`',
      categoria: 'norma',
      queEs: 'La lista, vacía.',
      porQue: 'Es lo único que ocupa memoria.',
      sinElla: 'No habría dónde guardar nada.',
    },
    {
      id: 'tipo-lista',
      padre: null,
      nombre: '`: T[]`',
      categoria: 'norma',
      queEs: 'Dice que en la lista solo hay cosas de tipo `T`.',
      porQue: 'Con esto se comprueba la línea 3.',
      sinElla: 'El compilador no sabría qué puede entrar en la lista.',
    },
    {
      id: 'metodo',
      padre: null,
      nombre: '`meter`',
      categoria: 'norma',
      queEs: 'Añade algo al final.',
      porQue: 'Se queda igual. No pregunta qué es `x`.',
      sinElla: 'No se podría meter nada.',
    },
    {
      id: 'argumento',
      padre: null,
      nombre: '`<number>`',
      categoria: 'norma',
      queEs: 'Para esta pila, `T` es `number`.',
      porQue: 'Hace que `notas.meter("nueve")` sea un error.',
      sinElla: 'El compilador pondría `unknown`, y entraría cualquier cosa.',
      detalle: ['También se quita. Al ejecutar, `notas` es una `Pila` y nada más.'],
    },
    {
      id: 'llamada',
      padre: null,
      nombre: 'La llamada',
      categoria: 'norma',
      queEs: 'Mete un 7.',
      porQue: 'Se comprobó antes, y ahora solo se ejecuta.',
    },
  ],
  relaciones: [
    { tipo: 'describe', desde: 'tipo-lista', hacia: 'lista', explicacion: 'Solo antes de ejecutar.' },
    { tipo: 'alimenta', desde: 'argumento', hacia: 'parametro', explicacion: 'Le da un tipo.' },
    { tipo: 'describe', desde: 'parametro', hacia: 'tipo-lista', explicacion: 'Es la `T` de la lista.' },
    { tipo: 'protege', desde: 'privado', hacia: 'lista', explicacion: 'Mientras se compila.' },
    { tipo: 'necesita', desde: 'metodo', hacia: 'lista', explicacion: 'Es donde mete.' },
    { tipo: 'necesita', desde: 'llamada', hacia: 'metodo', explicacion: 'Lo ejecuta.' },
    { tipo: 'necesita', desde: 'llamada', hacia: 'clase', explicacion: '`notas` es una de ellas.' },
  ],
  recorridos: [
    {
      id: 'al-compilar',
      titulo: 'Lo que mira el compilador',
      pasos: [
        { pieza: 'argumento', texto: '`T` es `number`.' },
        { pieza: 'parametro', texto: 'Vale para toda la clase.' },
        { pieza: 'tipo-lista', texto: 'La lista es de números.' },
        { pieza: 'llamada', texto: 'El 7 es un número, y pasa.' },
      ],
    },
    {
      id: 'al-ejecutar',
      titulo: 'Lo que queda después',
      pasos: [
        { pieza: 'clase', texto: 'La clase.' },
        { pieza: 'lista', texto: 'Una lista vacía, de lo que sea.' },
        { pieza: 'metodo', texto: 'El método, que ya no dice qué recibe.' },
        { pieza: 'llamada', texto: 'Y la llamada. Con un texto haría lo mismo.' },
      ],
    },
  ],
  fuentes: [{ recurso: MANUAL, lugar: '«Generic Classes»' }],
};

export default diseccion;
