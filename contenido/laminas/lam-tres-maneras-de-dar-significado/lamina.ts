import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const NIELSON: Cita = {
  recurso: '06-1992-nielson-nielson-semantics-with-applications',
  lugar: '§1.1, pág. 2',
};
const HOARE: Cita = {
  recurso: '06-1969-hoare-axiomatic-basis-computer-programming',
  lugar: '§3.5, pág. 578',
};
const PLOTKIN: Cita = {
  recurso: '06-1981-plotkin-structural-operational-semantics',
  lugar: '§1.1',
};
const SCOTT: Cita = {
  recurso: '06-1971-scott-strachey-toward-mathematical-semantics',
  lugar: 'pág. 1',
};

const programa: readonly Pieza[] = [
  {
    id: 'programa',
    padre: null,
    nombre: 'La división por restas',
    categoria: 'implementacion',
    queEs: 'El bucle de L que quita `b` de `r` mientras puede, y cuenta en `q` las veces.',
    porQue: 'Las tres descripciones hablan de este texto. Ninguna lo cambia.',
    sinElla: 'No habría nada que describir.',
    detalle: ['Los números son los de dividir 7 entre 3.'],
    cita: HOARE,
  },
  {
    id: 'programa/cuerpo',
    padre: 'programa',
    nombre: 'El cuerpo',
    categoria: 'implementacion',
    queEs: '`si r >= b { r = r - b; q = q + 1; }`',
    porQue: 'Se repite siete veces, y solo dos hacen algo.',
    sinElla: 'Las vueltas pasarían sin cambiar nada.',
  },
];

const operacional: readonly Pieza[] = [
  {
    id: 'operacional',
    padre: null,
    nombre: 'Unos pasos',
    ingles: 'operational semantics',
    categoria: 'implementacion',
    termino: 'semantica-operacional',
    queEs: 'La lista de todos los estados por los que pasa, uno detrás de otro.',
    porQue: 'Contesta a qué ocurre ahora. Quien escribe un intérprete copia estas reglas.',
    cita: PLOTKIN,
  },
  {
    id: 'operacional/primero',
    padre: 'operacional',
    nombre: 'El primer estado',
    categoria: 'implementacion',
    queEs: 'El programa entero por hacer y el almacén vacío.',
    porQue: 'Todo lo que pasa después depende solo de esto y de las reglas.',
    sinElla: 'Las reglas no tendrían por dónde empezar.',
  },
  {
    id: 'operacional/pasos',
    padre: 'operacional',
    nombre: 'Los pasos',
    categoria: 'implementacion',
    queEs: 'Cada uno es una regla que cambia lo que falta o lo que hay guardado.',
    porQue: 'Se ve en qué orden se hace cada cosa, y en qué paso falla si falla.',
    sinElla: 'Solo se sabría el resultado.',
    cifras: [
      {
        nombre: 'Pasos',
        valor: '78',
        categoria: 'observacion',
        matiz: 'con las reglas de paso pequeño del capítulo',
      },
    ],
  },
  {
    id: 'operacional/ultimo',
    padre: 'operacional',
    nombre: 'El último estado',
    categoria: 'implementacion',
    queEs: 'No falta nada por hacer. En el almacén, `r` es 1 y `q` es 2.',
    porQue: 'Se reconoce porque no hay ninguna regla que se pueda usar y no queda programa.',
  },
];

const denotacional: readonly Pieza[] = [
  {
    id: 'denotacional',
    padre: null,
    nombre: 'Una función',
    ingles: 'denotational semantics',
    categoria: 'implementacion',
    termino: 'semantica-denotacional',
    queEs: 'La que recibe el almacén de antes y devuelve el de después.',
    porQue: 'Contesta a si dos programas son iguales. Lo son si son la misma función.',
    cita: SCOTT,
  },
  {
    id: 'denotacional/antes',
    padre: 'denotacional',
    nombre: 'El almacén que entra',
    categoria: 'implementacion',
    queEs: 'Cualquiera. Este tiene 7 en `r`, 3 en `b` y 0 en `q`.',
    porQue: 'La función está definida para todos a la vez.',
    sinElla: 'Una función sin entrada no puede devolver un almacén distinto en cada caso.',
  },
  {
    id: 'denotacional/cuerpo',
    padre: 'denotacional',
    nombre: 'La función del cuerpo',
    categoria: 'implementacion',
    queEs: 'La del `si`, que resta o no hace nada.',
    porQue: 'La del bucle se hace con ella. Es la del cuerpo aplicada siete veces.',
    sinElla: 'Habría que inventar una función para cada bucle, sin mirar qué lleva dentro.',
  },
  {
    id: 'denotacional/despues',
    padre: 'denotacional',
    nombre: 'El almacén que sale',
    categoria: 'implementacion',
    queEs: 'Con 1 en `r` y 2 en `q`.',
    porQue: 'De los pasos no queda nada. Otra división que los diera de otra manera sería la misma función.',
  },
];

const axiomatica: readonly Pieza[] = [
  {
    id: 'axiomatica',
    padre: null,
    nombre: 'Lo que asegura',
    ingles: 'axiomatic semantics',
    categoria: 'implementacion',
    termino: 'semantica-axiomatica',
    queEs: 'Tres frases sobre las variables, una antes, otra en cada vuelta y otra después.',
    porQue: 'Contesta a si hace lo que se le ha pedido, con todos los números a la vez.',
    cita: HOARE,
  },
  {
    id: 'axiomatica/antes',
    padre: 'axiomatica',
    nombre: 'Lo que se pide',
    ingles: 'precondition',
    categoria: 'implementacion',
    termino: 'triple-de-hoare',
    queEs: '`b >= 1` y `a >= 0`.',
    porQue: 'Con `b` a 0, el resto no es menor que `b`.',
    sinElla: 'No se podría demostrar que `r < b`.',
  },
  {
    id: 'axiomatica/invariante',
    padre: 'axiomatica',
    nombre: 'El invariante',
    ingles: 'loop invariant',
    categoria: 'implementacion',
    termino: 'invariante-de-bucle',
    queEs: '`a == r + b * q`, y `r` es menor que `b` o ha bajado hasta `a - vuelta`.',
    porQue: 'Con él basta mirar una vuelta cualquiera, sin saber cuántas hay.',
    sinElla: 'Habría que mirar las vueltas una por una.',
  },
  {
    id: 'axiomatica/despues',
    padre: 'axiomatica',
    nombre: 'Lo que se promete',
    ingles: 'postcondition',
    categoria: 'implementacion',
    queEs: '`a == r + b * q` y `r < b`.',
    porQue: 'Es la definición de cociente y de resto. De los pasos no dice nada.',
  },
];

const lamina: Lamina = {
  id: 'lam-tres-maneras-de-dar-significado',
  titulo: 'Una división, contada de tres maneras',
  pregunta: '¿Qué dice cada semántica del mismo programa, y qué se calla?',
  omite: [
    'De los 78 pasos solo se ve lo que vale `r` después de cada uno. Con todo lo que dicen están el primer estado y el último.',
    'Las reglas de cada semántica. La lámina enseña lo que sale al aplicarlas a este programa.',
    'Los programas que no acaban. En L no hay ninguno.',
    'La parte `r >= 0` del invariante, que en el texto sí está. Para llegar a este final no hace falta.',
  ],
  fuentes: [NIELSON, HOARE],
  piezas: [...programa, ...operacional, ...denotacional, ...axiomatica],
  relaciones: [
    { tipo: 'describe', desde: 'operacional', hacia: 'programa', explicacion: 'Dice cómo se ejecuta.' },
    {
      tipo: 'describe',
      desde: 'denotacional',
      hacia: 'programa',
      explicacion: 'Dice qué resultado da con cada almacén.',
    },
    {
      tipo: 'describe',
      desde: 'axiomatica',
      hacia: 'programa',
      explicacion: 'Dice qué se cumple cuando acaba.',
    },
    {
      tipo: 'precede',
      desde: 'operacional/primero',
      hacia: 'operacional/pasos',
      explicacion: 'Se le aplica la primera regla.',
    },
    {
      tipo: 'precede',
      desde: 'operacional/pasos',
      hacia: 'operacional/ultimo',
      explicacion: 'Detrás del último paso no hay más reglas que usar.',
    },
    {
      tipo: 'alimenta',
      desde: 'denotacional/antes',
      hacia: 'denotacional/cuerpo',
      explicacion: 'Entra en la primera de las siete, y lo que sale entra en la siguiente.',
    },
    {
      tipo: 'alimenta',
      desde: 'denotacional/cuerpo',
      hacia: 'denotacional/despues',
      explicacion: 'Es lo que devuelve la séptima.',
    },
    {
      tipo: 'describe',
      desde: 'denotacional/cuerpo',
      hacia: 'programa/cuerpo',
      explicacion: 'El significado del todo se hace con el de sus partes.',
    },
    {
      tipo: 'alimenta',
      desde: 'axiomatica/antes',
      hacia: 'axiomatica/invariante',
      explicacion: 'De aquí sale que el invariante es verdad al empezar.',
    },
    {
      tipo: 'alimenta',
      desde: 'axiomatica/invariante',
      hacia: 'axiomatica/despues',
      explicacion: 'Acabadas las vueltas, `a - vuelta` es 0, y queda `r < b`.',
    },
    {
      tipo: 'describe',
      desde: 'axiomatica/invariante',
      hacia: 'programa/cuerpo',
      explicacion: 'Lo que una vuelta conserva.',
    },
    {
      tipo: 'describe',
      desde: 'axiomatica/despues',
      hacia: 'operacional/ultimo',
      explicacion:
        'Con `r` a 1 y `q` a 2 es verdad. Tiene que serlo del último estado de cualquier división.',
    },
  ],
  recorridos: [
    {
      id: 'el-mismo-final',
      titulo: 'El resto, según cada una',
      pasos: [
        { pieza: 'programa', texto: 'Siete entre tres.' },
        { pieza: 'operacional/ultimo', texto: 'Dando 78 pasos se llega a un 1 en `r`.' },
        { pieza: 'denotacional/despues', texto: 'La función, con ese almacén, devuelve un 1 en `r`.' },
        {
          pieza: 'axiomatica/despues',
          texto:
            'Esta no dice que sea 1. Dice que es menor que 3 y que con él salen las cuentas, y solo el 1 cumple las dos cosas.',
        },
      ],
    },
    {
      id: 'una-vuelta',
      titulo: 'La primera vuelta, según cada una',
      pasos: [
        { pieza: 'programa/cuerpo', texto: '`r` es 7 y `b` es 3, así que se resta.' },
        { pieza: 'operacional/pasos', texto: 'Son 17 pasos. En uno de ellos `r` baja de 7 a 4.' },
        { pieza: 'denotacional/cuerpo', texto: 'Entra un almacén con 7 en `r`, y sale otro con 4.' },
        {
          pieza: 'axiomatica/invariante',
          texto:
            'Al empezar la vuelta 7 es 7 + 3 · 0, y al acabarla, 4 + 3 · 1. La igualdad se cumple las dos veces.',
        },
      ],
    },
  ],
};

export default lamina;
