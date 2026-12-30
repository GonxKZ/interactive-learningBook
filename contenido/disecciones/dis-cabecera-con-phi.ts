import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CYTRON = '06-1991-cytron-et-al-efficiently-computing-ssa';
const LIBRO_DE_SSA = '06-2015-rastello-et-al-static-single-assignment-book';

const texto = `para.1.mira:
  total.2 = phi entrada: total.1, si.1.fin: total.4
  i.cuenta.2 = phi entrada: i.cuenta.1, si.1.fin: i.cuenta.3
  %6 = menor_e i.cuenta.2, i.limite.1
  si %6, para.1.vuelta, para.1.fin
`;

const diseccion: Diseccion = {
  id: 'dis-cabecera-con-phi',
  titulo: 'La cabecera del bucle de `reparte`',
  pregunta: '¿De dónde sale `total.2` la primera vez que se llega aquí, y de dónde las demás?',
  gramatica: 'txt',
  texto,
  seLee:
    'Al llegar a la cabecera, total.2 vale lo que total.1 si se viene de la entrada, o lo que total.4 si se viene de acabar una vuelta, y con la cuenta pasa lo mismo. Si la cuenta es menor que el límite se da una vuelta más, y si no, se sale.',
  tramos: {
    etiqueta: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 13 }],
    total: [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 52 }],
    'total/nombre': [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 10 }],
    'total/phi': [{ linea: 2, columna: 13, lineaFinal: 2, columnaFinal: 16 }],
    'total/entrada': [{ linea: 2, columna: 17, lineaFinal: 2, columnaFinal: 33 }],
    'total/vuelta': [{ linea: 2, columna: 35, lineaFinal: 2, columnaFinal: 52 }],
    cuenta: [{ linea: 3, columna: 3, lineaFinal: 3, columnaFinal: 61 }],
    compara: [{ linea: 4, columna: 3, lineaFinal: 4, columnaFinal: 38 }],
    terminador: [{ linea: 5, columna: 3, lineaFinal: 5, columnaFinal: 35 }],
  },
  piezas: [
    {
      id: 'etiqueta',
      padre: null,
      nombre: 'El nombre del bloque',
      ingles: 'label',
      categoria: 'implementacion',
      queEs: 'Por él lo nombran los saltos de `entrada` y de `si.1.fin`.',
      porQue: 'Sin etiqueta no habría manera de volver aquí al acabar una vuelta.',
      sinElla: 'Ningún salto podría llegar a este bloque, y se tiraría al partir el programa.',
      termino: 'bloque-basico',
    },
    {
      id: 'total',
      padre: null,
      nombre: 'La φ de `total`',
      ingles: 'phi function',
      categoria: 'implementacion',
      queEs: 'Junta el 0 con el que empieza la función y lo que llevan sumado las vueltas anteriores.',
      porQue: '`total` se asigna antes del bucle y dentro, y aquí se encuentran las dos asignaciones.',
      termino: 'funcion-phi',
      detalle: ['Lleva una casilla por cada predecesor del bloque, ni una más ni una menos.'],
      cita: { recurso: CYTRON, lugar: 'p. 458' },
    },
    {
      id: 'total/nombre',
      padre: 'total',
      nombre: '`total.2`',
      categoria: 'implementacion',
      queEs: 'El nombre que tiene `total` desde aquí hasta que alguien la vuelva a asignar.',
      porQue: 'Esta línea es la única que lo asigna. Quien lo lea ya sabe dónde mirar.',
      detalle: [
        'Es también lo que devuelve la función, porque a `para.1.fin` se llega desde este bloque sin pasar por ninguna otra asignación de `total`.',
      ],
    },
    {
      id: 'total/phi',
      padre: 'total',
      nombre: '`phi`',
      categoria: 'implementacion',
      queEs: 'La instrucción que mira de qué bloque se viene y elige la casilla.',
      porQue: 'El valor depende del salto que se acaba de hacer, y ninguna cuenta con números sabe eso.',
      sinElla: 'Habría que asignar `total.2` en dos sitios, y la forma SSA no lo permite.',
    },
    {
      id: 'total/entrada',
      padre: 'total',
      nombre: 'La casilla de `entrada`',
      categoria: 'implementacion',
      queEs: 'Lo que se usa la primera vez que se llega, `total.1`, que es 0.',
      porQue: 'Antes de la primera vuelta no se ha sumado nada.',
    },
    {
      id: 'total/vuelta',
      padre: 'total',
      nombre: 'La casilla de `si.1.fin`',
      categoria: 'implementacion',
      queEs: 'Lo que se usa al volver de cada vuelta, `total.4`.',
      porQue: 'Es el valor de `total` al acabar la vuelta, se haya sumado algo en ella o no.',
      detalle: [
        '`total.4` se calcula más abajo en el texto. Aquí se puede leer porque, al volver de `si.1.fin`, ya tiene valor.',
      ],
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'La φ de la cuenta',
      categoria: 'implementacion',
      queEs: 'Lo mismo con el número de la vuelta, que empieza en 0 y al volver vale uno más.',
      porQue: 'La cuenta también se asigna antes del bucle y dentro.',
      sinElla:
        'La comparación leería siempre el 0 del principio, y la condición se cumpliría en todas las vueltas.',
      termino: 'funcion-phi',
      detalle: ['Las dos φ se leen a la vez. Da igual cuál esté escrita primero.'],
      cita: { recurso: LIBRO_DE_SSA, lugar: '§1.2, p. 8' },
    },
    {
      id: 'compara',
      padre: null,
      nombre: 'La primera instrucción corriente',
      categoria: 'implementacion',
      queEs: 'Mira si la cuenta es menor que el límite y deja la respuesta en `%6`.',
      porQue: 'De ella depende que haya otra vuelta.',
      sinElla: 'El terminador no tendría con qué decidir.',
      termino: 'registro-virtual',
    },
    {
      id: 'terminador',
      padre: null,
      nombre: 'El terminador',
      ingles: 'terminator',
      categoria: 'implementacion',
      queEs: 'Va a `para.1.vuelta` si `%6` es cierto, y a `para.1.fin` si no lo es.',
      porQue: 'Cada bloque acaba diciendo por dónde se sigue.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'total',
      hacia: 'etiqueta',
      explicacion: 'Las casillas son dos porque a esta etiqueta llegan dos saltos.',
    },
    {
      tipo: 'controla',
      desde: 'total/phi',
      hacia: 'total/nombre',
      explicacion: 'Decide cuál de los dos valores se queda.',
    },
    {
      tipo: 'alimenta',
      desde: 'total/entrada',
      hacia: 'total/nombre',
      explicacion: 'Una sola vez, al empezar el bucle.',
    },
    {
      tipo: 'alimenta',
      desde: 'total/vuelta',
      hacia: 'total/nombre',
      explicacion: 'Una vez por cada vuelta acabada.',
    },
    {
      tipo: 'precede',
      desde: 'total',
      hacia: 'compara',
      explicacion: 'Las φ se leen antes de ejecutar la primera instrucción corriente.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuenta',
      hacia: 'compara',
      explicacion: 'Se compara el valor recién elegido, `i.cuenta.2`.',
    },
    {
      tipo: 'necesita',
      desde: 'compara',
      hacia: 'cuenta',
      explicacion: 'Sin la φ, la cuenta tendría dos nombres y aquí no se sabría cuál leer.',
    },
    {
      tipo: 'necesita',
      desde: 'terminador',
      hacia: 'compara',
      explicacion: 'Salta según lo que haya en `%6`.',
    },
  ],
  recorridos: [
    {
      id: 'la-primera-vez',
      titulo: 'La primera vez que se llega',
      pasos: [
        { pieza: 'etiqueta', texto: '`entrada` acaba en `salta para.1.mira`.' },
        { pieza: 'total/entrada', texto: 'Como se viene de `entrada`, `total.2` toma el 0 de `total.1`.' },
        { pieza: 'cuenta', texto: 'A la vez, `i.cuenta.2` toma el 0 de `i.cuenta.1`.' },
        { pieza: 'compara', texto: 'Con `n` igual a 10, 0 es menor que 10 y `%6` es cierto.' },
        { pieza: 'terminador', texto: 'Se sigue en `para.1.vuelta`.' },
      ],
    },
    {
      id: 'al-volver',
      titulo: 'Al volver de la última vuelta',
      pasos: [
        { pieza: 'etiqueta', texto: 'Esta vez el salto viene de `si.1.fin`.' },
        { pieza: 'total/vuelta', texto: '`total.2` toma lo que valga `total.4`. Con `n` igual a 10, es 6.' },
        { pieza: 'cuenta', texto: '`i.cuenta.2` toma el 10 de `i.cuenta.3`.' },
        { pieza: 'compara', texto: '10 no es menor que 10.' },
        { pieza: 'terminador', texto: 'Se va a `para.1.fin`, que devuelve `total.2`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CYTRON, lugar: 'p. 458' },
    { recurso: LIBRO_DE_SSA, lugar: '§1.2, p. 8' },
  ],
};

export default diseccion;
