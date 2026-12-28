import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `typedef int32_t fijo;
enum { FRACCION = 16 };

fijo por(fijo a, fijo b) {
    int64_t producto = (int64_t)a * b;
    return (fijo)(producto >> FRACCION);
}

fijo entre(fijo a, fijo b) {
    int64_t ancho = (int64_t)a * (1 << FRACCION);
    return (fijo)(ancho / b);
}
`;

const diseccion: Diseccion = {
  id: 'dis-producto-en-coma-fija',
  titulo: 'Multiplicar y dividir con una coma que no se mueve',
  pregunta: '¿Qué hay que hacer para que el resultado vuelva a tener la coma en su sitio?',
  gramatica: 'c',
  texto,
  seLee:
    'Un `fijo` es un entero de 32 bits con 16 de fracción. Para multiplicar dos, multiplícalos en 64 bits y corre el resultado 16 lugares a la derecha. Para dividirlos, ensancha el primero, multiplícalo por 65 536 y divídelo entre el segundo.',
  tramos: {
    tipo: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 22 }],
    'tipo/entero': [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 16 }],
    fraccion: [
      { linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 24 },
      { linea: 6, columna: 31, lineaFinal: 6, columnaFinal: 39 },
      { linea: 10, columna: 40, lineaFinal: 10, columnaFinal: 48 },
    ],
    por: [{ linea: 4, columna: 1, lineaFinal: 7, columnaFinal: 2 }],
    'por/producto': [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 39 }],
    'por/producto/ensanchar': [{ linea: 5, columna: 24, lineaFinal: 5, columnaFinal: 34 }],
    'por/volver': [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 41 }],
    'por/volver/correr': [{ linea: 6, columna: 19, lineaFinal: 6, columnaFinal: 39 }],
    'por/volver/estrechar': [{ linea: 6, columna: 12, lineaFinal: 6, columnaFinal: 18 }],
    entre: [{ linea: 9, columna: 1, lineaFinal: 12, columnaFinal: 2 }],
    'entre/ancho': [{ linea: 10, columna: 5, lineaFinal: 10, columnaFinal: 50 }],
    'entre/ancho/escala': [{ linea: 10, columna: 34, lineaFinal: 10, columnaFinal: 49 }],
    'entre/cociente': [{ linea: 11, columna: 5, lineaFinal: 11, columnaFinal: 30 }],
  },
  piezas: [
    {
      id: 'tipo',
      padre: null,
      nombre: 'El tipo `fijo`',
      categoria: 'ilustracion',
      queEs: 'Un nombre nuevo para un entero de 32 bits.',
      porQue: 'Quien lee el programa ve en qué unidades está cada número.',
      detalle: [
        'El compilador no distingue `fijo` de `int32_t`. Si sumas un número de píxeles sin convertir, no avisa nadie.',
        'En DOOM se llama `fixed_t` y es un `int`.',
      ],
      sinElla: 'Habría que acordarse de qué enteros llevan coma y cuáles no.',
      cita: { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'm_fixed.h' },
    },
    {
      id: 'tipo/entero',
      padre: 'tipo',
      nombre: '`int32_t`',
      categoria: 'norma',
      queEs: 'Un entero con signo de 32 bits exactos.',
      porQue: 'Los 16 de arriba son la parte entera y los 16 de abajo, la fracción.',
      sinElla: 'Con un `int` corriente, en un compilador de 16 bits no habría sitio para la parte entera.',
      cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.22.1.1' },
    },
    {
      id: 'fraccion',
      padre: null,
      nombre: '`FRACCION`',
      categoria: 'ilustracion',
      queEs: 'Cuántos bits quedan a la derecha de la coma.',
      porQue:
        'Está escrito una vez. Si se cambia por 8, el programa entero pasa a usar 24 bits de parte entera y pasos de 1/256.',
      sinElla: 'El 16 estaría repetido por el programa, y sería fácil cambiar uno y olvidar otro.',
    },
    {
      id: 'por',
      padre: null,
      nombre: 'Multiplicar',
      categoria: 'ilustracion',
      queEs: 'Multiplica dos números en coma fija.',
      porQue: 'La suma no necesita función. El producto sí, porque sale con el doble de bits de fracción.',
      casos: [
        {
          cuando: '1,5 por −0,25',
          pasa: '98 304 por −16 384 son −1 610 612 736. Al correrlo 16 lugares queda −24 576, que es −0,375.',
        },
        {
          cuando: '200 por 200',
          pasa: 'El resultado no cabe en los 16 bits de parte entera y sale −25 536.',
        },
      ],
      cita: { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'm_fixed.c, FixedMul' },
    },
    {
      id: 'por/producto',
      padre: 'por',
      nombre: 'El producto entero',
      categoria: 'norma',
      queEs: 'Los 64 bits que salen de multiplicar dos números de 32.',
      porQue:
        'Cada factor está multiplicado por 65 536, y el producto lo está dos veces. Tiene 32 bits de fracción.',
      sinElla: 'No habría nada que correr.',
    },
    {
      id: 'por/producto/ensanchar',
      padre: 'por/producto',
      nombre: '`(int64_t)a`',
      categoria: 'norma',
      queEs:
        'Pasa `a` a 64 bits antes de multiplicar. Al tener uno de los dos 64, el otro se convierte también.',
      porQue: 'C hace la cuenta en el tipo de los operandos, sin mirar dónde se va a guardar.',
      sinElla:
        'La multiplicación se haría en 32 bits y se desbordaría. Con números con signo, C no dice qué pasa entonces.',
      cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.1.8' },
    },
    {
      id: 'por/volver',
      padre: 'por',
      nombre: 'Volver a 32 bits',
      categoria: 'ilustracion',
      queEs: 'Recoloca la coma y se queda con los 32 bits del centro del producto.',
      porQue:
        'De los 64 bits sobran 16 por la derecha, que son fracción demasiado fina, y 16 por la izquierda, que solo repiten el signo si el resultado cabe.',
    },
    {
      id: 'por/volver/correr',
      padre: 'por/volver',
      nombre: 'Correr 16 lugares',
      categoria: 'implementacion',
      queEs: 'Divide entre 65 536 y tira los 16 bits de abajo.',
      porQue: 'Quita la segunda escala con la instrucción más barata que hay.',
      detalle: [
        'Con un número negativo, C deja que cada compilador decida qué entra por la izquierda. GCC y Clang copian el signo, y el resultado se redondea hacia abajo. −1/65 536 por 0,5 da −1/65 536 y no 0.',
      ],
      sinElla: 'El resultado sería 65 536 veces más grande.',
      cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.8' },
    },
    {
      id: 'por/volver/estrechar',
      padre: 'por/volver',
      nombre: '`(fijo)`',
      categoria: 'implementacion',
      queEs: 'Se queda con los 32 bits bajos.',
      porQue: 'El resultado tiene que ser otra vez un `fijo` para poder seguir operando con él.',
      casos: [
        {
          cuando: 'El resultado pasa de 32 767',
          pasa: 'Los bits de arriba se pierden sin avisar y el número da la vuelta, casi siempre con el signo cambiado.',
        },
      ],
      cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.1.3' },
    },
    {
      id: 'entre',
      padre: null,
      nombre: 'Dividir',
      categoria: 'ilustracion',
      queEs: 'Divide dos números en coma fija.',
      porQue:
        'Al dividir pasa lo contrario que al multiplicar. Las dos escalas se van, y hay que poner una antes.',
      casos: [
        { cuando: '100 entre 0,5', pasa: '6 553 600 por 65 536, entre 32 768, son 13 107 200, que es 200.' },
        {
          cuando: '`b` es 0',
          pasa: 'En un x86 la instrucción de dividir falla y el sistema mata el programa.',
        },
      ],
      cita: {
        recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
        lugar: 'cap. 52, «Three Keys to Realtime Animation Performance»',
      },
    },
    {
      id: 'entre/ancho',
      padre: 'entre',
      nombre: 'El dividendo ancho',
      categoria: 'ilustracion',
      queEs: '`a` con otros 16 bits de fracción a la derecha.',
      porQue: 'Si se dividiera sin más, el cociente sería un entero sin fracción.',
      sinElla: '100 entre 0,5 daría 200 pasos, que son 0,003.',
    },
    {
      id: 'entre/ancho/escala',
      padre: 'entre/ancho',
      nombre: '`1 << FRACCION`',
      categoria: 'norma',
      queEs: 'Es 65 536, escrito a partir de `FRACCION`.',
      porQue:
        'Se multiplica en lugar de correr `a` hacia la izquierda, porque en C correr hacia la izquierda un número negativo no está definido.',
      sinElla: 'No habría escala que poner.',
      cita: { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.8' },
    },
    {
      id: 'entre/cociente',
      padre: 'entre',
      nombre: 'El cociente',
      categoria: 'norma',
      queEs: 'Una división de enteros, 64 bits entre 32.',
      porQue:
        'Es lo que hace `IDIV` en un 386, con el dividendo repartido en dos registros. Tarda 43 ciclos, siempre los mismos.',
      detalle: [
        'La división de C redondea hacia el 0 y el desplazamiento de `por` hacia abajo. Las dos funciones no se equivocan hacia el mismo lado.',
      ],
      sinElla: 'No habría resultado.',
      cita: { recurso: 'intel-1986-80386-programmers-reference-manual', lugar: 'cap. 17, IDIV' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'tipo/entero',
      hacia: 'por/producto',
      explicacion: 'Los dos factores traen 32 bits cada uno, y el producto necesita 64.',
    },
    {
      tipo: 'controla',
      desde: 'fraccion',
      hacia: 'por/volver/correr',
      explicacion: 'Los bits que sobran por la derecha son tantos como bits de fracción tiene un factor.',
    },
    {
      tipo: 'controla',
      desde: 'fraccion',
      hacia: 'entre/ancho/escala',
      explicacion: 'Los bits que se añaden son los mismos que tira la multiplicación.',
    },
    {
      tipo: 'precede',
      desde: 'por/producto/ensanchar',
      hacia: 'por/volver/correr',
      explicacion:
        'Los bits altos tienen que existir antes de correr nada. Si se han perdido en la multiplicación, ya no vuelven.',
    },
    {
      tipo: 'alimenta',
      desde: 'por/volver/correr',
      hacia: 'por/volver/estrechar',
      explicacion: 'Entran 48 bits con sentido y salen 32.',
    },
    {
      tipo: 'alimenta',
      desde: 'entre/ancho',
      hacia: 'entre/cociente',
      explicacion: 'Trae una escala de más, y la división se lleva la que sobra.',
    },
  ],
  recorridos: [
    {
      id: 'uno-y-medio',
      titulo: '1,5 por −0,25',
      pasos: [
        { pieza: 'tipo', texto: '1,5 está guardado como 98 304 y −0,25 como −16 384.' },
        { pieza: 'por/producto/ensanchar', texto: 'El 98 304 pasa a 64 bits. Vale lo mismo.' },
        {
          pieza: 'por/producto',
          texto:
            'Multiplicados dan −1 610 612 736. Este cabía en 32 bits por poco, y con 2,25 ya no habría cabido.',
        },
        { pieza: 'por/volver/correr', texto: 'Entre 65 536 son −24 576 justos.' },
        { pieza: 'por/volver/estrechar', texto: 'Vuelve a 32 bits. −24 576 pasos son −0,375.' },
      ],
    },
    {
      id: 'cien-entre-medio',
      titulo: '100 entre 0,5',
      pasos: [
        { pieza: 'tipo', texto: '100 está guardado como 6 553 600 y 0,5 como 32 768.' },
        { pieza: 'entre/ancho', texto: 'Con otros 16 bits de fracción, el 100 pasa a ser 429 496 729 600.' },
        { pieza: 'entre/cociente', texto: 'Entre 32 768 salen 13 107 200, que son 200 unidades.' },
      ],
    },
  ],
  fuentes: [
    { recurso: 'id-software-1997-linuxdoom-1-10', lugar: 'm_fixed.h y m_fixed.c' },
    {
      recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
      lugar: 'cap. 52, «Three Keys to Realtime Animation Performance»',
    },
  ],
};

export default diseccion;
