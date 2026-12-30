import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const nystrom = (lugar: string): Cita => ({
  recurso: '06-2021-nystrom-crafting-interpreters-04-scanning',
  lugar,
});
const pfenning = (lugar: string): Cita => ({
  recurso: '06-2014-cmu-15411-pfenning-07-lexical-analysis',
  lugar,
});
const mogensen = (lugar: string): Cita => ({ recurso: '06-2010-mogensen-basics-of-compiler-design', lugar });
const CS143: Cita = { recurso: '06-2012-stanford-cs143-04-lexical-analysis', lugar: 'pp. 4 y 13' };
const HOARE: Cita = {
  recurso: '05-1973-hoare-hints-on-programming-language-design',
  lugar: '§13.5, pág. 11',
};
const HOLUB: Cita = { recurso: '06-1990-holub-compiler-design-in-c', lugar: '§2.4.6, pp. 65 y 67' };

const caracteres: readonly Pieza[] = [
  {
    id: 'texto',
    padre: null,
    nombre: '`    si p.y < 0.0 y p.vy < 0.0 {`',
    ingles: 'source text',
    categoria: 'implementacion',
    termino: 'codigo-fuente',
    queEs: 'La quinta línea de `suelo.l`, carácter a carácter. Son 31.',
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
    porQue: 'Con cada carácter dice si se puede seguir y si lo leído hasta ahí ya vale.',
    sinElla: 'Habría que probar las reglas una por una en cada sitio.',
    detalle: ['Los 47 altos son los estados en los que lo leído ya es una ficha o un hueco.'],
    cita: mogensen('§2.9, pág. 36'),
  },
  {
    id: 'ultimo-bueno',
    padre: 'automata',
    nombre: 'El último sitio bueno',
    categoria: 'implementacion',
    queEs: 'Dónde acababa la última ficha válida que se ha visto, y de qué clase era.',
    porQue: 'Se sigue leyendo por si hay una más larga. Si no la hay, se vuelve ahí.',
    sinElla: 'En `0..n`, al leer el segundo punto no se sabría que el entero había acabado en el `0`.',
    cita: mogensen('§2.9, pág. 40'),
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
    cita: pfenning('pág. L7.1'),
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
    cita: pfenning('pág. L7.3'),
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
    cita: nystrom('§4.7'),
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
        { pieza: 'huecos', texto: 'Delante hay cuatro espacios. Forman un hueco y no dan ninguna ficha.' },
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
          texto:
            'Después del `<` hay un `0`, que ya vale. Detrás hay un punto y otro `0`, y los tres juntos también valen.',
        },
        {
          pieza: 'operador-y',
          texto: 'Otra `y`, entre dos espacios. Sale otro nombre, igual que el anterior.',
        },
        { pieza: 'fichas', texto: 'Trece fichas. La gramática mirará qué hay delante de cada `y`.' },
      ],
    },
    {
      id: 'letra-a-letra',
      titulo: 'El `si`, letra a letra',
      pasos: [
        {
          pieza: 'automata',
          texto:
            'Todas las fichas empiezan en el estado 0. Llega la `s`, se mira qué dice de ella la fila del 0, y dice 20.',
        },
        {
          pieza: 'automata',
          texto: 'En la fila del 20, la `i` lleva al 37. La marca se corre, porque `si` también vale.',
        },
        {
          pieza: 'automata',
          texto: 'Llega el espacio, y en la fila del 37 no hay nada para él. Ahí se acaba.',
        },
        {
          pieza: 'ultimo-bueno',
          texto:
            'Se corta por la marca, cae la ficha y se vuelve al 0. El espacio se mira otra vez, ahora como principio de lo siguiente.',
        },
      ],
    },
    {
      id: 'el-mismo-sitio',
      titulo: 'Dos palabras que pasan por el mismo estado',
      pasos: [
        { pieza: 'automata', texto: 'En `sino`, la `s`, la `i` y la `n` llevan al 20, al 37 y al 17.' },
        { pieza: 'automata', texto: 'Más adelante hay un `no`, y su `n` va del 0 al 17 directamente.' },
        {
          pieza: 'automata',
          texto:
            'A los dos les falta una `o`, y con ella los dos acaban en el 31. De por dónde se vino al 17 no queda nada apuntado.',
        },
      ],
    },
    {
      id: 'los-que-sobran',
      titulo: 'Quitar los espacios que sobran',
      pasos: [
        { pieza: 'huecos', texto: 'La línea del principio tiene doce, en nueve huecos.' },
        {
          pieza: 'huecos',
          texto: 'Fuera los de alrededor de cada `<` y el de delante de la `{`. Quedan siete.',
        },
        {
          pieza: 'fichas',
          texto:
            'Salen las trece de antes y en el mismo orden. Lo único que cambia es la columna de casi todas.',
        },
      ],
    },
    {
      id: 'sin-ninguno',
      titulo: 'Quitarlos todos menos el sangrado',
      pasos: [
        { pieza: 'huecos', texto: 'Solo quedan los cuatro del principio.' },
        {
          pieza: 'automata',
          texto:
            'Detrás de `si` viene ahora una `p`, y hay por dónde seguir. Se acaba en el 12, el de los nombres corrientes.',
        },
        {
          pieza: 'fichas',
          texto:
            'Once fichas. `si` y `p` han hecho juntas un nombre, `sip`, y la segunda `y` ha hecho otro con la `p` que tenía detrás.',
        },
      ],
    },
    {
      id: 'comentada',
      titulo: 'La línea, comentada',
      pasos: [
        { pieza: 'texto', texto: 'Empieza por una `#`, y con ella se va del 0 al 4.' },
        {
          pieza: 'automata',
          texto: 'Del 4 no se sale hasta que se acaba la línea, se lea lo que se lea.',
        },
        { pieza: 'huecos', texto: 'Los 31 caracteres son un solo hueco. No cae ninguna ficha.' },
      ],
    },
    {
      id: 'volver-atras',
      titulo: 'Pasarse y volver',
      pasos: [
        { pieza: 'ultimo-bueno', texto: 'El `0` ya vale como entero, y la marca se pone detrás.' },
        {
          pieza: 'ultimo-bueno',
          texto:
            'Viene un punto. Con una cifra detrás sería un real, así que hay que seguir, aunque en el 24 lo leído no valga.',
        },
        {
          pieza: 'ultimo-bueno',
          texto: 'Lo que viene es otro punto, y el 24 no tiene nada para él. Hay que volver a la marca.',
        },
        {
          pieza: 'punto',
          texto:
            'Cae el `0`. Lo de detrás se lee otra vez, desde el principio, y un punto con el otro son el símbolo `..`.',
        },
      ],
    },
    {
      id: 'ceros-delante',
      titulo: 'Un siete con dos ceros delante',
      pasos: [
        { pieza: 'ultimo-bueno', texto: 'El primer cero ya es un entero completo.' },
        {
          pieza: 'ultimo-bueno',
          texto:
            'Con el otro cero y con el siete se está en el 25, donde nada vale. Se sigue leyendo porque `007.5` sí que es un número de L.',
        },
        {
          pieza: 'ultimo-bueno',
          texto: 'Pero detrás viene un `;`. Hay que volver hasta la marca, que sigue en el primer cero.',
        },
        { pieza: 'real', texto: 'Con el segundo cero pasa lo mismo. Salen tres enteros: `0`, `0` y `7`.' },
      ],
    },
    {
      id: 'si-cortara-antes',
      titulo: 'Cortar en cuanto lo leído valga',
      pasos: [
        { pieza: 'ultimo-bueno', texto: 'De `si` saldría la `s` sola, porque una `s` ya vale como nombre.' },
        { pieza: 'real', texto: 'De `0.0`, un entero, un punto y otro entero.' },
        {
          pieza: 'fichas',
          texto: 'Diecinueve fichas de un carácter. No hay ninguna palabra reservada ni ningún real.',
        },
      ],
    },
    {
      id: 'una-letra-mas',
      titulo: 'Cuatro palabras que empiezan igual',
      pasos: [
        {
          pieza: 'automata',
          texto: '`si` acaba en el 37, que es de los que valen, y detrás hay un espacio.',
        },
        {
          pieza: 'automata',
          texto:
            '`sino` pasa por el 37 y sigue. En el 17 lo leído es `sin`, que valdría como nombre, y en el 31 vuelve a ser una palabra reservada.',
        },
        {
          pieza: 'automata',
          texto:
            'En la línea de abajo, `siesta` también pasa por el 37. La `e` lleva al 12, y de ahí en adelante ya solo puede ser un nombre.',
        },
        {
          pieza: 'automata',
          texto: '`sinónimo` aguanta una letra más, y es la `ó` la que lleva al 12.',
        },
      ],
    },
    {
      id: 'nadie-la-conoce',
      titulo: 'Un carácter que no está en ninguna regla',
      pasos: [
        {
          pieza: 'automata',
          texto: 'En la fila del 0 no hay nada para la `&`. Tampoco hay una marca a la que volver.',
        },
        { pieza: 'texto', texto: 'L lo dice, con la línea y la columna.' },
        {
          pieza: 'texto',
          texto:
            'Después se salta ese carácter y sigue por el siguiente, por si más adelante hay otro error.',
        },
      ],
    },
    {
      id: 'comillas-sin-cerrar',
      titulo: 'Un texto al que le falta la segunda comilla',
      pasos: [
        {
          pieza: 'automata',
          texto: 'La comilla lleva al 3, y en el 3 se queda con cada letra. Nada de eso vale todavía.',
        },
        {
          pieza: 'automata',
          texto: 'También se ha leído el `;`, que iba fuera. Se acaba la línea y no ha habido ninguna marca.',
        },
        {
          pieza: 'texto',
          texto: 'L señala la comilla que abre, porque la que falta podría ir en muchos sitios.',
        },
        {
          pieza: 'texto',
          texto:
            'Para seguir supone que iba justo antes del `;`, que es donde casi siempre falta, y lo de detrás se lee como si estuviera.',
        },
      ],
    },
    {
      id: 'revueltas',
      titulo: 'Las mismas trece, en otro orden',
      pasos: [
        { pieza: 'texto', texto: 'Son los 31 caracteres de antes, con las palabras cambiadas de sitio.' },
        {
          pieza: 'fichas',
          texto: 'Cada ficha cae en su surco y no hay ningún error. A quien corta, el orden le da igual.',
        },
        {
          pieza: 'fichas',
          texto: 'A la gramática, no. Se para en la primera, que es una `{` sin nada delante que abrir.',
        },
      ],
    },
    {
      id: 'que-hay-delante',
      titulo: 'Lo que hay delante de cada `y`',
      pasos: [
        {
          pieza: 'campo-y',
          texto: 'Delante de la primera hay un punto, y ahí solo puede ir el nombre de un campo.',
        },
        {
          pieza: 'operador-y',
          texto: 'Delante de la segunda está `0.0`, que ya es un valor. Lo que cabe ahí es un operador.',
        },
      ],
    },
    {
      id: 'tres-y',
      titulo: 'Una variable que se llama `y`',
      pasos: [
        {
          pieza: 'operador-y',
          texto: 'Detrás de `si` hace falta un valor, así que la primera `y` es la variable.',
        },
        { pieza: 'operador-y', texto: '`1.0` ya es un valor. La segunda `y` es el operador.' },
        {
          pieza: 'operador-y',
          texto: 'Un operador pide otro valor detrás, y la tercera vuelve a ser la variable.',
        },
      ],
    },
    {
      id: 'sin-el-punto',
      titulo: 'Un espacio donde iba el punto',
      pasos: [
        {
          pieza: 'fichas',
          texto: 'Donde estaba el punto hay un espacio. Salen doce fichas, todas correctas.',
        },
        {
          pieza: 'campo-y',
          texto:
            'Delante de la primera `y` está ahora la `p`, que ya es un valor, y la gramática toma la `y` por el operador.',
        },
        {
          pieza: 'fichas',
          texto:
            'Un operador pide un valor detrás, y hay un `<`. El error sale ahí, tres columnas más allá del punto que falta.',
        },
      ],
    },
    {
      id: 'el-signo-aparte',
      titulo: '`n-1`, sin espacios',
      pasos: [
        {
          pieza: 'real',
          texto: 'Tres fichas: un nombre, un símbolo y un entero. El signo va por su cuenta.',
        },
        {
          pieza: 'real',
          texto:
            'Si formara parte del número, la ficha más larga sería `-1`, y quedarían dos valores seguidos sin nada en medio.',
        },
      ],
    },
    {
      id: 'un-cero-entero',
      titulo: 'Comparar con `0` en vez de con `0.0`',
      pasos: [
        { pieza: 'real', texto: 'Sin el punto y sin la otra cifra es un entero, y cae en otro surco.' },
        {
          pieza: 'real',
          texto:
            'Las fichas están bien y la frase también. Quien protesta es la etapa de los tipos, que viene más tarde.',
        },
      ],
    },
  ],
  omite: [
    'El programa de L se pasa entero a la forma NFC antes de cortarlo. En esta línea no cambia nada.',
    'Ocho de las trece fichas están dibujadas y no se explican aparte. Son nombres, otro real y símbolos sueltos.',
    'El sitio de cada estado en el tablero no quiere decir nada, y solo llevan su número los que se van usando.',
  ],
  fuentes: [
    nystrom('§4.6.2 y §4.7'),
    pfenning('pp. L7.1 y L7.3'),
    mogensen('§2.9 y §2.9.1, pp. 36 y 40 a 42'),
    CS143,
    HOARE,
    HOLUB,
  ],
};

export default lamina;
