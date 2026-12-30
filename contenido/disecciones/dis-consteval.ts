import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `consteval int color(const char* texto);

int rojo = color("#d01c1c");
int fondo = color(leido);
`;

const diseccion: Diseccion = {
  id: 'dis-consteval',
  titulo: 'Un color que no puede esperar',
  pregunta: '¿Qué se comprueba, y cuándo?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Color es una función que solo se puede ejecutar al compilar. Rojo recibe el número que ya ha calculado el compilador. Fondo no compila, porque leido no se conoce hasta que alguien lo escribe.',
  tramos: {
    consteval: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 10 }],
    funcion: [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 39 }],
    buena: [{ linea: 3, columna: 12, lineaFinal: 3, columnaFinal: 28 }],
    rojo: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 9 }],
    mala: [{ linea: 4, columna: 13, lineaFinal: 4, columnaFinal: 25 }],
  },
  piezas: [
    {
      id: 'consteval',
      padre: null,
      nombre: '`consteval`',
      categoria: 'norma',
      queEs: 'Obliga a que todas las llamadas las haga el compilador.',
      porQue: 'Un color escrito en el programa se puede comprobar una vez, antes de repartirlo.',
      sinElla: 'Con `constexpr`, una errata en un color podría aparecer al ejecutar.',
      termino: 'funcion-inmediata',
      cita: { recurso: CPP23, lugar: '§9.2.6, párr. 2' },
    },
    {
      id: 'funcion',
      padre: null,
      nombre: 'La función',
      categoria: 'norma',
      queEs: 'Recibe un texto y devuelve un número. Por dentro es código corriente.',
      porQue: 'Va con sus bucles y sus condiciones, y si algo está mal lanza una excepción que nadie recoge.',
      detalle: ['No queda en el ejecutable.'],
      cita: { recurso: CPP23, lugar: '§7.7, párr. 5' },
    },
    {
      id: 'buena',
      padre: null,
      nombre: 'La llamada que vale',
      categoria: 'norma',
      queEs: 'El texto está escrito en el programa.',
      porQue: 'El compilador lo tiene todo para hacer la cuenta.',
      detalle: ['En el ejecutable queda solo el número.'],
      termino: 'expresion-constante',
      cita: { recurso: CPP23, lugar: '§7.7, párr. 15' },
    },
    {
      id: 'rojo',
      padre: null,
      nombre: '`rojo`',
      categoria: 'norma',
      queEs: 'Una variable corriente, que después puede cambiar.',
      porQue: 'Lo que se calcula al compilar es el valor con el que empieza.',
    },
    {
      id: 'mala',
      padre: null,
      nombre: 'La que no vale',
      categoria: 'norma',
      queEs: 'El texto llega de fuera.',
      porQue: 'Nadie sabe qué pondrá cuando se compila.',
      detalle: ["«call to consteval function 'color' is not a constant expression», dice Clang."],
      cita: { recurso: CPP23, lugar: '§7.7, párr. 15' },
    },
  ],
  relaciones: [
    { tipo: 'controla', desde: 'consteval', hacia: 'funcion', explicacion: 'Dice quién la puede ejecutar.' },
    { tipo: 'alimenta', desde: 'buena', hacia: 'rojo', explicacion: 'Le da un número ya hecho.' },
    {
      tipo: 'necesita',
      desde: 'buena',
      hacia: 'consteval',
      explicacion: 'Por esta palabra la hace el compilador aunque `rojo` no sea constante.',
    },
    {
      tipo: 'compite',
      desde: 'mala',
      hacia: 'buena',
      explicacion: 'Es la misma llamada con un dato que no se conoce.',
    },
  ],
  recorridos: [
    {
      id: 'una-errata',
      titulo: 'Qué pasa si el color tiene una errata',
      pasos: [
        { pieza: 'buena', texto: 'Alguien escribe `#d01c1g`.' },
        { pieza: 'consteval', texto: 'El compilador tiene que hacer la llamada ahora.' },
        { pieza: 'funcion', texto: 'La función llega a la `g`, ve que no es una cifra y lanza.' },
        { pieza: 'rojo', texto: 'No hay valor para `rojo`, así que el programa no compila.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§9.2.6 y §7.7' }],
};

export default diseccion;
