import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `std::vector<int (*)(double)> pasos;
`;

const diseccion: Diseccion = {
  id: 'dis-type-id-de-funcion',
  titulo: 'El sitio donde iría el nombre',
  pregunta: '¿Dónde está el hueco, y qué se lee desde él?',
  gramatica: 'cpp',
  texto,
  seLee: 'Pasos es un vector de punteros a funciones que reciben un double y devuelven un int.',
  tramos: {
    plantilla: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 13 }],
    tipo: [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 28 }],
    'tipo/base': [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 16 }],
    'tipo/hueco': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 20 }],
    'tipo/recibe': [{ linea: 1, columna: 20, lineaFinal: 1, columnaFinal: 28 }],
    nombre: [{ linea: 1, columna: 30, lineaFinal: 1, columnaFinal: 35 }],
  },
  piezas: [
    {
      id: 'plantilla',
      padre: null,
      nombre: '`std::vector<`',
      categoria: 'norma',
      queEs: 'Una plantilla que espera un tipo.',
      porQue: 'Entre los ángulos se dice de qué es el vector, y ahí no se declara nada.',
      sinElla: 'El tipo quedaría suelto, y no se puede escribir solo en una línea.',
      capitulo: 'plantillas-de-clase',
    },
    {
      id: 'tipo',
      padre: null,
      nombre: 'El tipo sin nombre',
      categoria: 'norma',
      queEs: 'Un puntero a una función que recibe un `double` y devuelve un `int`.',
      porQue: 'Es la declaración `int (*paso)(double)` sin la palabra `paso`.',
      sinElla: '`std::vector<>` no dice qué guarda.',
      termino: 'type-id',
      cita: { recurso: N4950, lugar: '§9.3.2, párr. 1' },
    },
    {
      id: 'tipo/base',
      padre: 'tipo',
      nombre: '`int`',
      categoria: 'norma',
      queEs: 'Lo que devuelven las funciones. Se lee el último.',
      porQue: 'Es el tipo base, igual que en una declaración.',
      termino: 'especificador-de-declaracion',
    },
    {
      id: 'tipo/hueco',
      padre: 'tipo',
      nombre: 'El hueco',
      categoria: 'norma',
      queEs: 'Detrás del asterisco y antes del paréntesis que cierra. Ahí iría el nombre.',
      porQue:
        'Solo hay un sitio donde quepa. Un nombre no puede ir delante de un asterisco ni detrás de unos parámetros.',
      sinElla: '`int (double)` es otro tipo, el de la función, y un vector no puede guardar funciones.',
      termino: 'declarador-abstracto',
      cita: { recurso: N4950, lugar: '§9.3.2, párr. 1' },
    },
    {
      id: 'tipo/recibe',
      padre: 'tipo',
      nombre: '`(double)`',
      categoria: 'norma',
      queEs: 'Los parámetros de esas funciones.',
      porQue: 'Está a la derecha del hueco, fuera del grupo.',
      sinElla: '`int (*)` es un puntero a `int`, con unos paréntesis que sobran.',
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`pasos`',
      categoria: 'norma',
      queEs: 'El nombre que se declara en esta línea. Es del vector.',
      porQue: 'El tipo de dentro no tiene nombre porque no hay ninguna variable de ese tipo.',
      termino: 'variable',
    },
  ],
  relaciones: [
    { tipo: 'necesita', desde: 'plantilla', hacia: 'tipo', explicacion: 'Hay que decirle de qué es.' },
    {
      tipo: 'precede',
      desde: 'tipo/hueco',
      hacia: 'tipo/recibe',
      explicacion: 'Al salir del grupo, la derecha.',
    },
    { tipo: 'precede', desde: 'tipo/recibe', hacia: 'tipo/base', explicacion: 'Y al final, el tipo base.' },
    { tipo: 'describe', desde: 'tipo', hacia: 'nombre', explicacion: 'Dice qué hay en cada casilla.' },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Leer el tipo de dentro',
      pasos: [
        { pieza: 'tipo/hueco', texto: 'Aquí iría el nombre. A su izquierda, un asterisco. Un puntero a…' },
        { pieza: 'tipo/recibe', texto: '…una función que recibe un `double` y devuelve…' },
        { pieza: 'tipo/base', texto: '…un `int`.' },
      ],
    },
  ],
  fuentes: [{ recurso: N4950, lugar: '§9.3.2' }],
};

export default diseccion;
