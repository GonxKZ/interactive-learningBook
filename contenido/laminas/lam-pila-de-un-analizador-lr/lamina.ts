import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const JOHNSON: Cita = { recurso: '06-1975-johnson-yacc-yet-another-compiler-compiler', lugar: '§4' };
const STANFORD: Cita = {
  recurso: '06-2012-stanford-cs143-10-bottom-up-parsing',
  lugar: 'pág. 2 a 6',
};

const entrada: readonly Pieza[] = [
  {
    id: 'entrada',
    padre: null,
    nombre: 'Lo que queda por leer',
    ingles: 'input',
    categoria: 'implementacion',
    queEs: 'Las fichas de `id + id * id`, de la que viene a la última.',
    porQue: 'Se gasta por la izquierda, una ficha cada vez que se desplaza.',
    termino: 'token',
  },
  {
    id: 'entrada/viene',
    padre: 'entrada',
    nombre: 'La ficha que viene',
    ingles: 'lookahead',
    categoria: 'implementacion',
    queEs: 'La única que se mira para decidir.',
    porQue:
      'Con `E + T` en la pila, un `*` quiere decir que hay que seguir y un `$`, que ya se puede reducir.',
    sinElla: 'En dos de los doce estados de esta gramática no se sabría qué hacer.',
    cita: STANFORD,
  },
  {
    id: 'entrada/final',
    padre: 'entrada',
    nombre: 'El `$`',
    ingles: 'end marker',
    categoria: 'implementacion',
    queEs: 'La marca del final del texto, que añade el analizador.',
    porQue: 'Así acabarse el texto es una ficha más, con su columna en la tabla.',
    sinElla: 'Habría que preguntar aparte si quedan fichas.',
  },
];

const pila: readonly Pieza[] = [
  {
    id: 'pila',
    padre: null,
    nombre: 'La pila',
    ingles: 'parse stack',
    categoria: 'implementacion',
    queEs: 'Lo que ya se ha leído, con los trozos acabados cambiados por su nombre.',
    porQue: 'Guarda las reglas que están a medias, unas encima de otras.',
    sinElla: 'Al acabar un paréntesis no se sabría qué se estaba leyendo antes de abrirlo.',
    detalle: ['Leída de abajo arriba y seguida de lo que queda, es siempre un paso de la derivación.'],
    cita: STANFORD,
  },
  {
    id: 'pila/simbolo',
    padre: 'pila',
    nombre: 'Un símbolo',
    ingles: 'grammar symbol',
    categoria: 'implementacion',
    queEs: 'Una ficha, como `id` o `+`, o el nombre de una regla, como `T`.',
    porQue: 'Se dibuja para poder seguirlo. El programa no lo necesita, porque está dicho en el estado.',
  },
  {
    id: 'pila/estado',
    padre: 'pila',
    nombre: 'El número de al lado',
    ingles: 'state',
    categoria: 'implementacion',
    queEs: 'El estado al que se pasó al poner ese símbolo.',
    porQue: 'Resume toda la pila que tiene debajo.',
    sinElla: 'Habría que volver a leer la pila desde el fondo en cada paso.',
    cita: JOHNSON,
  },
  {
    id: 'pila/fondo',
    padre: 'pila',
    nombre: 'El 0 del fondo',
    ingles: 'initial state',
    categoria: 'implementacion',
    queEs: 'El estado del principio, cuando no se ha leído nada.',
    porQue: 'Cuando se reduce y se queda la pila vacía, la tabla se mira desde él.',
    sinElla: 'La primera reducción no tendría fila en la que buscar.',
  },
  {
    id: 'pila/mango',
    padre: 'pila',
    nombre: 'El mango',
    ingles: 'handle',
    categoria: 'implementacion',
    queEs: 'El trozo de arriba que toca reducir. En la fila de `F 10` son la `T`, el `*` y la `F`.',
    porQue: 'Reducir cualquier otro llevaría a un sitio del que no se puede salir.',
    sinElla: 'No queda más que desplazar.',
    cita: STANFORD,
  },
];

const tabla: readonly Pieza[] = [
  {
    id: 'tabla',
    padre: null,
    nombre: 'La tabla',
    ingles: 'parsing table',
    categoria: 'implementacion',
    queEs: 'Doce filas, una por estado, y una columna por símbolo.',
    porQue: 'Es lo único que cambia de una gramática a otra. Se calcula una vez.',
    cita: STANFORD,
  },
  {
    id: 'tabla/accion',
    padre: 'tabla',
    nombre: 'Las casillas de las fichas',
    ingles: 'action table',
    categoria: 'implementacion',
    queEs: 'Dicen si hay que desplazar o reducir, y con qué número.',
    porQue: 'Se entra con el estado de arriba y la ficha que viene.',
    sinElla: 'No se sabría si el mango está ya entero.',
    detalle: ['Una casilla vacía es un error, y se descubre en ese momento.'],
    cita: STANFORD,
  },
  {
    id: 'tabla/ir',
    padre: 'tabla',
    nombre: 'Las casillas de los nombres',
    ingles: 'goto table',
    categoria: 'implementacion',
    queEs: 'Dicen a qué estado se pasa después de reducir.',
    porQue: 'Se entra con el estado que ha quedado arriba y el nombre de la regla.',
    sinElla: 'El nombre entraría en la pila sin estado, y el paso siguiente no tendría fila.',
    cita: JOHNSON,
  },
];

const movimientos: readonly Pieza[] = [
  {
    id: 'desplazar',
    padre: null,
    nombre: 'Desplazar',
    ingles: 'shift',
    categoria: 'implementacion',
    queEs: 'Pasa la ficha que viene a la pila, con su estado.',
    porQue: 'Todavía no hay ninguna regla que se pueda acabar.',
    sinElla: 'No se leería nada.',
    cita: STANFORD,
  },
  {
    id: 'reducir',
    padre: null,
    nombre: 'Reducir',
    ingles: 'reduce',
    categoria: 'implementacion',
    queEs: 'Quita el mango y pone el nombre de su regla.',
    porQue: 'Una regla entera ya no hace falta por partes.',
    sinElla: 'La pila crecería hasta el final del texto y no habría árbol.',
    detalle: ['No se lee ninguna ficha. En esta frase hay ocho reducciones y cinco desplazamientos.'],
    cita: STANFORD,
  },
];

const arbol: readonly Pieza[] = [
  {
    id: 'arbol',
    padre: null,
    nombre: 'El árbol que se va haciendo',
    ingles: 'parse tree',
    categoria: 'implementacion',
    queEs: 'Un nodo por cada reducción, encima de lo que había en el mango.',
    porQue: 'Es para lo que se lee. Sale en el orden de abajo arriba.',
  },
  {
    id: 'arbol/producto',
    padre: 'arbol',
    nombre: 'El producto',
    categoria: 'implementacion',
    queEs: 'La penúltima reducción, `T → T * F`.',
    porQue: 'Se hace antes que la suma, y por eso queda debajo de ella.',
    sinElla: 'La suma se quedaría sin lado derecho.',
  },
  {
    id: 'arbol/suma',
    padre: 'arbol',
    nombre: 'La suma',
    categoria: 'implementacion',
    queEs: 'La última reducción, `E → E + T`. Es la raíz.',
    porQue: 'La `T` de su derecha es el producto entero.',
    sinElla: 'Quedarían dos trozos sueltos.',
  },
];

const lamina: Lamina = {
  id: 'lam-pila-de-un-analizador-lr',
  titulo: '`id + id * id` en la pila',
  pregunta: '¿Cómo sabe el analizador que con `E + T` en la pila todavía no toca sumar?',
  piezas: [...entrada, ...pila, ...tabla, ...movimientos, ...arbol],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'entrada/viene',
      hacia: 'tabla/accion',
      explicacion: 'Elige la columna.',
    },
    {
      tipo: 'controla',
      desde: 'pila/estado',
      hacia: 'tabla/accion',
      explicacion: 'El de arriba elige la fila.',
    },
    {
      tipo: 'controla',
      desde: 'tabla/accion',
      hacia: 'desplazar',
      explicacion: 'Una `d` y el estado al que se pasa.',
    },
    {
      tipo: 'controla',
      desde: 'tabla/accion',
      hacia: 'reducir',
      explicacion: 'Una `r` y el número de la regla.',
    },
    {
      tipo: 'alimenta',
      desde: 'entrada',
      hacia: 'desplazar',
      explicacion: 'Da la ficha que entra en la pila.',
    },
    {
      tipo: 'precede',
      desde: 'pila/fondo',
      hacia: 'desplazar',
      explicacion: 'En la fila 0 solo se puede desplazar.',
    },
    {
      tipo: 'alimenta',
      desde: 'desplazar',
      hacia: 'pila/simbolo',
      explicacion: 'La ficha pasa a ser el símbolo de arriba.',
    },
    {
      tipo: 'precede',
      desde: 'entrada/final',
      hacia: 'arbol/suma',
      explicacion: 'Hasta que no viene el `$`, la suma no se puede reducir.',
    },
    {
      tipo: 'transforma',
      desde: 'reducir',
      hacia: 'pila/mango',
      explicacion: 'Lo cambia por un solo símbolo.',
    },
    {
      tipo: 'necesita',
      desde: 'reducir',
      hacia: 'tabla/ir',
      explicacion: 'Para saber qué estado va con el nombre que acaba de poner.',
    },
    {
      tipo: 'alimenta',
      desde: 'reducir',
      hacia: 'arbol',
      explicacion: 'Cada reducción añade un nodo.',
    },
    {
      tipo: 'precede',
      desde: 'arbol/producto',
      hacia: 'arbol/suma',
      explicacion: 'El producto está hecho cuando se reduce la suma.',
    },
  ],
  recorridos: [
    {
      id: 'paso-a-paso',
      titulo: 'De la primera ficha a la `E`',
      pasos: [
        { pieza: 'pila/fondo', texto: 'Solo está el 0. Viene `id` y se desplaza.' },
        {
          pieza: 'reducir',
          texto: 'Con un `+` delante, `id` pasa a ser `F`, después `T` y después `E`. Son tres reducciones.',
        },
        { pieza: 'desplazar', texto: 'Entran el `+` y el segundo `id`, que acaba siendo una `T`.' },
        {
          pieza: 'entrada/viene',
          texto: 'En la pila hay `E + T` y viene un `*`. En el estado 9, con un asterisco, se desplaza.',
        },
        { pieza: 'pila/mango', texto: 'Con el tercer `id` hecho `F`, arriba está `T * F` y viene el `$`.' },
        { pieza: 'arbol/producto', texto: 'Se reduce el producto. Queda otra vez `E + T`.' },
        { pieza: 'entrada/final', texto: 'Ahora lo que viene es el `$`, y en el mismo estado 9 se reduce.' },
        { pieza: 'arbol/suma', texto: 'Queda una `E`, y el texto se acepta.' },
      ],
    },
    {
      id: 'una-reduccion',
      titulo: 'Una reducción por dentro',
      pasos: [
        { pieza: 'pila/estado', texto: 'Arriba está el 10.' },
        { pieza: 'tabla/accion', texto: 'En la fila 10, con el `$`, pone `r3`. La regla 3 es `T → T * F`.' },
        { pieza: 'pila/mango', texto: 'Se quitan tres símbolos con sus tres estados.' },
        { pieza: 'pila', texto: 'Arriba ha quedado el `+` con su 6.' },
        { pieza: 'tabla/ir', texto: 'En la fila 6, en la columna de la `T`, pone 9.' },
        { pieza: 'pila/simbolo', texto: 'Entran la `T` y el 9.' },
      ],
    },
  ],
  omite: [
    'La pila de valores que va al lado, en la que trabajan las acciones.',
    "La regla que añade el generador, `S' → E`. Aceptar es reducirla.",
  ],
  fuentes: [STANFORD, JOHNSON],
};

export default lamina;
