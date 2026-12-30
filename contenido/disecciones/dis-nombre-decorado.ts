import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const ITANIUM = '06-2026-itanium-cxx-abi';

const texto = `_Z6maximoIiET_S0_S0_
`;

const diseccion: Diseccion = {
  id: 'dis-nombre-decorado',
  titulo: 'El nombre de una instancia, por dentro',
  pregunta: '¿Dónde pone que es la de `int`?',
  gramatica: 'txt',
  texto,
  seLee:
    'Función maximo, con el argumento de plantilla int; devuelve el primer parámetro de plantilla y recibe dos cosas del mismo tipo.',
  tramos: {
    marca: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 3 }],
    nombre: [{ linea: 1, columna: 3, lineaFinal: 1, columnaFinal: 10 }],
    argumentos: [{ linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 13 }],
    'argumentos/int': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 12 }],
    retorno: [{ linea: 1, columna: 13, lineaFinal: 1, columnaFinal: 15 }],
    parametros: [{ linea: 1, columna: 15, lineaFinal: 1, columnaFinal: 21 }],
  },
  piezas: [
    {
      id: 'marca',
      padre: null,
      nombre: '`_Z`',
      categoria: 'norma',
      queEs: 'Avisa de que lo que sigue es un nombre de C++.',
      porQue:
        'Un nombre que empieza por `_` y mayúscula está reservado, y nadie lo va a usar en un programa.',
      sinElla: 'No se distinguiría del nombre de una función de C.',
      cita: { recurso: ITANIUM, lugar: '§5.1.2' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: '`6maximo`',
      categoria: 'norma',
      queEs: 'El nombre, con el número de letras delante.',
      porQue: 'Así se sabe dónde acaba sin poner ningún separador.',
      sinElla: 'No se sabría qué función es.',
    },
    {
      id: 'argumentos',
      padre: null,
      nombre: '`I…E`',
      categoria: 'norma',
      queEs: 'Los argumentos de la plantilla.',
      porQue: '`I` abre y `E` cierra, como `<` y `>`.',
      sinElla: 'Sería una función corriente, y todas las instancias se llamarían igual.',
      termino: 'argumento-de-plantilla',
      cita: { recurso: ITANIUM, lugar: '§5.1.5.10' },
    },
    {
      id: 'argumentos/int',
      padre: 'argumentos',
      nombre: '`i`',
      categoria: 'norma',
      queEs: '`int`.',
      porQue:
        'Cada tipo del lenguaje tiene una letra. Es lo único que cambia entre `maximo<int>` y `maximo<double>`.',
      sinElla: 'No se sabría de qué tipo es la instancia.',
      cita: { recurso: ITANIUM, lugar: '§5.1.5.2' },
    },
    {
      id: 'retorno',
      padre: null,
      nombre: '`T_`',
      categoria: 'norma',
      queEs: 'Lo que devuelve, que es el primer parámetro de la plantilla.',
      porQue:
        'Guarda la firma como está escrita en la plantilla, con su `T`. En una función corriente lo que devuelve no aparece.',
      sinElla: 'Chocaría con la instancia de otra plantilla `maximo` que devolviera otra cosa.',
      cita: { recurso: ITANIUM, lugar: '§5.1.5.8' },
    },
    {
      id: 'parametros',
      padre: null,
      nombre: '`S0_S0_`',
      categoria: 'norma',
      queEs: 'Los dos parámetros, que son lo mismo que `T_`.',
      porQue: '`S0_` quiere decir «lo segundo que ya ha salido». Lo primero es `maximo` y lo segundo, `T_`.',
      sinElla: 'No se sabría qué recibe.',
      cita: { recurso: ITANIUM, lugar: '§5.1.10' },
    },
  ],
  relaciones: [
    { tipo: 'precede', desde: 'marca', hacia: 'nombre', explicacion: 'Va siempre delante.' },
    {
      tipo: 'describe',
      desde: 'argumentos',
      hacia: 'nombre',
      explicacion: 'Dice cuál de sus instancias es.',
    },
    { tipo: 'alimenta', desde: 'argumentos/int', hacia: 'argumentos', explicacion: 'Es el único que hay.' },
    { tipo: 'necesita', desde: 'retorno', hacia: 'argumentos/int', explicacion: '`T` es lo que haya aquí.' },
    { tipo: 'equivale', desde: 'parametros', hacia: 'retorno', explicacion: 'Es una abreviatura de `T_`.' },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Leerlo de izquierda a derecha',
      pasos: [
        { pieza: 'marca', texto: 'Es un nombre de C++.' },
        { pieza: 'nombre', texto: 'Seis letras, `maximo`.' },
        { pieza: 'argumentos', texto: 'Es una instancia de una plantilla.' },
        { pieza: 'argumentos/int', texto: 'La de `int`.' },
        { pieza: 'retorno', texto: 'Devuelve un `T`.' },
        { pieza: 'parametros', texto: 'Y recibe otros dos.' },
      ],
    },
  ],
  fuentes: [{ recurso: ITANIUM, lugar: '§5.1' }],
};

export default diseccion;
