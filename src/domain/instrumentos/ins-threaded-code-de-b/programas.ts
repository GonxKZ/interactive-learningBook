/** Dos asignaciones de B, y las tres maneras de ejecutarlas: una lista de direcciones, un árbol e instrucciones. */
export type IdPrograma = 'una-suma' | 'una-cuenta';
export type Manera = 'lista' | 'arbol' | 'instrucciones';

export interface Marco {
  readonly a: number;
  readonly x: number;
  readonly y: number;
}
type Variable = keyof Marco;
type Signo = '+' | '-' | '*';

type Nodo =
  | { readonly tipo: 'numero'; readonly numero: number }
  | { readonly tipo: 'variable'; readonly nombre: Variable }
  | { readonly tipo: 'opera'; readonly signo: Signo; readonly izquierda: Nodo; readonly derecha: Nodo };

/** Una orden de la lista. El trozo de código va delante y el dato, si le hace falta, detrás. */
export type Orden =
  | { readonly trozo: 'dirección' | 'valor'; readonly dato: Variable }
  | { readonly trozo: 'número'; readonly dato: number }
  | { readonly trozo: 'más' | 'menos' | 'por' | 'guarda'; readonly dato: null };

/** Una instrucción de la máquina, con lo que deja en su único registro. */
interface Instruccion {
  readonly texto: string;
  readonly efecto: (registro: number, marco: Marco) => number;
  readonly guarda: boolean;
}

interface Programa {
  readonly texto: string;
  readonly valor: Nodo;
  readonly instrucciones: readonly Instruccion[];
}

const numero = (cuanto: number): Nodo => ({ tipo: 'numero', numero: cuanto });
const variable = (nombre: Variable): Nodo => ({ tipo: 'variable', nombre });
const opera = (izquierda: Nodo, signo: Signo, derecha: Nodo): Nodo => ({
  tipo: 'opera',
  signo,
  izquierda,
  derecha,
});
const instruccion = (texto: string, efecto: Instruccion['efecto']): Instruccion => ({
  texto,
  efecto,
  guarda: false,
});
const GUARDA: Instruccion = { texto: 'mov r0, a', efecto: (registro) => registro, guarda: true };

export const PROGRAMAS: Readonly<Record<IdPrograma, Programa>> = {
  'una-suma': {
    texto: 'a = x + 100',
    valor: opera(variable('x'), '+', numero(100)),
    instrucciones: [
      instruccion('mov x, r0', (_, { x }) => x),
      instruccion('add $100, r0', (registro) => registro + 100),
      GUARDA,
    ],
  },
  'una-cuenta': {
    texto: 'a = x * (y - 1) + 3',
    valor: opera(opera(variable('x'), '*', opera(variable('y'), '-', numero(1))), '+', numero(3)),
    instrucciones: [
      instruccion('mov y, r0', (_, { y }) => y),
      instruccion('sub $1, r0', (registro) => registro - 1),
      instruccion('mul x, r0', (registro, { x }) => registro * x),
      instruccion('add $3, r0', (registro) => registro + 3),
      GUARDA,
    ],
  },
};

const TROZOS = { '+': 'más', '-': 'menos', '*': 'por' } as const;

/** El árbol recorrido una vez, al compilar: primero lo de dentro y después la operación. */
function aplanar(nodo: Nodo): readonly Orden[] {
  switch (nodo.tipo) {
    case 'numero':
      return [{ trozo: 'número', dato: nodo.numero }];
    case 'variable':
      return [{ trozo: 'valor', dato: nodo.nombre }];
    case 'opera':
      return [
        ...aplanar(nodo.izquierda),
        ...aplanar(nodo.derecha),
        { trozo: TROZOS[nodo.signo], dato: null },
      ];
  }
}

export const listaDe = (programa: IdPrograma): readonly Orden[] => [
  { trozo: 'dirección', dato: 'a' },
  ...aplanar(PROGRAMAS[programa].valor),
  { trozo: 'guarda', dato: null },
];

/** Un nodo con su sitio en el árbol: «0» es el de arriba, «0-1» su segundo hijo. */
export interface Rama {
  readonly camino: string;
  readonly texto: string;
  /** La orden que le corresponde en la lista. */
  readonly orden: number;
  readonly hijos: readonly Rama[];
}

/** El árbol, con cada nodo numerado por el momento en el que se acaba con él. */
export function arbolDe(programa: IdPrograma): Rama {
  let orden = 0;
  const cuelga = (nodo: Nodo, camino: string): Rama => {
    if (nodo.tipo !== 'opera') {
      const texto = nodo.tipo === 'numero' ? String(nodo.numero) : nodo.nombre;
      return { camino, texto, orden: orden++, hijos: [] };
    }
    const hijos = [cuelga(nodo.izquierda, `${camino}-0`), cuelga(nodo.derecha, `${camino}-1`)];
    return { camino, texto: nodo.signo, orden: orden++, hijos };
  };
  const hijos = [
    { camino: '0-0', texto: 'a', orden: orden++, hijos: [] },
    cuelga(PROGRAMAS[programa].valor, '0-1'),
  ];
  return { camino: '0', texto: '=', orden, hijos };
}

/** El nodo y todo lo que cuelga de él, cada uno delante de los suyos. */
export const nodosDe = (rama: Rama): readonly Rama[] => [rama, ...rama.hijos.flatMap(nodosDe)];

export type Paso =
  /** Se salta a un trozo de la lista y se hace lo que dice. */
  | { readonly tipo: 'trozo'; readonly orden: number }
  /** Se entra en un nodo del árbol y se mira de qué clase es. */
  | { readonly tipo: 'entra'; readonly rama: Rama }
  /** Se hace lo del nodo y se vuelve al de arriba. */
  | { readonly tipo: 'sale'; readonly rama: Rama }
  | { readonly tipo: 'instruccion'; readonly cual: number };

const visitar = (rama: Rama): readonly Paso[] => [
  { tipo: 'entra', rama },
  ...rama.hijos.flatMap(visitar),
  { tipo: 'sale', rama },
];

export function pasosDe(programa: IdPrograma, manera: Manera): readonly Paso[] {
  switch (manera) {
    case 'lista':
      return listaDe(programa).map((_, orden) => ({ tipo: 'trozo', orden }));
    case 'arbol':
      return visitar(arbolDe(programa));
    case 'instrucciones':
      return PROGRAMAS[programa].instrucciones.map((_, cual) => ({ tipo: 'instruccion', cual }));
  }
}

/** Los saltos que cuesta cada paso. Entrar en un nodo es una llamada y una elección; salir, una vuelta. */
export const SALTOS: Readonly<Record<Paso['tipo'], number>> = {
  trozo: 1,
  entra: 2,
  sale: 1,
  instruccion: 0,
};

export function calcular(nodo: Nodo, marco: Marco): number {
  switch (nodo.tipo) {
    case 'numero':
      return nodo.numero;
    case 'variable':
      return marco[nodo.nombre];
    case 'opera': {
      const [a, b] = [calcular(nodo.izquierda, marco), calcular(nodo.derecha, marco)];
      return nodo.signo === '+' ? a + b : nodo.signo === '-' ? a - b : a * b;
    }
  }
}
