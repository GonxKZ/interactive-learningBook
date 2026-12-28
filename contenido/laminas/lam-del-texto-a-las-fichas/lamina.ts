import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const NYSTROM: Cita = { recurso: '06-2021-nystrom-crafting-interpreters-04-scanning', lugar: '§4.7' };
const PFENNING: Cita = { recurso: '06-2014-cmu-15411-pfenning-07-lexical-analysis', lugar: 'pág. L7.3' };
const MOGENSEN: Cita = { recurso: '06-2010-mogensen-basics-of-compiler-design', lugar: '§2.9, pág. 40' };

const caracteres: readonly Pieza[] = [
  {
    id: 'texto',
    padre: null,
    nombre: '`    si p.y < 0.0 y p.vy < 0.0 {`',
    ingles: 'source text',
    categoria: 'implementacion',
    termino: 'codigo-fuente',
    queEs: 'La quinta línea de la regla `suelo`, carácter a carácter. Son 31.',
    porQue: 'Es lo único que hay en el archivo.',
    sinElla: 'No habría nada que cortar.',
  },
  {
    id: 'huecos',
    padre: 'texto',
    nombre: 'Los espacios',
    ingles: 'whitespace',
    categoria: 'implementacion',
    queEs:
      'Doce de los 31 caracteres. Encajan con la última regla del léxico, y lo que encaja con ella se tira.',
    porQue: 'Entre `si` y `p` hace falta uno, porque `sip` sería un solo nombre.',
    detalle: ['Los de alrededor de `<` se podrían quitar y saldrían las mismas fichas.'],
  },
];

const corte: readonly Pieza[] = [
  {
    id: 'automata',
    padre: null,
    nombre: 'El autómata',
    ingles: 'finite automaton',
    categoria: 'implementacion',
    termino: 'automata-finito',
    queEs: 'Una tabla con 57 estados, que lleva todas las reglas de L a la vez.',
    porQue: 'Con cada carácter dice si se puede seguir y si lo leído hasta ahí ya es una ficha.',
    sinElla: 'Habría que probar las reglas una por una en cada sitio.',
    detalle: ['Los 47 altos son los estados en los que lo leído ya vale como ficha.'],
    cita: MOGENSEN,
  },
  {
    id: 'ultimo-bueno',
    padre: 'automata',
    nombre: 'El último sitio bueno',
    categoria: 'implementacion',
    queEs: 'Dónde acababa la última ficha válida que se ha visto, y de qué clase era.',
    porQue: 'Se sigue leyendo por si hay una más larga. Si no la hay, se vuelve ahí.',
    sinElla: 'En `0..n`, al leer el segundo punto no se sabría que el entero había acabado en el `0`.',
    cita: MOGENSEN,
  },
];

const fichas: readonly Pieza[] = [
  {
    id: 'fichas',
    padre: null,
    nombre: 'Las fichas',
    ingles: 'tokens',
    categoria: 'implementacion',
    termino: 'token',
    queEs: 'Trece, cada una con su clase, su texto, su línea y su columna.',
    porQue: 'Es lo que lee la etapa siguiente, que ya no vuelve al archivo.',
    sinElla: 'La gramática tendría que decir en cada regla dónde puede haber espacios.',
    cita: PFENNING,
  },
  {
    id: 'reservada-si',
    padre: 'fichas',
    nombre: '`si`',
    ingles: 'reserved word',
    categoria: 'implementacion',
    termino: 'palabra-reservada',
    queEs: 'Encaja como palabra reservada y como nombre, con los mismos dos caracteres.',
    porQue: 'En un empate gana la regla que está antes, y la de las reservadas es la primera.',
    sinElla: 'La sentencia empezaría por un nombre corriente.',
    cita: PFENNING,
  },
  {
    id: 'punto',
    padre: 'fichas',
    nombre: 'El `.` de `p.y`',
    categoria: 'implementacion',
    queEs:
      'Un símbolo de un solo carácter. Detrás viene una `y`, y no hay ningún símbolo que empiece por `.y`.',
    porQue: 'Separa la variable de su campo.',
    sinElla: '`p` e `y` serían dos nombres seguidos.',
  },
  {
    id: 'campo-y',
    padre: 'fichas',
    nombre: 'La primera `y`',
    categoria: 'implementacion',
    queEs: 'Un nombre, el de un campo de la partícula. Está en la columna 10.',
    porQue: 'Va detrás de un punto, y ahí la gramática solo admite un nombre.',
    sinElla: 'No se sabría qué campo hay que leer.',
  },
  {
    id: 'real',
    padre: 'fichas',
    nombre: '`0.0`',
    ingles: 'floating-point literal',
    categoria: 'implementacion',
    queEs: 'Un número real. El autómata ya valía con el `0`, siguió leyendo y encontró una ficha más larga.',
    porQue: 'La más larga gana. Si no, saldrían un entero, un punto y otro entero.',
    sinElla: 'La comparación se quedaría sin su lado derecho.',
    cita: NYSTROM,
  },
  {
    id: 'operador-y',
    padre: 'fichas',
    nombre: 'La segunda `y`',
    ingles: 'soft keyword',
    categoria: 'implementacion',
    queEs: 'Para el analizador léxico, otro nombre. Está en la columna 18.',
    porQue: 'Va detrás de una expresión completa. La gramática espera ahí un operador, y la toma como tal.',
    sinElla: 'Habría dos comparaciones seguidas, y eso no es una condición.',
    detalle: ['En L solo son así `y` y `o`. Las demás palabras del lenguaje están reservadas.'],
  },
];

const lamina: Lamina = {
  id: 'lam-del-texto-a-las-fichas',
  titulo: 'Una línea de `suelo.l` partida en fichas',
  pregunta: '¿Cómo salen trece fichas de 31 caracteres, y por qué las dos `y` salen iguales?',
  piezas: [...caracteres, ...corte, ...fichas],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'texto',
      hacia: 'automata',
      explicacion: 'Los caracteres entran de uno en uno, de izquierda a derecha.',
    },
    {
      tipo: 'controla',
      desde: 'automata',
      hacia: 'ultimo-bueno',
      explicacion: 'Cada vez que el estado es de los que valen, se apunta el sitio.',
    },
    {
      tipo: 'transforma',
      desde: 'ultimo-bueno',
      hacia: 'fichas',
      explicacion:
        'Cuando no se puede seguir, se corta por ahí y sale una ficha. Se vuelve a empezar en el carácter siguiente.',
    },
    {
      tipo: 'precede',
      desde: 'huecos',
      hacia: 'reservada-si',
      explicacion:
        'Se leen y se tiran los cuatro espacios del sangrado, y la primera ficha empieza en la columna 5.',
    },
    {
      tipo: 'necesita',
      desde: 'campo-y',
      hacia: 'punto',
      explicacion: 'Que delante haya un punto es lo que dice que esta `y` es un campo.',
    },
    {
      tipo: 'necesita',
      desde: 'operador-y',
      hacia: 'real',
      explicacion: 'Que delante acabe una expresión es lo que dice que esta otra es un operador.',
    },
  ],
  recorridos: [
    {
      id: 'cortar-la-linea',
      titulo: 'Cortar la línea',
      pasos: [
        { pieza: 'texto', texto: 'Delante hay cuatro espacios. Forman un hueco y no dan ninguna ficha.' },
        {
          pieza: 'automata',
          texto:
            'Se leen la `s` y la `i`. Con el espacio no hay por dónde seguir. El último sitio bueno está detrás de la `i`.',
        },
        {
          pieza: 'reservada-si',
          texto: 'Los mismos dos caracteres encajan con dos reglas, y gana la de las palabras reservadas.',
        },
        { pieza: 'campo-y', texto: 'Detrás de `p` y del punto hay una `y`. Sale un nombre.' },
        {
          pieza: 'real',
          texto: 'Después del `<` hay un `0`, que ya vale. Detrás hay un punto y otro `0`, y vale más largo.',
        },
        {
          pieza: 'operador-y',
          texto: 'Otra `y`, entre dos espacios. Sale otro nombre, igual que el anterior.',
        },
        { pieza: 'fichas', texto: 'Trece fichas. La gramática mirará qué hay delante de cada `y`.' },
      ],
    },
  ],
  omite: [
    'El programa de L se pasa entero a la forma NFC antes de cortarlo. En esta línea no cambia nada.',
    'Ocho de las trece fichas están dibujadas y no se explican aparte. Son nombres, otro real y símbolos sueltos.',
    'El sitio de cada estado en el tablero no quiere decir nada, y solo llevan su número los que se van usando.',
  ],
  fuentes: [NYSTROM, PFENNING, MOGENSEN],
};

export default lamina;
