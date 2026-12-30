import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ELF = '06-1998-elf64-object-file-format-v1-5';

const texto = `000001a8: 7b 00 00 00 12 00 02 00 00 00 00 00 00 00 00 00  {...............
000001b8: 61 00 00 00 00 00 00 00                          a.......
`;

/** El tramo que ocupan, en el volcado, los `cuantos` bytes que empiezan en `desde`. No cruza de línea. */
const bytes = (desde: number, cuantos: number) => {
  const linea = Math.floor(desde / 16) + 1;
  const columna = 11 + 3 * (desde % 16);
  return [{ linea, columna, lineaFinal: linea, columnaFinal: columna + 3 * cuantos - 1 }] as const;
};

const diseccion: Diseccion = {
  id: 'dis-entrada-de-un-simbolo',
  titulo: 'La entrada de `avanza` en la tabla de símbolos',
  pregunta: '¿Qué sabe el enlazador de `avanza`?',
  gramatica: 'txt',
  texto,
  seLee:
    'Soy un símbolo. Mi nombre empieza en la letra 123 de la lista de nombres. Soy una función y me puede usar cualquiera. Estoy en la sección 2, al principio del todo, y ocupo 97 bytes.',
  tramos: {
    nombre: bytes(0, 4),
    informacion: bytes(4, 1),
    'informacion/ligadura': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 24 }],
    'informacion/tipo': [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 25 }],
    visibilidad: bytes(5, 1),
    seccion: bytes(6, 2),
    valor: bytes(8, 8),
    tamano: bytes(16, 8),
  },
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: 'Dónde está el nombre',
      ingles: 'st_name',
      categoria: 'norma',
      queEs:
        '`7b`, 123. Es una posición dentro de `.strtab`, y desde ella se lee `avanza` hasta un byte a cero.',
      porQue: 'Cada nombre mide lo suyo. Fuera de la entrada, todas las entradas miden 24 bytes.',
      sinElla: 'La función seguiría ahí, sin que nadie pudiera pedirla.',
      cita: { recurso: ELF, lugar: '§6, p. 10' },
    },
    {
      id: 'informacion',
      padre: null,
      nombre: 'Dos datos en un byte',
      ingles: 'st_info',
      categoria: 'norma',
      queEs: '`12`. Cada cifra hexadecimal son cuatro bits, y cada una dice una cosa.',
      porQue: 'Hay pocos valores posibles para cada dato, y juntos caben en un byte.',
      cita: { recurso: ELF, lugar: '§6, p. 10' },
    },
    {
      id: 'informacion/ligadura',
      padre: 'informacion',
      nombre: 'La ligadura',
      ingles: 'binding',
      categoria: 'norma',
      queEs: '1, `GLOBAL`. Un 0 es `LOCAL` y un 2, `WEAK`.',
      porQue: 'Dice quién puede usar el nombre. Con un 0, solo este objeto.',
      sinElla: 'Dos funciones `static` de archivos distintos chocarían por llamarse igual.',
      termino: 'enlace',
      cita: { recurso: ELF, lugar: 'tabla 14, p. 10' },
    },
    {
      id: 'informacion/tipo',
      padre: 'informacion',
      nombre: 'La clase de cosa',
      ingles: 'type',
      categoria: 'norma',
      queEs: '2, `FUNC`. Un 1 es `OBJECT`, una variable.',
      porQue: 'El enlazador puede necesitar una parada para una función, y nunca para una variable.',
      detalle: ['No tiene que ver con los tipos de C. De los parámetros de `avanza` no se dice nada.'],
      cita: { recurso: ELF, lugar: 'tabla 15, p. 10' },
    },
    {
      id: 'visibilidad',
      padre: null,
      nombre: 'La visibilidad',
      ingles: 'st_other',
      categoria: 'norma',
      queEs: '0, la normal. Un 2 sería `HIDDEN`.',
      porQue: 'Dice si el nombre puede salir del programa o de la biblioteca en que acabe.',
      detalle: ['En la especificación de 1998 este byte estaba reservado y tenía que ser 0.'],
      cita: { recurso: '03-especificacion-2025-man-man5_elf', lugar: '«st_other»' },
    },
    {
      id: 'seccion',
      padre: null,
      nombre: 'En qué sección está',
      ingles: 'st_shndx',
      categoria: 'norma',
      queEs: '2, el número de `.text` en este archivo.',
      porQue: 'Un 0 aquí quiere decir que el nombre se usa y no está. Es lo que lleva `hypotf`.',
      sinElla: 'No se podría distinguir lo que el objeto ofrece de lo que pide.',
      termino: 'seccion',
      cita: { recurso: ELF, lugar: '§6, p. 10' },
    },
    {
      id: 'valor',
      padre: null,
      nombre: 'Dónde empieza',
      ingles: 'st_value',
      categoria: 'norma',
      queEs: '0, la distancia desde el principio de la sección. La de `rapidez` es `70`.',
      sinElla: 'Se sabría en qué sección está la función y no por qué byte empieza.',
      porQue: 'Todavía no hay direcciones. Cuando el enlazador coloque `.text`, sumará las dos cosas.',
      detalle: ['En un ejecutable, este campo ya es una dirección.'],
      cita: { recurso: ELF, lugar: '§6, p. 10' },
    },
    {
      id: 'tamano',
      padre: null,
      nombre: 'Cuánto ocupa',
      ingles: 'st_size',
      categoria: 'norma',
      queEs: '`61`, 97 bytes.',
      porQue: 'Las herramientas saben así dónde acaba una función y de quién es una dirección de en medio.',
      detalle: ['`rapidez` empieza 15 bytes después, porque se alinea a 16.'],
      cita: { recurso: ELF, lugar: '§6, p. 10' },
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'valor',
      hacia: 'seccion',
      explicacion: 'Una distancia no dice nada sin saber desde dónde se cuenta.',
    },
    {
      tipo: 'necesita',
      desde: 'tamano',
      hacia: 'valor',
      explicacion: 'Con el principio y lo que ocupa se sabe qué bytes son suyos.',
    },
    {
      tipo: 'controla',
      desde: 'informacion/ligadura',
      hacia: 'nombre',
      explicacion: 'Con un 1, el nombre vale para todos los objetos que se enlacen juntos.',
    },
    {
      tipo: 'controla',
      desde: 'visibilidad',
      hacia: 'informacion/ligadura',
      explicacion: 'La recorta. Un nombre global y oculto se usa en todo el programa y no sale de él.',
    },
    {
      tipo: 'describe',
      desde: 'informacion/tipo',
      hacia: 'valor',
      explicacion: 'Dice qué hay en ese sitio, si instrucciones o datos.',
    },
  ],
  recorridos: [
    {
      id: 'encontrar-avanza',
      titulo: 'Lo que hace quien busca `avanza`',
      pasos: [
        { pieza: 'nombre', texto: 'Va a la letra 123 de `.strtab` y lee «avanza».' },
        { pieza: 'informacion/ligadura', texto: 'Es global, así que puede usarla.' },
        { pieza: 'seccion', texto: 'Está aquí, en la sección 2.' },
        { pieza: 'valor', texto: 'Empieza en el primer byte de la sección.' },
        { pieza: 'tamano', texto: 'Y acaba 97 bytes después.' },
      ],
    },
  ],
  fuentes: [
    { recurso: ELF, lugar: '§6, p. 9 y 10' },
    { recurso: '03-especificacion-2025-man-man5_elf', lugar: '«String and symbol tables»' },
  ],
};

export default diseccion;
