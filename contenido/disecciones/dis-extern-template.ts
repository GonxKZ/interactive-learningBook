import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `extern template int maximo<int>(int, int);

template int maximo<int>(int, int);
`;

const diseccion: Diseccion = {
  id: 'dis-extern-template',
  titulo: 'Una promesa y quien la cumple',
  pregunta: '¿Cuál de las dos líneas escribe la función?',
  gramatica: 'cpp',
  texto,
  seLee:
    'No escribas aquí maximo de int, que recibe dos int y devuelve un int, porque está en otra parte; la segunda línea, en un solo archivo, dice que se escriba ahí.',
  tramos: {
    promesa: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 43 }],
    'promesa/extern': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 7 }],
    orden: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 36 }],
    'orden/template': [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 9 }],
    'orden/argumento': [{ linea: 3, columna: 20, lineaFinal: 3, columnaFinal: 25 }],
    'orden/firma': [{ linea: 3, columna: 25, lineaFinal: 3, columnaFinal: 35 }],
  },
  piezas: [
    {
      id: 'promesa',
      padre: null,
      nombre: 'La línea de la cabecera',
      categoria: 'norma',
      queEs: 'Dice que esa instancia existe en otro objeto.',
      porQue: 'La leen todos los que incluyen la cabecera, y ninguno la escribe.',
      sinElla: 'Cada archivo escribiría la suya y el enlazador tiraría las repetidas.',
      cita: { recurso: N4950, lugar: '§13.9.3, párr. 2' },
    },
    {
      id: 'promesa/extern',
      padre: 'promesa',
      nombre: '`extern`',
      categoria: 'norma',
      queEs: 'Convierte la orden en una promesa.',
      porQue: 'Es la misma palabra que dice de una variable que está en otra parte.',
      sinElla: 'Todos los archivos escribirían la función a propósito.',
    },
    {
      id: 'orden',
      padre: null,
      nombre: 'La línea del `.cpp`',
      categoria: 'norma',
      queEs: 'Manda escribir la función aquí, la use alguien o no.',
      porQue: 'Va en un solo archivo de todo el programa.',
      sinElla: 'Nadie cumpliría la promesa, y fallaría el enlazador.',
      termino: 'instanciacion-explicita',
      cita: { recurso: N4950, lugar: '§13.9.3, párr. 13' },
    },
    {
      id: 'orden/template',
      padre: 'orden',
      nombre: '`template`, sin ángulos detrás',
      categoria: 'norma',
      queEs: 'Avisa de que se instancia una plantilla que ya existe.',
      porQue: 'No se declara ningún hueco nuevo, y por eso no hay `<` ni `>`.',
      sinElla: 'Quedaría `int maximo<int>(int, int);`, que no quiere decir nada.',
      detalle: ['Con `template <>` sería otra cosa, una versión escrita a mano para `int`.'],
    },
    {
      id: 'orden/argumento',
      padre: 'orden',
      nombre: '`<int>`',
      categoria: 'norma',
      queEs: 'El argumento de la plantilla.',
      porQue: 'Se puede callar, porque se deduce de los dos `int`.',
      termino: 'argumento-de-plantilla',
    },
    {
      id: 'orden/firma',
      padre: 'orden',
      nombre: '`(int, int)`',
      categoria: 'norma',
      queEs: 'Los parámetros, ya con el tipo puesto.',
      porQue: 'Con ellos el compilador sabe de qué plantilla se habla, si hay varias con el mismo nombre.',
      sinElla: 'No se sabría qué función escribir.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'promesa/extern',
      hacia: 'promesa',
      explicacion: 'Hace que no se escriba nada.',
    },
    { tipo: 'necesita', desde: 'promesa', hacia: 'orden', explicacion: 'Alguien tiene que cumplirla.' },
    { tipo: 'controla', desde: 'orden/template', hacia: 'orden', explicacion: 'Hace que se escriba.' },
    { tipo: 'describe', desde: 'orden/argumento', hacia: 'orden', explicacion: 'Dice para qué tipo.' },
    { tipo: 'describe', desde: 'orden/firma', hacia: 'orden', explicacion: 'Dice qué función es.' },
  ],
  recorridos: [
    {
      id: 'quien-escribe',
      titulo: 'De la cabecera al programa',
      pasos: [
        { pieza: 'promesa', texto: 'Diez archivos leen esto, y dejan apuntado que les falta `maximo<int>`.' },
        { pieza: 'promesa/extern', texto: 'Ninguno la escribe.' },
        { pieza: 'orden', texto: 'El undécimo lee además esta, y la escribe.' },
        {
          pieza: 'orden/argumento',
          texto: 'Solo la de `int`. La de `long` la sigue escribiendo quien la use.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§13.9.3' }],
};

export default diseccion;
