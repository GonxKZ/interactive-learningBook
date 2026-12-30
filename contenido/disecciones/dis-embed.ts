import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `static const unsigned char firma[] = {
#embed "datos.bin" limit(4)
};
`;

const diseccion: Diseccion = {
  id: 'dis-embed',
  titulo: 'Un archivo convertido en los valores de un array',
  pregunta: '¿Qué ve el compilador donde dice `#embed`?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Firma es un array constante de bytes. Su contenido son los cuatro primeros bytes del archivo datos.bin, y su tamaño lo cuenta el compilador.',
  tramos: {
    array: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 39 }],
    'array/tipo': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 27 }],
    'array/corchetes': [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 35 }],
    directiva: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 28 }],
    'directiva/embed': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 7 }],
    'directiva/archivo': [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 19 }],
    'directiva/limite': [{ linea: 2, columna: 20, lineaFinal: 2, columnaFinal: 28 }],
  },
  piezas: [
    {
      id: 'array',
      padre: null,
      nombre: 'El array',
      categoria: 'norma',
      queEs: 'Un array de bytes que no se puede modificar y que solo se ve en este archivo.',
      porQue:
        'Los datos de fuera tienen que acabar en algún objeto del programa, y un array de bytes admite cualquiera.',
    },
    {
      id: 'array/tipo',
      padre: 'array',
      nombre: '`unsigned char`',
      categoria: 'norma',
      queEs: 'El tipo de cada elemento, un byte sin signo.',
      porQue:
        'Los bytes de un archivo van de 0 a 255. Con `char`, en x86-64, los que pasan de 127 se verían como negativos.',
      detalle: [
        '`#embed` no obliga a usar este tipo. Con un array de `int`, cada byte del archivo ocuparía cuatro.',
      ],
    },
    {
      id: 'array/corchetes',
      padre: 'array',
      nombre: '`[]`',
      categoria: 'norma',
      queEs: 'Un tamaño sin escribir. El compilador cuenta los valores que hay entre las llaves.',
      porQue: 'Si cambia el archivo cambia el tamaño, y así no hay que tocar el programa.',
      sinElla: 'Habría que escribir un número y acordarse de cambiarlo con el archivo.',
      cita: { recurso: C23, lugar: '§6.7.11, párr. 23' },
    },
    {
      id: 'directiva',
      padre: null,
      nombre: 'La directiva',
      categoria: 'norma',
      queEs:
        'Una orden para el preprocesador. Esta línea entera se cambia por una lista de números separados por comas.',
      porQue: 'Antes había que convertir el archivo en texto con otro programa y pegar ese texto aquí.',
      detalle: ['Tiene que ir sola en su línea, como todas las que empiezan por `#`.'],
      cita: { recurso: C23, lugar: '§6.10.4.1, párr. 7' },
    },
    {
      id: 'directiva/embed',
      padre: 'directiva',
      nombre: '`#embed`',
      categoria: 'norma',
      queEs: 'Pide el contenido del archivo como números, sin mirar qué significan.',
      porQue: '`#include` también trae un archivo, pero lo lee como código de C.',
      cita: { recurso: C23, lugar: '§6.10.4.1' },
    },
    {
      id: 'directiva/archivo',
      padre: 'directiva',
      nombre: '`"datos.bin"`',
      categoria: 'norma',
      queEs: 'El archivo que se incrusta. Cada compilador decide en qué carpetas lo busca.',
      porQue: 'Con comillas, GCC y Clang miran primero en la carpeta del archivo que se está compilando.',
      detalle: ['Se lee al compilar. Si después cambias `datos.bin`, el programa ya hecho no se entera.'],
      cita: { recurso: C23, lugar: '§6.10.4.1, párr. 9' },
    },
    {
      id: 'directiva/limite',
      padre: 'directiva',
      nombre: '`limit(4)`',
      categoria: 'norma',
      queEs: 'Como mucho, cuatro bytes. Si el archivo es más corto, los que haya.',
      porQue:
        'A veces solo interesa la cabecera, y hay archivos que no se acaban nunca, como `/dev/urandom`.',
      sinElla: 'Entraría el archivo entero, que aquí son ocho bytes.',
      cita: { recurso: C23, lugar: '§6.10.4.2' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'directiva/limite',
      hacia: 'directiva/archivo',
      explicacion: 'Dice cuántos de sus bytes se usan.',
    },
    {
      tipo: 'controla',
      desde: 'directiva/embed',
      hacia: 'directiva/archivo',
      explicacion: 'Decide que se lea como bytes y no como código.',
    },
    {
      tipo: 'controla',
      desde: 'array/tipo',
      hacia: 'directiva',
      explicacion: 'Cada número de la lista se guarda en un elemento de este tipo.',
    },
    {
      tipo: 'alimenta',
      desde: 'directiva',
      hacia: 'array',
      explicacion: 'Deja entre las llaves los valores `65, 66, 67, 68`.',
    },
    {
      tipo: 'controla',
      desde: 'directiva/limite',
      hacia: 'array/corchetes',
      explicacion: 'El tamaño que se cuenta es 4 porque solo han entrado cuatro valores.',
    },
  ],
  recorridos: [
    {
      id: 'del-archivo-al-array',
      titulo: 'Del archivo al array',
      pasos: [
        { pieza: 'directiva/archivo', texto: 'El archivo guarda las ocho letras de `ABCDEFGH`.' },
        { pieza: 'directiva/limite', texto: 'Solo pasan las cuatro primeras.' },
        { pieza: 'directiva/embed', texto: 'El preprocesador las cambia por sus números, 65, 66, 67 y 68.' },
        { pieza: 'array/corchetes', texto: 'El compilador cuenta cuatro valores, y `sizeof firma` da 4.' },
      ],
    },
  ],
  fuentes: [{ recurso: C23, lugar: '§6.10.4 y §6.7.11' }],
};

export default diseccion;
