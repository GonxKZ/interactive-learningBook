import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const RITCHIE = '05-1993-ritchie-hopl2-development-of-c-language-pdf';

const diseccion: Diseccion = {
  id: 'dis-array-de-punteros-y-puntero-a-array',
  titulo: 'Los paréntesis que cambian lo que es',
  pregunta: '¿Cuál de los dos es un array y cuál es un puntero?',
  gramatica: 'c',
  texto: 'int *api[10], (*pai)[10];\n',
  seLee: '`api` es un array de diez punteros a entero. `pai` es un puntero a un array de diez enteros.',
  tramos: {
    int: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 4 }],
    'array-de-punteros': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 13 }],
    'array-de-punteros/asterisco': [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 6 }],
    'array-de-punteros/nombre': [{ linea: 1, columna: 6, lineaFinal: 1, columnaFinal: 9 }],
    'array-de-punteros/corchetes': [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 13 }],
    'puntero-a-array': [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 25 }],
    'puntero-a-array/parentesis': [
      { linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 16 },
      { linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 21 },
    ],
    'puntero-a-array/asterisco': [{ linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 17 }],
    'puntero-a-array/nombre': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 20 }],
    'puntero-a-array/corchetes': [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 25 }],
  },
  piezas: [
    {
      id: 'int',
      padre: null,
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Lo que sale al usar cualquiera de los dos nombres como está escrito aquí.',
      porQue:
        'Una declaración de C pone el tipo una vez y después imita cómo se usa cada nombre. Tanto `*api[3]` como `(*pai)[3]` son un `int`.',
      cita: { recurso: RITCHIE, lugar: 'pág. 7' },
    },
    {
      id: 'array-de-punteros',
      padre: null,
      nombre: '`*api[10]`',
      categoria: 'norma',
      queEs: 'Diez punteros seguidos, que en x86-64 ocupan 80 bytes.',
      porQue: 'Sirve para tener diez filas de largos distintos, cada una en su sitio, como las de `argv`.',
      detalle: [
        '`api + 1` avanza 8 bytes, lo que mide un puntero.',
        'Al declararlo se reserva sitio para los punteros. Los enteros a los que apunten tienen que existir en otra parte.',
      ],
    },
    {
      id: 'array-de-punteros/asterisco',
      padre: 'array-de-punteros',
      nombre: 'El asterisco de `api`',
      categoria: 'norma',
      queEs: 'Dice que cada elemento es un puntero.',
      porQue: 'Se lee en segundo lugar, porque los corchetes atan más fuerte que él.',
      cita: { recurso: C23, lugar: '§6.7.7.2, párr. 1' },
    },
    {
      id: 'array-de-punteros/nombre',
      padre: 'array-de-punteros',
      nombre: '`api`',
      categoria: 'norma',
      queEs: 'El nombre que se declara, y el sitio por donde se empieza a leer.',
      porQue:
        'Las letras se leen como las iniciales de *array of pointers to integers*, array de punteros a enteros.',
    },
    {
      id: 'array-de-punteros/corchetes',
      padre: 'array-de-punteros',
      nombre: 'Los corchetes de `api`',
      categoria: 'norma',
      queEs: 'Dicen que `api` es un array de diez elementos.',
      porQue: 'Están pegados al nombre sin nada en medio, y son lo primero que se le aplica.',
      cita: { recurso: C23, lugar: '§6.7.7.3, párr. 3' },
    },
    {
      id: 'puntero-a-array',
      padre: null,
      nombre: '`(*pai)[10]`',
      categoria: 'norma',
      queEs: 'Un solo puntero, que en x86-64 ocupa 8 bytes.',
      porQue:
        'Es el tipo de `&a` cuando `a` es un `int a[10]`, y también el de una matriz al pasarla a una función.',
      detalle: [
        '`pai + 1` avanza 40 bytes, lo que miden los diez enteros a los que apunta.',
        '`sizeof *pai` da 40, porque el número de elementos está en el tipo.',
      ],
    },
    {
      id: 'puntero-a-array/parentesis',
      padre: 'puntero-a-array',
      nombre: 'Los paréntesis',
      categoria: 'norma',
      queEs: 'Obligan a aplicar el asterisco antes que los corchetes.',
      porQue: 'Son los mismos que harían falta al usarlo, porque `*pai[3]` querría decir `*(pai[3])`.',
      sinElla: 'La declaración pasa a ser la de la izquierda, un array de diez punteros.',
    },
    {
      id: 'puntero-a-array/asterisco',
      padre: 'puntero-a-array',
      nombre: 'El asterisco de `pai`',
      categoria: 'norma',
      queEs: 'Dice que `pai` es un puntero.',
      porQue: 'Dentro de los paréntesis está solo con el nombre, así que es lo primero que se le aplica.',
      cita: { recurso: C23, lugar: '§6.7.7.2, párr. 1' },
    },
    {
      id: 'puntero-a-array/nombre',
      padre: 'puntero-a-array',
      nombre: '`pai`',
      categoria: 'norma',
      queEs: 'El nombre que se declara.',
      porQue: 'Son las iniciales de *pointer to array of integers*, puntero a array de enteros.',
    },
    {
      id: 'puntero-a-array/corchetes',
      padre: 'puntero-a-array',
      nombre: 'Los corchetes de `pai`',
      categoria: 'norma',
      queEs: 'Dicen que aquello a lo que apunta es un array de diez elementos.',
      porQue: 'Quedan fuera de los paréntesis, y por eso se aplican después del asterisco.',
      cita: { recurso: C23, lugar: '§6.7.7.3, párr. 3' },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'array-de-punteros/corchetes',
      hacia: 'array-de-punteros/asterisco',
      explicacion: 'Primero es un array, y luego se dice de qué, que es de punteros.',
    },
    {
      tipo: 'precede',
      desde: 'puntero-a-array/asterisco',
      hacia: 'puntero-a-array/corchetes',
      explicacion: 'Primero es un puntero, y luego se dice a qué, que es a un array de diez.',
    },
    {
      tipo: 'controla',
      desde: 'puntero-a-array/parentesis',
      hacia: 'puntero-a-array/asterisco',
      explicacion: 'Sin ellos, los corchetes se le adelantarían.',
    },
    {
      tipo: 'describe',
      desde: 'array-de-punteros/corchetes',
      hacia: 'array-de-punteros/nombre',
      explicacion: 'Lo convierten en un array.',
    },
    {
      tipo: 'describe',
      desde: 'puntero-a-array/asterisco',
      hacia: 'puntero-a-array/nombre',
      explicacion: 'Lo convierte en un puntero.',
    },
    {
      tipo: 'describe',
      desde: 'int',
      hacia: 'array-de-punteros',
      explicacion: 'Es lo que hay al final de cada uno de los diez punteros.',
    },
    {
      tipo: 'describe',
      desde: 'int',
      hacia: 'puntero-a-array',
      explicacion: 'Es de lo que está hecho el array al que apunta.',
    },
  ],
  recorridos: [
    {
      id: 'leer-desde-el-nombre',
      titulo: 'Leer desde el nombre hacia fuera',
      pasos: [
        { pieza: 'array-de-punteros/nombre', texto: 'Empieza por el nombre, `api`.' },
        {
          pieza: 'array-de-punteros/corchetes',
          texto: 'A su derecha hay corchetes, y ganan al asterisco. `api` es un array de diez…',
        },
        { pieza: 'array-de-punteros/asterisco', texto: '…punteros…' },
        { pieza: 'int', texto: '…a `int`.' },
        {
          pieza: 'puntero-a-array/nombre',
          texto:
            'Ahora `pai`. A su derecha hay un paréntesis que se cierra, así que no se puede salir todavía.',
        },
        {
          pieza: 'puntero-a-array/asterisco',
          texto: 'Dentro solo queda el asterisco. `pai` es un puntero a…',
        },
        { pieza: 'puntero-a-array/corchetes', texto: '…un array de diez…' },
        { pieza: 'int', texto: '…`int`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: RITCHIE, lugar: 'pág. 7' },
    { recurso: C23, lugar: '§6.7.7.2 y §6.7.7.3' },
  ],
};

export default diseccion;
