import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const TSAN = '06-2026-clang-thread-sanitizer';
const CPP = '07-spec-2026-wg21-cpp26-n5050';

const texto = `WARNING: ThreadSanitizer: data race
  Read of size 4 by main thread:
    #7 main mensaje.cpp:21
  Previous write of size 4 by thread T1:
    #0 operator() mensaje.cpp:17
  Location is global 'dato' of size 4
`;

const diseccion: Diseccion = {
  id: 'dis-aviso-de-tsan',
  titulo: 'Un aviso de ThreadSanitizer',
  pregunta: '¿Qué dice cada línea, y dónde hay que ir a arreglarlo?',
  gramatica: 'texto',
  texto,
  seLee:
    'Hay una carrera de datos. El hilo principal ha leído cuatro bytes en la línea 21, el hilo T1 los había escrito en la 17, y ninguno ocurre antes que el otro. Son los de la variable global `dato`.',
  fuentes: [
    { recurso: TSAN, lugar: 'Usage' },
    { recurso: CPP, lugar: '§6.10.2.2, párr. 17' },
  ],
  tramos: {
    aviso: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 36 }],
    'aviso/que': [{ linea: 1, columna: 27, lineaFinal: 1, columnaFinal: 36 }],
    uno: [
      { linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 33 },
      { linea: 3, columna: 5, lineaFinal: 3, columnaFinal: 27 },
    ],
    'uno/tamano': [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 17 }],
    'uno/linea': [{ linea: 3, columna: 13, lineaFinal: 3, columnaFinal: 27 }],
    otro: [
      { linea: 4, columna: 3, lineaFinal: 4, columnaFinal: 41 },
      { linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 33 },
    ],
    'otro/anterior': [{ linea: 4, columna: 3, lineaFinal: 4, columnaFinal: 11 }],
    'otro/hilo': [{ linea: 4, columna: 31, lineaFinal: 4, columnaFinal: 40 }],
    sitio: [{ linea: 6, columna: 3, lineaFinal: 6, columnaFinal: 38 }],
  },
  piezas: [
    {
      id: 'aviso',
      padre: null,
      nombre: 'El aviso',
      categoria: 'implementacion',
      queEs: 'La primera línea de cada carrera que encuentra.',
      porQue: 'El programa sigue ejecutándose, y puede haber más detrás.',
      cita: { recurso: TSAN, lugar: 'Usage' },
    },
    {
      id: 'aviso/que',
      padre: 'aviso',
      nombre: 'Carrera de datos',
      ingles: 'data race',
      categoria: 'norma',
      queEs:
        'Lo que ha encontrado. También sabe avisar de otras cosas, como cerrojos cogidos en dos órdenes.',
      porQue: 'Cada cosa se arregla de una manera. Aquí falta un orden entre dos accesos.',
      termino: 'carrera-de-datos',
      cita: { recurso: CPP, lugar: '§6.10.2.2, párr. 17' },
    },
    {
      id: 'uno',
      padre: null,
      nombre: 'El acceso que ha hecho saltar el aviso',
      categoria: 'implementacion',
      queEs: 'Una lectura del hilo principal, con las funciones por las que se ha llegado a ella.',
      porQue: 'En ese momento se compara con lo que se recuerda de los demás hilos.',
      sinElla: 'Se sabría que hay una carrera y no entre qué dos sitios.',
    },
    {
      id: 'uno/tamano',
      padre: 'uno',
      nombre: 'Cuántos bytes',
      categoria: 'implementacion',
      queEs: 'Cuatro, un `int` entero.',
      porQue: 'Si los dos accesos no tienen el mismo tamaño, suele ser que comparten la memoria sin saberlo.',
    },
    {
      id: 'uno/linea',
      padre: 'uno',
      nombre: 'Dónde está',
      categoria: 'implementacion',
      queEs: 'El archivo y la línea del código. Salen si se compila con `-g`.',
      porQue: 'La línea 21 es el `println`, que lee `dato`.',
      cita: { recurso: TSAN, lugar: 'Usage' },
    },
    {
      id: 'otro',
      padre: null,
      nombre: 'El otro acceso',
      categoria: 'implementacion',
      queEs: 'La escritura con la que choca.',
      porQue: 'Una carrera son siempre dos. Lo que hay que arreglar suele estar entre medias de los dos.',
      sinElla: 'Habría que buscar en todo el programa quién más toca `dato`.',
    },
    {
      id: 'otro/anterior',
      padre: 'otro',
      nombre: '«Anterior»',
      ingles: 'previous',
      categoria: 'implementacion',
      queEs: 'Fue antes en el tiempo, en esta ejecución.',
      porQue: 'No quiere decir que ocurra antes. Si ocurriera antes no habría aviso.',
      termino: 'ocurre-antes',
    },
    {
      id: 'otro/hilo',
      padre: 'otro',
      nombre: 'Qué hilo',
      categoria: 'implementacion',
      queEs: '`T1`, el primero que se ha creado. En el aviso entero dice además en qué línea.',
      porQue: 'Con muchos hilos iguales, saber cuál es ahorra tiempo.',
      sinElla: 'Se vería la línea y habría que adivinar quién pasaba por ella.',
      termino: 'hilo',
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'La variable',
      categoria: 'implementacion',
      queEs: 'La global `dato`. Si estuviera en el montón diría quién la pidió.',
      porQue: 'Aquí se ve que la carrera no está en el aviso, que es atómico, sino en el dato.',
      termino: 'posicion-de-memoria',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'aviso/que',
      hacia: 'otro/hilo',
      explicacion: 'Tienen que ser dos hilos. Uno solo no hace carreras consigo mismo.',
    },
    {
      tipo: 'compite',
      desde: 'uno',
      hacia: 'otro',
      explicacion: 'Tocan los mismos cuatro bytes, uno escribe, y no hay camino del uno al otro.',
    },
    {
      tipo: 'necesita',
      desde: 'aviso/que',
      hacia: 'otro',
      explicacion: 'Con un solo acceso no hay carrera. Por eso el aviso trae siempre dos.',
    },
    {
      tipo: 'equivale',
      desde: 'uno/tamano',
      hacia: 'sitio',
      explicacion: 'Los cuatro bytes son la variable entera.',
    },
    {
      tipo: 'apunta',
      desde: 'uno/linea',
      hacia: 'sitio',
      explicacion: 'En esa línea está el nombre de la variable.',
    },
    {
      tipo: 'necesita',
      desde: 'otro/anterior',
      hacia: 'uno',
      explicacion: 'Es anterior al acceso que ha hecho saltar el aviso.',
    },
    {
      tipo: 'precede',
      desde: 'aviso',
      hacia: 'uno',
      explicacion: 'Primero dice qué es y después con qué accesos.',
    },
  ],
  recorridos: [
    {
      id: 'del-aviso-al-arreglo',
      titulo: 'Del aviso al arreglo',
      pasos: [
        { pieza: 'sitio', texto: 'La variable es `dato`.' },
        { pieza: 'uno/linea', texto: 'Se lee en la línea 21, después de haber visto el aviso.' },
        { pieza: 'otro', texto: 'Se escribe en la 17, antes de levantarlo.' },
        {
          pieza: 'aviso/que',
          texto: 'Entre las dos está el aviso, que las tendría que ordenar. Es `relaxed`, y ese es el fallo.',
        },
      ],
    },
  ],
};

export default diseccion;
