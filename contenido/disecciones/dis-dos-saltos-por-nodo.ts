import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GAMMA = '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop';

const texto = `void Binaria::acepta(Visitante& quien) const {
    quien.visita(*this);
}

Evalua evalua{variables};
nodo->acepta(evalua);
const double vale = evalua.valor;
`;

const diseccion: Diseccion = {
  id: 'dis-dos-saltos-por-nodo',
  titulo: 'Un nodo que recibe a una operación',
  pregunta: '¿Quién elige qué función se acaba ejecutando?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Una operación binaria recibe a un visitante y le dice que visite a una operación binaria. Se crea la operación de evaluar con los valores de las variables, se le da al nodo, y al terminar se recoge lo que ha calculado.',
  tramos: {
    operacion: [{ linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 26 }],
    'operacion/variables': [{ linea: 5, columna: 15, lineaFinal: 5, columnaFinal: 24 }],
    primero: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 22 }],
    'primero/flecha': [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 13 }],
    'primero/quien': [{ linea: 6, columna: 14, lineaFinal: 6, columnaFinal: 20 }],
    acepta: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 47 }],
    'acepta/segundo': [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 17 }],
    'acepta/esto': [{ linea: 2, columna: 18, lineaFinal: 2, columnaFinal: 23 }],
    valor: [{ linea: 7, columna: 21, lineaFinal: 7, columnaFinal: 33 }],
  },
  piezas: [
    {
      id: 'operacion',
      padre: null,
      nombre: 'La operación es un objeto',
      categoria: 'implementacion',
      queEs:
        'Lleva dentro lo que necesita para trabajar, que aquí son los valores de las variables, y el resultado.',
      porQue: 'Al ser un objeto se le puede dar a cualquier nodo sin que el nodo sepa qué va a hacer.',
      sinElla: 'Habría que escribir la cuenta dentro de cada clase de nodo.',
    },
    {
      id: 'operacion/variables',
      padre: 'operacion',
      nombre: 'Lo que la operación necesita',
      categoria: 'ilustracion',
      queEs: 'Entra una vez, al crearla.',
      porQue: 'Con una función virtual en cada nodo, habría que pasarlo en todas las llamadas.',
      sinElla: 'No se sabría cuánto vale `x`.',
    },
    {
      id: 'primero',
      padre: null,
      nombre: 'La primera elección',
      categoria: 'ilustracion',
      queEs: 'Se le pide al nodo que reciba a la operación.',
      porQue: 'De los dos objetos, este salto mira el de la izquierda.',
      sinElla: 'Nadie sabría de qué clase es el nodo.',
    },
    {
      id: 'primero/flecha',
      padre: 'primero',
      nombre: 'Elige por la clase del nodo',
      categoria: 'implementacion',
      queEs: 'Se lee la dirección de la tabla del nodo, luego la de su `acepta`, y se salta.',
      porQue: 'Si el nodo es una operación, se llega a `Binaria::acepta`. Si es un número, a la de `Numero`.',
      detalle: ['Es el primero de los dos saltos que se pagan en cada nodo.'],
      sinElla: 'Se acabaría siempre en la misma función.',
    },
    {
      id: 'primero/quien',
      padre: 'primero',
      nombre: 'Lo que se le pasa',
      categoria: 'ilustracion',
      queEs: 'Para el nodo es un `Visitante` cualquiera.',
      porQue: 'El nodo no sabe si van a evaluarlo o a escribirlo en pantalla.',
      sinElla: 'El nodo no tendría a quién llamar.',
    },
    {
      id: 'acepta',
      padre: null,
      nombre: 'La función del nodo',
      categoria: 'ilustracion',
      queEs: 'Está igual en las tres clases, letra por letra.',
      porQue:
        'No se puede escribir una sola vez en la clase de arriba, porque allí `*this` tendría otro tipo.',
      sinElla: 'El primer salto no llegaría a ningún sitio.',
    },
    {
      id: 'acepta/segundo',
      padre: 'acepta',
      nombre: 'La segunda elección',
      categoria: 'implementacion',
      queEs: 'Otra lectura de tabla y otro salto, ahora con la tabla de la operación.',
      porQue: 'Si es `Evalua` se calcula, y si es `Escribe` se escribe.',
      detalle: ['Es el segundo salto de cada nodo. Con una función virtual corriente había uno.'],
      sinElla: 'Se llegaría al nodo y no se haría nada con él.',
    },
    {
      id: 'acepta/esto',
      padre: 'acepta',
      nombre: 'El nodo, con su tipo de verdad',
      categoria: 'norma',
      queEs: 'Dentro de `Binaria`, `*this` es una `Binaria` y así consta al compilar.',
      porQue:
        'Hay tres funciones `visita`. Cuál de ellas se quiere se decide aquí, con el tipo, y no cuesta nada en marcha.',
      sinElla: 'No se distinguiría entre las tres `visita`.',
    },
    {
      id: 'valor',
      padre: null,
      nombre: 'El resultado se recoge al final',
      categoria: 'ilustracion',
      queEs: '`visita` no devuelve nada, y lo que se ha calculado está en la operación.',
      porQue: 'Si devolviera un `double`, la que escribe la expresión no podría usar la misma clase base.',
      sinElla: 'Se haría la cuenta y se perdería.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'operacion/variables',
      hacia: 'operacion',
      explicacion: 'Son los valores con los que va a calcular.',
    },
    {
      tipo: 'alimenta',
      desde: 'operacion',
      hacia: 'primero/quien',
      explicacion: 'Es el mismo objeto durante todo el árbol.',
    },
    {
      tipo: 'controla',
      desde: 'primero/flecha',
      hacia: 'acepta',
      explicacion: 'La tabla del nodo dice a cuál de las tres se llega.',
    },
    {
      tipo: 'precede',
      desde: 'primero/flecha',
      hacia: 'acepta/segundo',
      explicacion: 'Hasta que no se sabe la clase del nodo no se puede hacer la segunda.',
    },
    {
      tipo: 'controla',
      desde: 'acepta/esto',
      hacia: 'acepta/segundo',
      explicacion: 'Con su tipo, el compilador ya ha elegido la casilla de la tabla.',
    },
    {
      tipo: 'alimenta',
      desde: 'acepta/segundo',
      hacia: 'valor',
      explicacion: 'La operación escribe el resultado en sí misma.',
    },
  ],
  recorridos: [
    {
      id: 'dos-elecciones',
      titulo: 'Las dos elecciones',
      pasos: [
        { pieza: 'operacion', texto: 'Se prepara la operación, sin haber mirado todavía ningún nodo.' },
        { pieza: 'primero/flecha', texto: 'El nodo resulta ser una operación binaria. Primera elección.' },
        {
          pieza: 'acepta/esto',
          texto: 'Ya dentro de su función, el nodo sabe de qué clase es y lo dice con el tipo.',
        },
        { pieza: 'acepta/segundo', texto: 'El visitante resulta ser `Evalua`. Segunda elección.' },
        { pieza: 'valor', texto: 'De vuelta, el resultado está en la operación.' },
      ],
    },
  ],
  fuentes: [{ recurso: GAMMA, lugar: '«A Catalog Overview», p. 13' }],
};

export default diseccion;
