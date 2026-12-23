import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `auto mayor = []<typename T>(T a, T b) {
    return a < b ? b : a;
};
`;

const diseccion: Diseccion = {
  id: 'dis-lambda-con-plantilla',
  titulo: 'Una lambda que pide dos valores del mismo tipo',
  pregunta: '¿Qué cambia por poner `<typename T>`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Mayor es una lambda que no captura nada. Para cualquier tipo T, recibe dos valores de ese tipo y devuelve el mayor.',
  tramos: {
    captura: [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 16 }],
    plantilla: [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 28 }],
    parametros: [{ linea: 1, columna: 28, lineaFinal: 1, columnaFinal: 38 }],
    cuerpo: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 26 }],
    'punto-y-coma': [{ linea: 3, columna: 2, lineaFinal: 3, columnaFinal: 3 }],
  },
  piezas: [
    {
      id: 'captura',
      padre: null,
      nombre: '`[]`',
      categoria: 'norma',
      queEs: 'Las variables de fuera que se lleva. Ninguna.',
      porQue: 'Es lo primero que se escribe, y así se sabe que empieza una lambda.',
      termino: 'captura',
      cita: { recurso: CPP23, lugar: '§7.5.5.1' },
    },
    {
      id: 'plantilla',
      padre: null,
      nombre: '`<typename T>`',
      categoria: 'norma',
      queEs: 'Los parámetros de plantilla del `operator()`.',
      porQue: 'Da un nombre al tipo, y con él se puede pedir que los dos sean iguales.',
      sinElla: 'Con `auto a, auto b` cada uno tendría su tipo.',
      detalle: ['Se puede desde C++20.', 'No lleva la palabra `template`.'],
      termino: 'parametro-de-plantilla',
      cita: { recurso: CPP23, lugar: '§7.5.5.2, párr. 3' },
    },
    {
      id: 'parametros',
      padre: null,
      nombre: '`(T a, T b)`',
      categoria: 'norma',
      queEs: 'Los de la llamada.',
      porQue: '`mayor(1, 2.5)` no compila, porque de un argumento sale `int` y del otro `double`.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'El cuerpo',
      categoria: 'norma',
      queEs: 'Lo que se hace al llamarla.',
      porQue: 'El tipo que devuelve se deduce de aquí.',
      cita: { recurso: CPP23, lugar: '§7.5.5.1, párr. 5' },
    },
    {
      id: 'punto-y-coma',
      padre: null,
      nombre: '`;`',
      categoria: 'norma',
      queEs: 'Cierra la declaración de `mayor`.',
      porQue: 'Todo lo que hay desde `[]` es una expresión, el valor inicial de una variable.',
      sinElla: 'No compila.',
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'plantilla', hacia: 'parametros', explicacion: 'Los dos son del mismo `T`.' },
    { tipo: 'alimenta', desde: 'parametros', hacia: 'cuerpo', explicacion: 'Son lo que compara.' },
    {
      tipo: 'precede',
      desde: 'captura',
      hacia: 'plantilla',
      explicacion: 'Los corchetes van siempre primero.',
    },
    {
      tipo: 'precede',
      desde: 'cuerpo',
      hacia: 'punto-y-coma',
      explicacion: 'La expresión acaba en la llave.',
    },
  ],
  recorridos: [
    {
      id: 'una-llamada',
      titulo: '`mayor(3, 7)`',
      pasos: [
        { pieza: 'parametros', texto: 'Los dos argumentos son `int`.' },
        { pieza: 'plantilla', texto: '`T` es `int`, y sale un `operator()` para enteros.' },
        { pieza: 'cuerpo', texto: 'Devuelve 7.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§7.5.5' }],
};

export default diseccion;
