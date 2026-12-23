import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const KAHAN = 'kahan-1997-ieee754-status';

const texto = `float uno = 1.0f;
auto bits = std::bit_cast<std::uint32_t>(uno);
// 0 01111111 00000000000000000000000
`;

const tramo = (linea: number, columna: number, columnaFinal: number) => ({
  linea,
  columna,
  lineaFinal: linea,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-bit-cast-de-float',
  titulo: 'Mirar un `float` como entero',
  pregunta: '¿Qué se conserva al pasar de `uno` a `bits`, y qué cambia?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Guarda el número 1 en un float. Copia sus 32 bits, tal como están, en un entero sin signo. Son un cero, siete unos precedidos de otro cero y veintitrés ceros.',
  tramos: {
    origen: [tramo(1, 1, 18)],
    'origen/tipo': [tramo(1, 1, 6)],
    'origen/nombre': [tramo(1, 7, 10)],
    'origen/uno': [tramo(1, 13, 17)],
    copia: [tramo(2, 1, 47)],
    'copia/auto': [tramo(2, 1, 5)],
    'copia/nombre': [tramo(2, 6, 10)],
    'copia/funcion': [tramo(2, 13, 26)],
    'copia/destino': [tramo(2, 26, 41)],
    'copia/dato': [tramo(2, 41, 46)],
    patron: [tramo(3, 1, 38)],
    'patron/signo': [tramo(3, 4, 5)],
    'patron/exponente': [tramo(3, 6, 14)],
    'patron/fraccion': [tramo(3, 15, 38)],
  },
  piezas: [
    {
      id: 'origen',
      padre: null,
      nombre: 'La variable de partida',
      categoria: 'norma',
      queEs: 'Un objeto de 4 bytes con el número 1 dentro.',
      porQue: 'Hace falta un valor del que se sepa qué bits tiene, para reconocerlos después.',
      sinElla: 'No habría bits que copiar.',
    },
    {
      id: 'origen/tipo',
      padre: 'origen',
      nombre: '`float`',
      ingles: 'single precision',
      categoria: 'implementacion',
      queEs: 'Coma flotante de 32 bits, con uno de signo, ocho de exponente y veintitrés de fracción.',
      porQue: 'Con este tipo, los 32 bits de abajo son el número 1.',
      detalle: [
        'La norma de C++ no fija el formato. En este ordenador es el binario de 32 bits del IEEE 754.',
      ],
      termino: 'tipo-fundamental',
      capitulo: 'coma-flotante',
      cita: { recurso: CPP23, lugar: '§6.8.2, párr. 12' },
    },
    {
      id: 'origen/nombre',
      padre: 'origen',
      nombre: '`uno`',
      categoria: 'norma',
      queEs: 'El nombre de la variable.',
      porQue: 'En la línea de abajo se la nombra otra vez para leerla. Ninguna de las dos líneas la cambia.',
    },
    {
      id: 'origen/uno',
      padre: 'origen',
      nombre: '`1.0f`',
      ingles: 'floating-point literal',
      categoria: 'norma',
      queEs: 'El número 1, escrito con el tipo `float`. La `f` es la que lo dice.',
      porQue: 'Sin la `f` sería un `double`, de 8 bytes, y se convertiría en `float` al guardarlo.',
      cita: { recurso: CPP23, lugar: '§5.13.4, párr. 1 y tabla 11' },
    },
    {
      id: 'copia',
      padre: null,
      nombre: 'La copia de los bits',
      categoria: 'norma',
      queEs: 'Crea un entero nuevo que tiene, uno por uno, los bits de `uno`.',
      porQue:
        'Es la manera de mirar la representación de un valor sin salirse de las reglas. Convertir un puntero y leer a través de él no lo es.',
      sinElla: 'Solo tendrías el 1, y no habría manera de ver con qué bits se guarda.',
      capitulo: 'tipo-efectivo-y-aliasing',
      cita: { recurso: CPP23, lugar: '§22.15.3, párr. 2' },
    },
    {
      id: 'copia/auto',
      padre: 'copia',
      nombre: '`auto`',
      ingles: 'placeholder type',
      categoria: 'norma',
      queEs: 'Deja que el compilador escriba el tipo de `bits`. Pone `std::uint32_t`.',
      porQue: 'El tipo ya está escrito a la derecha, entre los ángulos, y así no se repite.',
      capitulo: 'deduccion-con-auto',
    },
    {
      id: 'copia/nombre',
      padre: 'copia',
      nombre: '`bits`',
      categoria: 'norma',
      queEs: 'Un entero que vale 1 065 353 216.',
      porQue: 'Es otro objeto, con sus propios 4 bytes. Cambiarlo no cambia `uno`.',
    },
    {
      id: 'copia/funcion',
      padre: 'copia',
      nombre: '`std::bit_cast`',
      categoria: 'norma',
      queEs: 'Una función de `<bit>` que devuelve un valor de otro tipo con los mismos bits.',
      porQue: 'Se añadió en C++20. Antes había que copiar con `memcpy` a una variable ya creada.',
      detalle: [
        '`static_cast` haría otra cosa. Buscaría el entero que es el mismo número y daría 1, con unos bits distintos.',
      ],
      hito: 'ms-2020-cpp20-concepts-ranges-bitcast',
      cita: { recurso: CPP23, lugar: '§22.15.3' },
    },
    {
      id: 'copia/destino',
      padre: 'copia',
      nombre: 'El tipo que se quiere',
      ingles: 'template argument',
      categoria: 'norma',
      queEs: 'Con qué tipo se van a leer los bits. Es un entero sin signo de 32 bits.',
      porQue:
        'La función no lo puede adivinar. De los mismos bits salen números distintos según lo que se ponga aquí.',
      sinElla: 'No compila, porque falta decir qué se quiere obtener.',
      detalle: ['Tiene que medir lo mismo que el de partida. Con `std::uint64_t` se rechaza al compilar.'],
      cita: { recurso: CPP23, lugar: '§22.15.3, párr. 1' },
    },
    {
      id: 'copia/dato',
      padre: 'copia',
      nombre: '`(uno)`',
      categoria: 'norma',
      queEs: 'El valor cuyos bits se copian.',
      porQue: 'Su tipo, `float`, lo saca el compilador de la variable. Por eso no hace falta escribirlo.',
      sinElla: 'La llamada no tendría de dónde copiar.',
    },
    {
      id: 'patron',
      padre: null,
      nombre: 'Los 32 bits',
      categoria: 'implementacion',
      queEs: 'Lo que hay en la memoria, en las dos variables. En hexadecimal, `0x3f800000`.',
      porQue:
        'Es lo único que tienen en común `uno` y `bits`. El número que sale depende del tipo con que se lea.',
      detalle: [
        'Está escrito como comentario, con un espacio entre los tres campos del `float`. Para el entero no hay campos y los 32 bits cuentan igual.',
      ],
      termino: 'representacion-de-objeto',
    },
    {
      id: 'patron/signo',
      padre: 'patron',
      nombre: 'El primer bit',
      ingles: 'sign bit',
      categoria: 'implementacion',
      queEs: 'Para el `float`, el signo. Con 0 es positivo.',
      porQue: 'Para el entero es el bit que más vale, 2³¹. Con el mismo 0, no suma nada.',
      detalle: ['Si fuera 1, el `float` valdría −1 y el entero, 3 212 836 864.'],
      cita: { recurso: KAHAN, lugar: 'p. 3' },
    },
    {
      id: 'patron/exponente',
      padre: 'patron',
      nombre: 'Los ocho siguientes',
      ingles: 'biased exponent',
      categoria: 'implementacion',
      queEs:
        'Para el `float`, el exponente. Es un 127, y restándole 127 queda 0, así que el número es 1 por 2⁰.',
      porQue: 'Para el entero son siete unos que valen de 2²³ a 2²⁹. Sumados dan 1 065 353 216.',
      cita: { recurso: KAHAN, lugar: 'p. 3' },
    },
    {
      id: 'patron/fraccion',
      padre: 'patron',
      nombre: 'Los 23 del final',
      ingles: 'fraction',
      categoria: 'implementacion',
      queEs: 'Para el `float`, lo que hay detrás de la coma. Todo ceros, así que es un 1 justo.',
      porQue: 'Para el entero son los 23 bits que menos valen, y no suman nada.',
      cita: { recurso: KAHAN, lugar: 'p. 3' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'origen/uno',
      hacia: 'origen/nombre',
      explicacion: 'El 1 se guarda en la variable al crearla.',
    },
    {
      tipo: 'describe',
      desde: 'origen/tipo',
      hacia: 'patron',
      explicacion: 'Leídos con `float`, estos bits son un 1.',
    },
    {
      tipo: 'describe',
      desde: 'origen/tipo',
      hacia: 'patron/signo',
      explicacion: 'Es el formato del `float` el que reserva este bit para el signo.',
    },
    {
      tipo: 'describe',
      desde: 'origen/tipo',
      hacia: 'patron/exponente',
      explicacion:
        'El formato del `float` dice que estos ocho bits son un exponente al que hay que restar 127.',
    },
    {
      tipo: 'describe',
      desde: 'origen/tipo',
      hacia: 'patron/fraccion',
      explicacion: 'En el formato del `float`, estos bits van detrás de un «1,» que no se guarda.',
    },
    {
      tipo: 'describe',
      desde: 'copia/destino',
      hacia: 'patron',
      explicacion: 'Leídos con `std::uint32_t`, los mismos bits son 1 065 353 216.',
    },
    {
      tipo: 'alimenta',
      desde: 'origen/nombre',
      hacia: 'copia/dato',
      explicacion: 'Lo que se pasa a la función es el valor de esta variable.',
    },
    {
      tipo: 'alimenta',
      desde: 'copia/dato',
      hacia: 'copia/funcion',
      explicacion: 'La función recibe los 32 bits.',
    },
    {
      tipo: 'controla',
      desde: 'copia/destino',
      hacia: 'copia/funcion',
      explicacion: 'Dice de qué tipo tiene que ser lo que devuelve.',
    },
    {
      tipo: 'alimenta',
      desde: 'copia/funcion',
      hacia: 'copia/nombre',
      explicacion: 'El entero que devuelve se guarda aquí.',
    },
    {
      tipo: 'controla',
      desde: 'copia/destino',
      hacia: 'copia/auto',
      explicacion: 'El tipo escrito entre los ángulos es el que `auto` pone.',
    },
    {
      tipo: 'copia',
      desde: 'copia',
      hacia: 'origen',
      explicacion: 'Los 32 bits son iguales en las dos variables. Los números, no.',
    },
  ],
  recorridos: [
    {
      id: 'los-bits',
      titulo: 'Sigue a los 32 bits',
      pasos: [
        { pieza: 'origen/uno', texto: 'El 1 se escribe en la memoria con el formato de un `float`.' },
        { pieza: 'patron', texto: 'Quedan 32 bits. De aquí en adelante no cambia ninguno.' },
        { pieza: 'copia/funcion', texto: 'La función los copia sin mirar qué número eran.' },
        { pieza: 'copia/destino', texto: 'El tipo que se ha pedido dice cómo se leen ahora.' },
        { pieza: 'copia/nombre', texto: 'Con él, son 1 065 353 216.' },
      ],
    },
    {
      id: 'dos-lecturas',
      titulo: 'Lee el mismo bit de dos maneras',
      pasos: [
        { pieza: 'patron/signo', texto: 'Un 0. El `float` es positivo, y al entero no le suma nada.' },
        {
          pieza: 'patron/exponente',
          texto:
            'Un 127 para el `float`, que quiere decir «por 2⁰». Para el entero, siete unos en los lugares del 23 al 29.',
        },
        {
          pieza: 'patron/fraccion',
          texto: 'Ceros para los dos. El `float` es 1 y el entero ya tenía su número.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§6.8.2 y §22.15.3' },
    { recurso: KAHAN, lugar: 'p. 3' },
  ],
};

export default diseccion;
