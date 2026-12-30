import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PEP = '09-2001-pep-0255-simple-generators';
const CPYTHON = '09-2026-cpython-generators';

const texto = `def desde(n):
    while True:
        yield n
        n = n + 1

naturales = desde(1)
next(naturales)
next(naturales)
`;

const diseccion: Diseccion = {
  id: 'dis-un-generador',
  titulo: 'Una función que no acaba y no se queda colgada',
  pregunta: '¿Dónde está la función entre un `next` y el siguiente?',
  gramatica: 'python',
  texto,
  seLee:
    '`desde` entrega `n`, se para, y al seguir le suma 1 y vuelve a empezar. `naturales` es una de esas funciones, parada, y cada `next` la hace avanzar hasta la entrega siguiente.',
  tramos: {
    definicion: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 14 }],
    bucle: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 16 }],
    entrega: [{ linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 16 }],
    sigue: [{ linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 18 }],
    creado: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 21 }],
    primera: [{ linea: 7, columna: 1, lineaFinal: 7, columnaFinal: 16 }],
    segunda: [{ linea: 8, columna: 1, lineaFinal: 8, columnaFinal: 16 }],
  },
  piezas: [
    {
      id: 'definicion',
      padre: null,
      nombre: 'La función',
      categoria: 'norma',
      queEs: 'Se define como cualquier otra. Lo que la cambia es el `yield` de dentro.',
      porQue: 'Python lo ve al compilar, y desde entonces llamarla ya no ejecuta su cuerpo.',
      cita: { recurso: PEP, lugar: '«Specification: Yield»' },
    },
    {
      id: 'bucle',
      padre: null,
      nombre: 'Un bucle sin salida',
      categoria: 'ilustracion',
      queEs: 'Da vueltas siempre. Ninguna condición lo para.',
      porQue: 'Cuándo parar lo decide quien pide los números.',
      sinElla: 'Habría que decir aquí cuántos números hacen falta, y `desde` no lo sabe.',
    },
    {
      id: 'entrega',
      padre: null,
      nombre: '`yield n`',
      categoria: 'norma',
      queEs: 'Entrega `n` a quien ha pedido y deja la función parada en esta línea.',
      porQue: 'Las variables se quedan como están. Con `return` se perderían.',
      cita: { recurso: PEP, lugar: '«Specification: Yield»' },
    },
    {
      id: 'sigue',
      padre: null,
      nombre: 'Lo primero al volver',
      categoria: 'ilustracion',
      queEs: 'Esta línea no se ejecuta al entregar `n`. Se ejecuta cuando piden el siguiente.',
      porQue: 'Así que si nadie pide más, esta suma no se hace.',
    },
    {
      id: 'creado',
      padre: null,
      nombre: 'El generador',
      categoria: 'implementacion',
      queEs: 'Un objeto con el marco de la función dentro. Todavía no ha empezado.',
      porQue: 'El marco no está en la pila, y por eso puede esperar lo que haga falta.',
      cita: { recurso: CPYTHON, lugar: '«Generators»' },
    },
    {
      id: 'primera',
      padre: null,
      nombre: 'El primer `next`',
      categoria: 'ilustracion',
      queEs: 'Empieza la función y la lleva hasta el `yield`. Da 1.',
      porQue: 'Es lo que hace un `for` en cada vuelta.',
    },
    {
      id: 'segunda',
      padre: null,
      nombre: 'El segundo `next`',
      categoria: 'ilustracion',
      queEs: 'Sigue por donde iba, suma 1, da la vuelta y vuelve a pararse. Da 2.',
      porQue: '`n` seguía valiendo 1 porque nadie había tocado el marco.',
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'primera', hacia: 'creado', explicacion: 'Lo arranca.' },
    { tipo: 'controla', desde: 'segunda', hacia: 'creado', explicacion: 'Lo hace seguir.' },
    { tipo: 'alimenta', desde: 'entrega', hacia: 'primera', explicacion: 'Le da el 1.' },
    { tipo: 'alimenta', desde: 'entrega', hacia: 'segunda', explicacion: 'Le da el 2.' },
    { tipo: 'espera', desde: 'entrega', hacia: 'segunda', explicacion: 'No sigue hasta que le pidan.' },
    {
      tipo: 'precede',
      desde: 'entrega',
      hacia: 'sigue',
      explicacion: 'Entre las dos líneas puede pasar una hora.',
    },
    { tipo: 'precede', desde: 'bucle', hacia: 'entrega', explicacion: 'En cada vuelta hay una entrega.' },
    {
      tipo: 'describe',
      desde: 'definicion',
      hacia: 'creado',
      explicacion: 'Se pueden crear varios, y cada uno lleva su `n`.',
    },
  ],
  recorridos: [
    {
      id: 'dos-numeros',
      titulo: 'Dos números y nada más',
      pasos: [
        { pieza: 'creado', texto: 'Se crea el generador. No se ha ejecutado ninguna línea de `desde`.' },
        { pieza: 'primera', texto: 'Alguien pide un número.' },
        { pieza: 'entrega', texto: 'La función arranca, entra en el bucle, entrega el 1 y se para.' },
        { pieza: 'segunda', texto: 'Piden otro.' },
        { pieza: 'sigue', texto: 'Ahora sí se suma. `n` pasa a 2, y el bucle vuelve al `yield`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: PEP, lugar: '«Motivation» y «Specification: Yield»' },
    { recurso: CPYTHON, lugar: '«Generators»' },
  ],
};

export default diseccion;
