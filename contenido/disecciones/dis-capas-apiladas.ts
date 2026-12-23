import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GAMMA = '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop';

const texto = `std::unique_ptr<Salida> salida = std::make_unique<EnMemoria>(disco);
salida = std::make_unique<ConClave>(std::move(salida));
salida = std::make_unique<ConSuma>(std::move(salida));

salida->pon(7);
`;

const diseccion: Diseccion = {
  id: 'dis-capas-apiladas',
  titulo: 'Dos capas encima de un disco',
  pregunta: '¿Quién señala a quién cuando acaban las tres primeras líneas?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Se crea una salida que escribe en memoria. Se envuelve en una capa que cambia los bytes, y el resultado, en otra que los suma. Después se le da un byte a la de fuera.',
  tramos: {
    disco: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 69 }],
    'disco/tipo': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 23 }],
    clave: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 56 }],
    'clave/pedir': [{ linea: 2, columna: 10, lineaFinal: 2, columnaFinal: 36 }],
    'clave/mover': [{ linea: 2, columna: 37, lineaFinal: 2, columnaFinal: 54 }],
    'clave/variable': [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 7 }],
    suma: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 55 }],
    usar: [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 16 }],
    'usar/flecha': [{ linea: 5, columna: 7, lineaFinal: 5, columnaFinal: 12 }],
  },
  piezas: [
    {
      id: 'disco',
      padre: null,
      nombre: 'Lo que se envuelve',
      categoria: 'implementacion',
      queEs: 'Un objeto de 16 bytes. Lleva la dirección de su tabla y la del sitio donde escribe.',
      porQue: 'Es el único que sabe dónde acaban los bytes.',
      cifras: [
        { nombre: 'Dirección de la tabla', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'Dónde escribe', valor: '8 bytes', categoria: 'implementacion' },
      ],
      sinElla: 'Las capas no tendrían a quién pasarle nada.',
    },
    {
      id: 'disco/tipo',
      padre: 'disco',
      nombre: 'El tipo con el que se guarda',
      categoria: 'ilustracion',
      queEs: '`Salida`, la clase base. Es lo único que saben unas capas de otras.',
      porQue: 'Como todas son una `Salida`, cualquiera puede ir encima de cualquiera.',
      sinElla: 'Haría falta una clase para cada combinación de capas.',
    },
    {
      id: 'clave',
      padre: null,
      nombre: 'La primera capa',
      categoria: 'implementacion',
      queEs: 'Otro objeto de 16 bytes, con su tabla y la dirección del de dentro.',
      porQue: 'Cambia cada byte y se lo pasa al siguiente.',
      cifras: [
        { nombre: 'Dirección de la tabla', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'Dirección del siguiente', valor: '8 bytes', categoria: 'implementacion' },
      ],
      sinElla: 'Los bytes llegarían al disco tal como son.',
    },
    {
      id: 'clave/pedir',
      padre: 'clave',
      nombre: 'Una petición por capa',
      categoria: 'implementacion',
      queEs: 'Cada `make_unique` pide memoria.',
      porQue:
        'Las capas miden distinto y se eligen con el programa en marcha, así que cada una va en su sitio.',
      detalle: ['Tres capas son tres sitios distintos, que pueden caer lejos unos de otros.'],
      sinElla: 'No habría dónde poner la capa.',
    },
    {
      id: 'clave/mover',
      padre: 'clave',
      nombre: 'La de dentro cambia de dueño',
      categoria: 'implementacion',
      queEs: 'El puntero pasa de la variable a la capa nueva.',
      porQue: 'Desde aquí la capa es dueña de lo que envuelve, y al destruirse lo destruye.',
      detalle: ['El objeto de dentro no se mueve. Lo que cambia de sitio son los 8 bytes de su dirección.'],
      sinElla: 'Dos dueños liberarían el mismo objeto.',
    },
    {
      id: 'clave/variable',
      padre: 'clave',
      nombre: 'La misma variable',
      categoria: 'ilustracion',
      queEs: '`salida` pasa a señalar a la capa de fuera.',
      porQue: 'Quien la usa sigue escribiendo lo mismo.',
      sinElla: 'Habría que cambiar todos los sitios que guardan la partida.',
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'La segunda capa',
      categoria: 'implementacion',
      queEs: '24 bytes. Los 16 de cualquier capa y una cuenta de 4, con otros 4 de relleno.',
      porQue: 'Va por fuera de la clave, y por eso suma los bytes de antes de cambiarlos.',
      detalle: [
        'Con las dos líneas al revés sumaría los ya cambiados. El programa compila igual y la suma sale distinta.',
      ],
      cifras: [
        { nombre: 'Lo de cualquier capa', valor: '16 bytes', categoria: 'implementacion' },
        { nombre: 'La suma', valor: '4 bytes', categoria: 'implementacion' },
        { nombre: 'Relleno', valor: '4 bytes', categoria: 'implementacion' },
      ],
      sinElla: 'No se sabría si el archivo se ha estropeado.',
    },
    {
      id: 'usar',
      padre: null,
      nombre: 'Un byte',
      categoria: 'ilustracion',
      queEs: 'Se llama a la de fuera y no se sabe cuántas hay.',
      porQue: 'El byte atraviesa todas las capas, de fuera adentro.',
      sinElla: 'Las capas estarían hechas y no pasaría nada por ellas.',
    },
    {
      id: 'usar/flecha',
      padre: 'usar',
      nombre: 'Un salto por capa',
      categoria: 'implementacion',
      queEs:
        'Se lee la dirección del objeto, la de su tabla y la de la función, y se salta. Cada capa lo hace otra vez con la siguiente.',
      porQue: 'Ninguna sabe qué hay debajo hasta que mira.',
      detalle: [
        'La última instrucción de cada capa es un `jmp`. Como no le queda nada que hacer después, no espera a que la siguiente vuelva.',
      ],
      sinElla: 'El byte se quedaría en la primera.',
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'clave/mover',
      hacia: 'disco',
      explicacion: 'La capa guarda el puntero y es quien lo libera.',
    },
    { tipo: 'posee', desde: 'suma', hacia: 'clave', explicacion: 'Igual que la anterior con el disco.' },
    {
      tipo: 'describe',
      desde: 'disco/tipo',
      hacia: 'usar/flecha',
      explicacion: 'Dice en qué casilla de la tabla está `pon`.',
    },
    {
      tipo: 'precede',
      desde: 'clave',
      hacia: 'suma',
      explicacion: 'Se apilan en el orden contrario al que sigue el byte.',
    },
    { tipo: 'alimenta', desde: 'usar', hacia: 'suma', explicacion: 'Es la primera que lo recibe.' },
    { tipo: 'alimenta', desde: 'suma', hacia: 'clave', explicacion: 'Le pasa el byte sin tocarlo.' },
    { tipo: 'alimenta', desde: 'clave', hacia: 'disco', explicacion: 'Le pasa el byte cambiado.' },
    {
      tipo: 'necesita',
      desde: 'clave/pedir',
      hacia: 'clave/mover',
      explicacion: 'La capa se crea con la dirección de lo que va a envolver.',
    },
    {
      tipo: 'apunta',
      desde: 'clave/variable',
      hacia: 'suma',
      explicacion: 'Al final la variable señala a la última que se puso.',
    },
  ],
  recorridos: [
    {
      id: 'de-fuera-adentro',
      titulo: 'El camino de un byte',
      pasos: [
        { pieza: 'usar', texto: 'Se le da un 7 a la variable, que señala a la última capa que se puso.' },
        { pieza: 'suma', texto: 'Lo suma y se lo pasa a la siguiente.' },
        { pieza: 'clave', texto: 'Le cambia los bits y se lo pasa al disco.' },
        { pieza: 'disco', texto: 'Lo escribe. Ya no queda nadie a quien llamar.' },
      ],
    },
  ],
  fuentes: [{ recurso: GAMMA, lugar: '§3.3, p. 7' }],
};

export default diseccion;
