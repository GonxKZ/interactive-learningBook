import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `const uint64_t bits = reinterpret_cast<uint64_t>(p) | clase << 57;

const unsigned cual = unsigned(bits >> 57);
Humo* const otra = reinterpret_cast<Humo*>(bits & 0x01FFFFFFFFFFFFFF);
`;

const diseccion: Diseccion = {
  id: 'dis-puntero-con-su-clase',
  titulo: 'Meter la clase en el puntero, y sacarla',
  pregunta: '¿Qué hay en los 64 bits, y cómo se separa?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Los bits son la dirección vista como un número, con la clase escrita en los siete de arriba. La clase se saca bajándola 57 sitios. La dirección, dejando a cero esos siete.',
  tramos: {
    pone: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 66 }],
    'pone/numero': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 52 }],
    'pone/une': [{ linea: 1, columna: 53, lineaFinal: 1, columnaFinal: 54 }],
    'pone/sube': [{ linea: 1, columna: 55, lineaFinal: 1, columnaFinal: 66 }],
    saca: [{ linea: 3, columna: 23, lineaFinal: 3, columnaFinal: 43 }],
    'saca/baja': [{ linea: 3, columna: 32, lineaFinal: 3, columnaFinal: 42 }],
    quita: [{ linea: 4, columna: 20, lineaFinal: 4, columnaFinal: 70 }],
    'quita/mascara': [{ linea: 4, columna: 51, lineaFinal: 4, columnaFinal: 69 }],
  },
  piezas: [
    {
      id: 'pone',
      padre: null,
      nombre: 'Juntar las dos cosas',
      categoria: 'implementacion',
      queEs: 'Un número de 64 bits con la dirección abajo y la clase arriba.',
      porQue: 'Así un puntero de 8 bytes dice dónde está algo y qué es.',
      detalle: ['El humo es la clase 2. Una dirección como 0x7F3A10 se queda en 0x0400 0000 007F 3A10.'],
      sinElla: 'Habría que guardar la clase en el objeto o al lado del puntero.',
    },
    {
      id: 'pone/numero',
      padre: 'pone',
      nombre: 'La dirección, como número',
      categoria: 'implementacion',
      queEs: 'Los mismos 64 bits, con los que ya se puede hacer aritmética de enteros.',
      porQue: 'Con un puntero no se pueden mover ni juntar bits.',
      sinElla: 'No compilaría.',
    },
    {
      id: 'pone/une',
      padre: 'pone',
      nombre: 'Juntar bits',
      categoria: 'implementacion',
      queEs: 'Pone un 1 donde lo haya en cualquiera de los dos.',
      porQue: 'Los siete de arriba de la dirección están a cero, así que no se pisan.',
      sinElla: 'La clase o la dirección se perderían.',
    },
    {
      id: 'pone/sube',
      padre: 'pone',
      nombre: 'La clase, en su sitio',
      categoria: 'implementacion',
      queEs: 'Un número del 0 al 127 subido 57 sitios.',
      porQue: 'Las direcciones de los procesadores que más usan tienen 57 bits, del 0 al 56.',
      detalle: ['`clase` es de 64 bits. Con un `int`, subirlo 57 sería comportamiento indefinido.'],
      sinElla: 'Se sumaría a la dirección y señalaría a otra parte.',
    },
    {
      id: 'saca',
      padre: null,
      nombre: 'Preguntar qué es',
      categoria: 'implementacion',
      queEs: 'La clase, sin leer el objeto.',
      porQue: 'El `switch` elige con ella la función.',
      sinElla: 'Habría que ir a la memoria a preguntárselo al objeto.',
    },
    {
      id: 'saca/baja',
      padre: 'saca',
      nombre: 'Bajar los de arriba',
      categoria: 'implementacion',
      queEs: 'Los 57 de abajo se pierden, y los siete de arriba quedan en su lugar.',
      porQue: 'El número no tiene signo, así que por arriba entran ceros.',
      sinElla: 'Quedaría la clase con la dirección detrás.',
    },
    {
      id: 'quita',
      padre: null,
      nombre: 'Volver a tener una dirección',
      categoria: 'implementacion',
      queEs: 'Un puntero que ya se puede seguir.',
      porQue: 'Con la clase puesta no es una dirección válida.',
      sinElla: 'Al leer el objeto, el programa se caería.',
    },
    {
      id: 'quita/mascara',
      padre: 'quita',
      nombre: 'Un uno en los 57 de abajo',
      categoria: 'implementacion',
      queEs: 'El número que deja pasar la dirección y pone a cero lo demás.',
      porQue: '`&` deja un 1 solo donde lo haya en los dos.',
      sinElla: 'La clase se quedaría dentro del puntero.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'pone/sube',
      hacia: 'pone/une',
      explicacion: 'Le da la clase, ya en los siete bits de arriba.',
    },
    {
      tipo: 'alimenta',
      desde: 'pone/numero',
      hacia: 'pone/une',
      explicacion: 'Le da la dirección, que ocupa los 57 de abajo.',
    },
    {
      tipo: 'equivale',
      desde: 'saca/baja',
      hacia: 'pone/sube',
      explicacion: 'Baja los mismos 57 sitios que se subieron.',
    },
    {
      tipo: 'protege',
      desde: 'quita/mascara',
      hacia: 'quita',
      explicacion: 'Sin ella se seguiría una dirección con la clase dentro.',
    },
    {
      tipo: 'precede',
      desde: 'saca',
      hacia: 'quita',
      explicacion: 'Primero se mira la clase, y con ella se sabe a qué tipo convertir la dirección.',
    },
    {
      tipo: 'equivale',
      desde: 'quita',
      hacia: 'pone/numero',
      explicacion: 'Devuelve los bits que se metieron.',
    },
  ],
  recorridos: [
    {
      id: 'ida-y-vuelta',
      titulo: 'De un puntero a otro igual',
      pasos: [
        { pieza: 'pone/numero', texto: 'La dirección se mira como un número.' },
        { pieza: 'pone/sube', texto: 'La clase se sube hasta donde las direcciones no llegan.' },
        { pieza: 'pone/une', texto: 'Se juntan en los mismos 64 bits.' },
        { pieza: 'saca/baja', texto: 'Para saber qué es se baja lo de arriba.' },
        { pieza: 'quita/mascara', texto: 'Y para usarlo se borra.' },
      ],
    },
  ],
  fuentes: [{ recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_containers_memory', lugar: '§B.4.4' }],
};

export default diseccion;
