import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `void (*signal(int sig, void (*func)(int)))(int);
`;

const diseccion: Diseccion = {
  id: 'dis-signal',
  titulo: 'La función que cambia quién atiende un aviso',
  pregunta: '¿Dónde están los parámetros de signal, y qué devuelve?',
  gramatica: 'c',
  texto,
  seLee:
    'Signal es una función que recibe un int y un puntero a una función de int que no devuelve nada, y devuelve otro puntero a una función de int que no devuelve nada.',
  tramos: {
    base: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 5 }],
    puntero: [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 8 }],
    nombre: [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 14 }],
    parametros: [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 42 }],
    'parametros/func': [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 41 }],
    recibe: [{ linea: 1, columna: 43, lineaFinal: 1, columnaFinal: 48 }],
  },
  piezas: [
    {
      id: 'base',
      padre: null,
      nombre: 'El primer `void`',
      categoria: 'norma',
      queEs: 'Lo que devuelve la función a la que señala lo devuelto.',
      porQue: 'Está en la punta izquierda y parece de `signal`. Es lo último que se lee.',
      sinElla: 'No se sabría qué devuelve el manejador.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'puntero',
      padre: null,
      nombre: 'El asterisco de fuera',
      categoria: 'norma',
      queEs: '`signal` devuelve un puntero.',
      porQue: 'Se lee después de los parámetros, que están a la derecha del nombre.',
      sinElla: '`signal` tendría que devolver una función, y no se puede.',
      termino: 'puntero-a-funcion',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`signal`',
      categoria: 'norma',
      queEs: 'Por aquí se empieza.',
      porQue: 'Hay dos nombres más, `sig` y `func`, pero están dentro de unos parámetros.',
      cita: { recurso: C23, lugar: '§7.14.1' },
    },
    {
      id: 'parametros',
      padre: null,
      nombre: 'Los parámetros de `signal`',
      categoria: 'norma',
      queEs: 'Un número de señal y a quién hay que avisar.',
      porQue: 'Cada uno es una declaración completa, y se lee aparte con el mismo método.',
      sinElla: 'No se podría decir qué señal ni quién la atiende.',
    },
    {
      id: 'parametros/func',
      padre: 'parametros',
      nombre: '`func`',
      categoria: 'norma',
      queEs: 'Un puntero a una función que recibe un `int` y no devuelve nada.',
      porQue: 'Es del mismo tipo que lo que devuelve `signal`. Entra el nuevo y sale el que había.',
    },
    {
      id: 'recibe',
      padre: null,
      nombre: 'El último `(int)`',
      categoria: 'norma',
      queEs: 'Lo que recibe la función a la que señala lo devuelto.',
      porQue: 'Queda en la punta derecha, muy lejos del `void` y del asterisco que van con él.',
      sinElla: 'El puntero devuelto señalaría a un `void`, o sea, a cualquier cosa.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'parametros',
      hacia: 'puntero',
      explicacion: 'La derecha antes que la izquierda.',
    },
    {
      tipo: 'precede',
      desde: 'puntero',
      hacia: 'recibe',
      explicacion: 'Al salir de los paréntesis, la derecha otra vez.',
    },
    { tipo: 'precede', desde: 'recibe', hacia: 'base', explicacion: 'Y se acaba en la punta izquierda.' },
    {
      tipo: 'describe',
      desde: 'parametros',
      hacia: 'nombre',
      explicacion: 'Dicen que `signal` es una función.',
    },
    {
      tipo: 'equivale',
      desde: 'parametros/func',
      hacia: 'puntero',
      explicacion: 'Son del mismo tipo, el que recibe y el que devuelve.',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'La lectura entera',
      pasos: [
        { pieza: 'nombre', texto: '`signal` es…' },
        {
          pieza: 'parametros',
          texto: '…una función que recibe un `int` y un puntero a función, y devuelve…',
        },
        { pieza: 'puntero', texto: '…un puntero a…' },
        { pieza: 'recibe', texto: '…una función que recibe un `int` y devuelve…' },
        { pieza: 'base', texto: '…nada.' },
      ],
    },
    {
      id: 'por-dentro',
      titulo: 'El segundo parámetro, por su cuenta',
      pasos: [
        { pieza: 'parametros', texto: 'Dentro hay dos declaraciones, separadas por una coma.' },
        {
          pieza: 'parametros/func',
          texto: '`func` es un puntero a una función que recibe un `int` y no devuelve nada.',
        },
        { pieza: 'puntero', texto: 'Es lo mismo que sale por aquí.' },
      ],
    },
  ],
  fuentes: [{ recurso: C23, lugar: '§7.14.1 y §6.7.9, párr. 7' }],
};

export default diseccion;
