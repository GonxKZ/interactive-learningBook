import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GOLDBERG = 'goldberg-1991-floating-point';
const KAHAN = 'kahan-1997-ieee754-status';

const texto = `0 10000001 10100000000000000000000
+ 2^(129 − 127) × 1,101
`;

const diseccion: Diseccion = {
  id: 'dis-seis-y-medio',
  titulo: 'El 6,5 en 32 bits',
  pregunta: '¿Cómo sale 6,5 de estos ceros y unos?',
  gramatica: 'txt',
  texto,
  seLee:
    'Arriba, los 32 bits del número, del que más pesa al que menos. El primero es 0, así que el número es positivo. Los ocho siguientes son 129 y, quitando el sesgo de 127, el exponente es 2. La fracción empieza por 101. Abajo, lo que quieren decir esos bits: más, dos al cuadrado por 1,101 en binario, o sea, 4 por 1,625, que son 6,5.',
  tramos: {
    'los-bits': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 35 }],
    'los-bits/signo': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 2 }],
    'los-bits/exponente': [{ linea: 1, columna: 3, lineaFinal: 1, columnaFinal: 11 }],
    'los-bits/fraccion': [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 35 }],
    'los-bits/fraccion/medio': [{ linea: 1, columna: 12, lineaFinal: 1, columnaFinal: 13 }],
    'los-bits/fraccion/octavo': [{ linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 15 }],
    'el-valor': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 24 }],
    'el-valor/signo': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 2 }],
    'el-valor/ventana': [{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 16 }],
    'el-valor/ventana/sesgo': [{ linea: 2, columna: 12, lineaFinal: 2, columnaFinal: 15 }],
    'el-valor/bit-oculto': [{ linea: 2, columna: 19, lineaFinal: 2, columnaFinal: 20 }],
    'el-valor/cifras': [{ linea: 2, columna: 21, lineaFinal: 2, columnaFinal: 24 }],
  },
  piezas: [
    {
      id: 'los-bits',
      padre: null,
      nombre: 'Los 32 bits',
      categoria: 'norma',
      queEs: 'Lo que ocupa el número en la memoria, repartido en tres campos.',
      porQue:
        'El reparto es siempre el mismo, así que nadie tiene que guardar aparte dónde acaba un campo y empieza el siguiente.',
      cita: { recurso: KAHAN, lugar: '«Encodings», p. 3' },
    },
    {
      id: 'los-bits/signo',
      padre: 'los-bits',
      nombre: 'El signo',
      categoria: 'norma',
      queEs: 'Un bit que vale 0 si el número es positivo y 1 si es negativo.',
      porQue: 'Al ir aparte, cambiar de signo es cambiar un bit y los otros 31 se quedan como están.',
      detalle: ['También lo tiene el cero, y por eso hay dos ceros, el positivo y el negativo.'],
      cifras: [{ nombre: 'Tamaño', valor: '1 bit', categoria: 'norma' }],
    },
    {
      id: 'los-bits/exponente',
      padre: 'los-bits',
      nombre: 'El exponente',
      ingles: 'biased exponent',
      categoria: 'norma',
      queEs: 'Un entero de ocho bits, aquí 129, que dice en qué ventana está el número. Lleva 127 sumados.',
      porQue:
        'Con el sesgo sumado no hace falta un signo para los exponentes negativos, y al comparar dos números positivos como enteros sale el mismo orden.',
      sinElla:
        'Todos los números estarían en la misma ventana, de 1 a 2, y se perdería la coma que se mueve.',
      detalle: [
        'Los números normales usan del 1 al 254. El 0 es para el cero y los subnormales, y el 255, para los infinitos y los `NaN`.',
      ],
      cifras: [
        { nombre: 'Tamaño', valor: '8 bits', categoria: 'norma', matiz: 'en binary32' },
        { nombre: 'Tamaño en un `double`', valor: '11 bits', categoria: 'norma', matiz: 'en binary64' },
      ],
      termino: 'exponente-sesgado',
      cita: { recurso: GOLDBERG, lugar: '«Exponent», p. 194' },
    },
    {
      id: 'los-bits/fraccion',
      padre: 'los-bits',
      nombre: 'La fracción',
      ingles: 'fraction',
      categoria: 'norma',
      queEs: 'Las 23 cifras binarias que van detrás de la coma del significando.',
      porQue:
        'Dicen en qué punto de la ventana está el número. Con 23 bits, cada ventana se divide en 8 388 608 pasos iguales.',
      sinElla: 'Solo se podrían guardar potencias de dos.',
      detalle: [
        'Cada cifra vale la mitad que la anterior, empezando por un medio. Aquí hay un medio y un octavo, que suman 0,625.',
        'Los veinte ceros del final no sobran, porque el campo mide siempre lo mismo.',
      ],
      cifras: [
        { nombre: 'Tamaño', valor: '23 bits', categoria: 'norma', matiz: 'en binary32' },
        { nombre: 'Tamaño en un `double`', valor: '52 bits', categoria: 'norma', matiz: 'en binary64' },
      ],
    },
    {
      id: 'los-bits/fraccion/medio',
      padre: 'los-bits/fraccion',
      nombre: 'El primer 1 de la fracción',
      categoria: 'norma',
      queEs: 'La cifra de los medios. Aquí hay uno.',
      porQue: 'Detrás de la coma, cada sitio vale la mitad que el anterior, y el primero vale 1/2.',
    },
    {
      id: 'los-bits/fraccion/octavo',
      padre: 'los-bits/fraccion',
      nombre: 'El segundo 1 de la fracción',
      categoria: 'norma',
      queEs: 'La cifra de los octavos. La de los cuartos, en medio de las dos, es un 0.',
      porQue: '6,5 / 4 es 1,625, que es 1 + 1/2 + 1/8.',
    },
    {
      id: 'el-valor',
      padre: null,
      nombre: 'El valor',
      categoria: 'norma',
      queEs: 'La misma información escrita como una cuenta. Da 6,5.',
      porQue: 'Es lo que hace el procesador con los bits antes de operar con ellos.',
    },
    {
      id: 'el-valor/signo',
      padre: 'el-valor',
      nombre: 'Más',
      categoria: 'norma',
      queEs: 'El signo del número.',
      porQue: 'Sale del primer bit, que es un 0.',
    },
    {
      id: 'el-valor/ventana',
      padre: 'el-valor',
      nombre: 'La ventana',
      categoria: 'norma',
      queEs: 'La potencia de dos en la que empieza la ventana del número. Aquí es 2², que son 4.',
      porQue: 'Multiplicar por ella lleva la coma a su sitio, dos lugares a la derecha.',
      detalle: ['La ventana del 6,5 va de 4 a 8. La siguiente, de 8 a 16, mide el doble.'],
    },
    {
      id: 'el-valor/ventana/sesgo',
      padre: 'el-valor/ventana',
      nombre: 'El sesgo',
      ingles: 'bias',
      categoria: 'norma',
      queEs: 'La cantidad que se sumó al guardar el exponente y que hay que restar al leerlo.',
      porQue: 'Con él, los exponentes negativos se guardan como enteros positivos.',
      sinElla: 'El 6,5 se leería como 1,625 · 2¹²⁹, un número de cuarenta cifras.',
      cifras: [
        { nombre: 'En binary32', valor: '127', categoria: 'norma' },
        { nombre: 'En binary64', valor: '1023', categoria: 'norma' },
      ],
      termino: 'exponente-sesgado',
      cita: { recurso: GOLDBERG, lugar: '«Exponent», p. 194' },
    },
    {
      id: 'el-valor/bit-oculto',
      padre: 'el-valor',
      nombre: 'El bit oculto',
      ingles: 'hidden bit',
      categoria: 'norma',
      queEs: 'Un 1 delante de la coma que no está en los 32 bits. Lo pone quien lee el número.',
      porQue:
        'La primera cifra de un número normal es siempre un 1, porque si fuera un 0 se habría seguido moviendo la coma. Guardarlo gastaría un bit en decir algo que ya se sabe.',
      detalle: ['Cuando el campo del exponente vale 0, este 1 se cambia por un 0 y el número es subnormal.'],
      termino: 'significando',
      cita: { recurso: GOLDBERG, lugar: 'p. 191 y nota 1' },
    },
    {
      id: 'el-valor/cifras',
      padre: 'el-valor',
      nombre: 'Las cifras de detrás de la coma',
      categoria: 'norma',
      queEs: 'La fracción, sin los ceros del final.',
      porQue: 'Con el bit oculto delante forman el significando, 1,101 en binario y 1,625 en decimal.',
      termino: 'significando',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'los-bits/signo',
      hacia: 'el-valor/signo',
      explicacion: 'Un 0 se lee como más y un 1, como menos.',
    },
    {
      tipo: 'transforma',
      desde: 'los-bits/exponente',
      hacia: 'el-valor/ventana',
      explicacion: '10000001 en binario es 129, y 129 menos 127 es el exponente, 2.',
    },
    {
      tipo: 'transforma',
      desde: 'los-bits/fraccion',
      hacia: 'el-valor/cifras',
      explicacion: 'Las cifras pasan tal cual, detrás de la coma.',
    },
    {
      tipo: 'necesita',
      desde: 'el-valor/bit-oculto',
      hacia: 'los-bits/exponente',
      explicacion: 'Hay que mirar el exponente para saber si se pone el 1. Con el campo a cero no se pone.',
    },
    {
      tipo: 'alimenta',
      desde: 'los-bits/fraccion/medio',
      hacia: 'el-valor/cifras',
      explicacion: 'Aporta 0,5 al significando.',
    },
    {
      tipo: 'alimenta',
      desde: 'los-bits/fraccion/octavo',
      hacia: 'el-valor/cifras',
      explicacion: 'Aporta 0,125 al significando.',
    },
    {
      tipo: 'necesita',
      desde: 'el-valor/ventana',
      hacia: 'el-valor/ventana/sesgo',
      explicacion: 'Sin restarlo, los mismos bits querrían decir 2¹²⁹.',
    },
    {
      tipo: 'necesita',
      desde: 'el-valor/cifras',
      hacia: 'los-bits/fraccion',
      explicacion: 'Son sus mismos bits, leídos como medios, cuartos y octavos.',
    },
  ],
  recorridos: [
    {
      id: 'de-los-bits-al-numero',
      titulo: 'De los bits al 6,5',
      pasos: [
        { pieza: 'los-bits/signo', texto: 'El primer bit es 0. El número es positivo.' },
        {
          pieza: 'los-bits/exponente',
          texto: 'Los ocho siguientes, leídos como un entero sin signo, son 128 + 1, o sea 129.',
        },
        {
          pieza: 'el-valor/ventana/sesgo',
          texto: 'Se quitan los 127 que se sumaron al guardar. Quedan 2, y 2² es 4.',
        },
        { pieza: 'los-bits/fraccion', texto: 'La fracción es 101 y veinte ceros, un medio y un octavo.' },
        {
          pieza: 'el-valor/bit-oculto',
          texto: 'Como el campo del exponente no es cero, se pone un 1 delante. El significando es 1,625.',
        },
        { pieza: 'el-valor', texto: '4 por 1,625 son 6,5.' },
      ],
    },
  ],
  fuentes: [
    { recurso: KAHAN, lugar: '«Encodings», p. 3' },
    { recurso: GOLDBERG, lugar: 'p. 191 a 194' },
  ],
};

export default diseccion;
