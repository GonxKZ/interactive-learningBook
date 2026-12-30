/**
 * Dos grafos y, entre los dos, la pila de quien los calcula. Un nodo es una peana con fichas, y escribir encima de él es
 * ponerle otra delante, un renglón más abajo, de modo que se sigue leyendo lo que ponía antes. De las fichas salen cables
 * hasta los nodos que señalan, y se enchufan en las orejas de sus peanas. Un valor es una ficha verde. La pila es una
 * escalera: arriba está quien ha pedido el valor, y en cada escalón, una cuenta que espera a la de más abajo.
 *
 * En el papel están juntas todas las fichas de `cuadrado(3 + 4)`, y a la derecha, `primero(2 * 8, 1 / 0)` cuando acaba de
 * dejar en su raíz una indirección. En los casos, cada ficha llega en su paso, y el marcador de delante de la pila cuenta
 * las operaciones hechas, que es lo que cambia de unas reglas a otras.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, enCuesta, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/* ---- Lo que hay en cada momento ---- */

interface Ficha {
  readonly dice: string;
  readonly pieza: string;
  /** Un valor ya no cambia. Una indirección dice dónde está, y una marca, que no se puede dar ninguno. */
  readonly clase: 'cuenta' | 'valor' | 'indireccion' | 'marca';
}
interface Nodo {
  /** El centro de su peana, a lo ancho y a lo hondo. */
  readonly en: readonly [x: number, z: number];
  readonly ancho: number;
  /** Cuántas fichas llega a tener. */
  readonly caben: number;
  /** De quién es la peana, haya fichas en ella o no. */
  readonly pieza: string;
  readonly fichas: readonly Ficha[];
  /** Ya no lo señala nadie que esté en uso. */
  readonly suelto?: boolean;
}
/** Lo que dice un escalón de la pila, y qué cuenta es la que está esperando en él. */
interface Espera {
  readonly dice: string;
  readonly pieza: string;
}
type Lado = 'izq' | 'der';
interface Cable {
  readonly a: string;
  readonly entra: Lado;
  readonly pieza: string;
  /** Cuánto se levanta. */
  readonly arco: number;
}
/** Por de dónde sale: `r/izq` es el de la izquierda del nodo `r`, y `pila/izq`, el de quien imprime. */
type Cables = Readonly<Record<string, Cable | null>>;

export interface Estado {
  readonly nodos: Readonly<Record<string, Nodo | null>>;
  readonly cables: Cables;
  /** De arriba abajo. Cada una espera a la siguiente, y la última, a la cuenta que se está haciendo. */
  readonly pila: readonly Espera[];
  /** Las operaciones que se llevan hechas. */
  readonly hechas: readonly [sumas: number, productos: number];
  readonly rotulos: Readonly<Record<'izquierda' | 'derecha', string>>;
  readonly luce: readonly string[];
}

const cuenta = (dice: string, pieza: string): Ficha => ({ dice, pieza, clase: 'cuenta' });
const valor = (vale: number, pieza: string): Ficha => ({ dice: String(vale), pieza, clase: 'valor' });
const CUADRADO = cuenta('cuadrado', 'raiz');
const PRODUCTO = cuenta('x  *  x', 'multiplicacion');
const SUMA = cuenta('3 + 4', 'suma');
const SIETE = valor(7, 'siete');
const PRIMERO = cuenta('primero', 'primero');
const SEGUNDO = cuenta('segundo', 'primero');
const ALLI: Ficha = { dice: 'está allí', pieza: 'indireccion', clase: 'indireccion' };
const DOS_POR_OCHO = cuenta('2 * 8', 'cuenta');
const DIECISEIS = valor(16, 'cuenta');
const ENTRE_CERO = cuenta('1 / 0', 'division');
const ERROR: Ficha = { dice: 'error', pieza: 'division', clase: 'marca' };
const EN_ELLO: Ficha = { dice: 'en ello', pieza: 'suma', clase: 'marca' };

/** Las dos filas de nodos: detrás, las raíces, y delante, lo que necesitan. */
const [ATRAS, DELANTE] = [-3.3, 3.3] as const;
const MESA = { izquierda: -15, derecha: 15 } as const;
const PAR = 4.4;

type Nuevo = (...fichas: readonly Ficha[]) => Nodo;
const nodo =
  (pieza: string, en: Nodo['en'], ancho: number, caben: number): Nuevo =>
  (...fichas) => ({ en, ancho, caben, pieza, fichas });
/** Los del cuadrado: la raíz y la suma, que cuando se copia son dos. */
const r = nodo('raiz', [MESA.izquierda, ATRAS], 7.4, 3);
const s = nodo('suma', [MESA.izquierda, DELANTE], 5, 2);
const deUna = nodo('suma', [MESA.izquierda - PAR, DELANTE], 5, 2);
const deOtra = nodo('suma', [MESA.izquierda + PAR, DELANTE], 5, 2);
/** Y los de `primero`: la raíz, la cuenta y la división. */
const p = nodo('primero', [MESA.derecha, ATRAS], 8.3, 2);
const c = nodo('cuenta', [MESA.derecha - PAR, DELANTE], 5, 2);
const d = nodo('division', [MESA.derecha + PAR, DELANTE], 5, 2);
const solo = (cual: Nodo): Nodo => ({ ...cual, suelto: true });
/** El recolector se ha llevado lo que había, y su sitio está libre. */
const VACIA = solo(d());

const cable = (a: string, entra: Lado, pieza: string, arco = 1.5): Cable => ({ a, entra, pieza, arco });
const UNA_X = cable('s', 'izq', 'flecha-izquierda');
const OTRA_X = cable('s', 'der', 'flecha-derecha');

const imprime = (dice: string): Espera => ({ dice: `print(${dice})`, pieza: 'quien-pide' });
const PIDE = imprime('…');
const multiplica = (dice: string): Espera => ({ dice, pieza: 'multiplicacion' });
const suman = (...dicen: readonly string[]): readonly Espera[] =>
  dicen.map((dice) => ({ dice, pieza: 'suma' }));

export const REPOSO: Estado = {
  nodos: {
    r: r(CUADRADO, PRODUCTO, valor(49, 'raiz')),
    s: s(SUMA, SIETE),
    p: p(PRIMERO, ALLI),
    c: c(DOS_POR_OCHO),
    d: solo(d(ENTRE_CERO)),
  },
  cables: {
    'pila/izq': cable('r', 'der', 'quien-pide'),
    'pila/der': cable('p', 'izq', 'quien-pide'),
    'r/izq': UNA_X,
    'r/der': OTRA_X,
    'p/izq': cable('c', 'der', 'indireccion'),
  },
  pila: [PIDE, multiplica('… * …')],
  hechas: [1, 1],
  rotulos: { izquierda: 'cuadrado(3 + 4)', derecha: 'primero(2 * 8, 1 / 0)' },
  luce: [],
};

/* ---- Los casos ---- */

interface Cambio extends Partial<Omit<Estado, 'rotulos'>> {
  readonly rotulos?: Partial<Estado['rotulos']>;
}
/** Lo que hay después de cada paso, si en cada uno solo cambia lo que se dice. La luz no se hereda. */
function seguir(desde: Estado, ...cambios: readonly Cambio[]): readonly Estado[] {
  let va = desde;
  return cambios.map(({ nodos, cables, rotulos, luce = [], ...resto }) => {
    va = {
      ...va,
      ...resto,
      nodos: { ...va.nodos, ...nodos },
      cables: { ...va.cables, ...cables },
      rotulos: { ...va.rotulos, ...rotulos },
      luce,
    };
    return va;
  });
}

/** El cuadrado antes de aplicar nada: una llamada con un argumento. */
const PEDIDA: Estado = {
  ...REPOSO,
  nodos: { ...REPOSO.nodos, r: r(CUADRADO), s: s(SUMA) },
  cables: { ...REPOSO.cables, 'r/der': null },
  pila: [PIDE],
  hechas: [0, 0],
};
const APLICADA: Cambio = { nodos: { r: r(CUADRADO, PRODUCTO) }, cables: { 'r/der': OTRA_X } };
const SIN_CABLES: Cables = { 'r/izq': null, 'r/der': null };
const HECHA: Cambio = {
  nodos: { r: r(CUADRADO, PRODUCTO, valor(49, 'raiz')), s: solo(s(SUMA, SIETE)) },
  cables: SIN_CABLES,
  pila: [imprime('49')],
};
/** `primero` antes de aplicarlo, cuando todavía tiene sus dos argumentos. */
const SIN_MIRAR: Estado = {
  ...REPOSO,
  nodos: { ...REPOSO.nodos, p: p(PRIMERO), d: d(ENTRE_CERO) },
  cables: {
    ...REPOSO.cables,
    'p/izq': cable('c', 'der', 'primero'),
    'p/der': cable('d', 'izq', 'primero'),
  },
  pila: [PIDE],
  hechas: [0, 0],
};
/** Los dos grafos sin tocar. */
const SIN_EMPEZAR: Estado = {
  ...SIN_MIRAR,
  nodos: { ...SIN_MIRAR.nodos, r: r(CUADRADO), s: s(SUMA) },
  cables: { ...SIN_MIRAR.cables, 'r/der': null },
};

/** Un cuadrado dentro de otro. El de fuera va junto a la pila, el de dentro, a su lado, y la suma, delante de él. */
const FUERA = nodo('raiz', [MESA.izquierda + 4.6, ATRAS], 6.6, 3);
const DENTRO = nodo('raiz', [MESA.izquierda - 4.6, ATRAS], 6.6, 3);
const ABAJO = nodo('suma', [MESA.izquierda - 4.6, DELANTE], 5, 2);

/** Cuatro sumas, y cada una espera a la de antes. En zigzag se ven los tres cables y ninguno cruza un letrero. */
const EN_ZIGZAG = {
  t4: nodo('suma', [MESA.izquierda + PAR, ATRAS], 5.6, 2),
  t3: nodo('suma', [MESA.izquierda + PAR, DELANTE], 5.6, 2),
  t2: nodo('suma', [MESA.izquierda - PAR, ATRAS], 5.6, 2),
  t1: nodo('suma', [MESA.izquierda - PAR, DELANTE], 5.6, 2),
} as const;
const [MAS_4, MAS_3, MAS_2, LA_PRIMERA] = [
  cuenta('… + 4', 'suma'),
  cuenta('… + 3', 'suma'),
  cuenta('… + 2', 'suma'),
  cuenta('0 + 1', 'suma'),
] as const;
const SIN_CUADRADO = { r: null, s: null } as const;

/** Los que se señalan a sí mismos. El cable da la vuelta por encima, y sale de la orilla para no pisar la letra. */
const A = nodo('suma', [MESA.izquierda, 0], 6.4, 2);
const UNO_MAS_A = cuenta('1 + a', 'suma');
const UNOS = nodo('flecha-derecha', [MESA.izquierda, 0], 8.2, 1);
const DE_VUELTA = 4.6;

/** Cuando la cuenta la usan dos, a la izquierda va el otro y a la derecha, la cuenta. */
const COPIA = nodo('primero', [MESA.derecha, ATRAS], 8.3, 3);
const EL_OTRO = nodo('cuenta', [MESA.derecha - PAR, DELANTE], 5, 2);
const DE_LOS_DOS = nodo('cuenta', [MESA.derecha + PAR, DELANTE], 5, 2);
const Y_MAS_UNO = cuenta('y + 1', 'cuenta');
const COPIADA = cuenta('2 * 8', 'primero');
/** Un `primero` dentro de otro: el de fuera, detrás, y delante, el de dentro y la cuenta. */
const DE_FUERA = nodo('primero', [MESA.derecha + 3.6, ATRAS], 8.3, 2);
const DE_DENTRO = nodo('primero', [MESA.derecha + 2.9, DELANTE], 6.4, 2);
const LA_SUYA = nodo('cuenta', [MESA.derecha - 5.4, DELANTE], 5, 2);

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'tres-pasos': seguir(
    PEDIDA,
    { luce: ['pila/0', 'pila/izq'] },
    { ...APLICADA, luce: ['r/1', 'r/izq', 'r/der'] },
    { pila: [PIDE, multiplica('… * …')], luce: ['s/0', 'r/izq', 'pila/1'] },
    {
      nodos: { s: s(SUMA, SIETE) },
      pila: [PIDE, multiplica('7 * …')],
      hechas: [1, 0],
      luce: ['s/1', 'pila/1'],
    },
    { pila: [PIDE, multiplica('7 * 7')], luce: ['r/der', 'pila/1'] },
    { ...HECHA, pila: [PIDE], hechas: [1, 1], luce: ['r/2'] },
    { pila: [imprime('49')], luce: ['pila/0', 'pila/izq'] },
  ),
  'nadie-la-pide': seguir(
    SIN_EMPEZAR,
    { pila: [{ dice: 'a, b', pieza: 'quien-pide' }], luce: ['pila/0', 'pila/izq', 'pila/der'] },
    {
      nodos: {
        r: solo(r(CUADRADO)),
        s: solo(s(SUMA)),
        p: solo(p(PRIMERO)),
        c: solo(c(DOS_POR_OCHO)),
        d: solo(d(ENTRE_CERO)),
      },
      cables: { 'pila/izq': null, 'pila/der': null },
      pila: [],
      luce: ['s/0', 'r/izq'],
    },
    {
      nodos: { r: solo(r()), s: solo(s()), p: solo(p()), c: solo(c()), d: VACIA },
      cables: { 'r/izq': null, 'p/izq': null, 'p/der': null },
      luce: ['d/peana'],
    },
  ),
  copiada: seguir(
    PEDIDA,
    {
      nodos: { r: r(CUADRADO, PRODUCTO), s: deUna(SUMA), s2: deOtra(SUMA) },
      cables: { 'r/der': cable('s2', 'der', 'flecha-derecha') },
      luce: ['r/1', 's/0', 's2/0'],
    },
    {
      nodos: { s: deUna(SUMA, SIETE) },
      pila: [PIDE, multiplica('7 * …')],
      hechas: [1, 0],
      luce: ['s/1', 'pila/1', 'r/izq'],
    },
    {
      nodos: { s2: deOtra(SUMA, SIETE) },
      pila: [PIDE, multiplica('7 * 7')],
      hechas: [2, 0],
      luce: ['s2/1', 'pila/1', 'r/der'],
    },
    {
      ...HECHA,
      nodos: { ...HECHA.nodos, s: solo(deUna(SUMA, SIETE)), s2: solo(deOtra(SUMA, SIETE)) },
      hechas: [2, 1],
      luce: ['r/2', 'pila/0'],
    },
  ),
  'sin-escribirlo': seguir(
    PEDIDA,
    { ...APLICADA, luce: ['r/1', 'r/izq', 'r/der'] },
    { pila: [PIDE, multiplica('7 * …')], hechas: [1, 0], luce: ['r/izq', 'pila/1'] },
    { pila: [PIDE, multiplica('7 * 7')], hechas: [2, 0], luce: ['r/der', 'pila/1'] },
    {
      ...HECHA,
      nodos: { ...HECHA.nodos, s: solo(s(SUMA)) },
      hechas: [2, 1],
      luce: ['r/2', 'pila/0'],
    },
  ),
  'por-valor': seguir(
    SIN_EMPEZAR,
    {
      nodos: { s: s(SUMA, SIETE) },
      pila: [PIDE, { dice: 'cuadrado(7)', pieza: 'raiz' }],
      hechas: [1, 0],
      luce: ['s/1', 'pila/1'],
    },
    { ...HECHA, hechas: [1, 1], luce: ['r/1', 'r/2'] },
    {
      nodos: { c: c(DOS_POR_OCHO, DIECISEIS) },
      pila: [PIDE, { dice: '(16, …)', pieza: 'primero' }],
      hechas: [1, 2],
      luce: ['c/1', 'pila/1'],
    },
    { nodos: { d: d(ENTRE_CERO, ERROR) }, luce: ['d/1'] },
  ),
  'cuadrado-de-cuadrado': seguir(
    PEDIDA,
    {
      nodos: { r: FUERA(CUADRADO), m: DENTRO(CUADRADO), s: ABAJO(SUMA) },
      cables: { 'r/izq': cable('m', 'der', 'flecha-izquierda'), 'm/izq': UNA_X },
      rotulos: { izquierda: 'cuadrado(cuadrado(3 + 4))' },
      luce: ['r/0', 'm/0'],
    },
    {
      nodos: { r: FUERA(CUADRADO, PRODUCTO) },
      cables: { 'r/der': cable('m', 'der', 'flecha-derecha', 0.3) },
      luce: ['r/1', 'r/izq', 'r/der'],
    },
    {
      nodos: { m: DENTRO(CUADRADO, PRODUCTO) },
      cables: { 'm/der': OTRA_X },
      pila: [PIDE, multiplica('… * …'), multiplica('… * …')],
      luce: ['s/0', 'm/izq', 'm/der', 'pila/1', 'pila/2'],
    },
    {
      nodos: { m: DENTRO(CUADRADO, PRODUCTO, valor(49, 'raiz')), s: solo(ABAJO(SUMA, SIETE)) },
      cables: { 'm/izq': null, 'm/der': null },
      pila: [PIDE, multiplica('49 * …')],
      hechas: [1, 1],
      luce: ['s/1', 'm/2', 'pila/1'],
    },
    {
      nodos: {
        r: FUERA(CUADRADO, PRODUCTO, valor(2401, 'raiz')),
        m: solo(DENTRO(CUADRADO, PRODUCTO, valor(49, 'raiz'))),
      },
      cables: SIN_CABLES,
      pila: [imprime('2401')],
      hechas: [1, 2],
      luce: ['r/2', 'pila/0'],
    },
  ),
  'cuatro-que-esperan': seguir(
    PEDIDA,
    {
      nodos: {
        ...SIN_CUADRADO,
        t4: EN_ZIGZAG.t4(MAS_4),
        t3: EN_ZIGZAG.t3(MAS_3),
        t2: EN_ZIGZAG.t2(MAS_2),
        t1: EN_ZIGZAG.t1(LA_PRIMERA),
      },
      cables: {
        ...SIN_CABLES,
        'pila/izq': cable('t4', 'der', 'quien-pide'),
        't4/izq': cable('t3', 'izq', 'suma'),
        't3/izq': cable('t2', 'der', 'suma'),
        't2/izq': cable('t1', 'izq', 'suma'),
      },
      rotulos: { izquierda: '0 + 1 + 2 + 3 + 4' },
      luce: ['t4/0', 't3/0', 't2/0', 't1/0'],
    },
    {
      pila: [PIDE, ...suman('… + 4', '… + 3', '… + 2')],
      luce: ['pila/1', 'pila/2', 'pila/3'],
    },
    {
      nodos: {
        t4: EN_ZIGZAG.t4(MAS_4, valor(10, 'siete')),
        t3: solo(EN_ZIGZAG.t3(MAS_3, valor(6, 'siete'))),
        t2: solo(EN_ZIGZAG.t2(MAS_2, valor(3, 'siete'))),
        t1: solo(EN_ZIGZAG.t1(LA_PRIMERA, valor(1, 'siete'))),
      },
      cables: { 't4/izq': null, 't3/izq': null, 't2/izq': null },
      pila: [imprime('10')],
      hechas: [4, 0],
      luce: ['t4/1', 't3/1', 't2/1', 't1/1'],
    },
  ),
  'se-necesita-a-si-misma': seguir(
    PEDIDA,
    {
      nodos: { ...SIN_CUADRADO, a: A(UNO_MAS_A) },
      cables: {
        ...SIN_CABLES,
        'pila/izq': cable('a', 'der', 'quien-pide'),
        'a/der': cable('a', 'izq', 'suma', DE_VUELTA),
      },
      rotulos: { izquierda: 'a = 1 + a' },
      luce: ['a/0', 'a/der'],
    },
    {
      pila: [PIDE, ...suman('1 + …', '1 + …', '1 + …', '1 + …')],
      luce: ['pila/1', 'pila/2', 'pila/3', 'pila/4'],
    },
    {
      nodos: { a: A(UNO_MAS_A, EN_ELLO) },
      cables: { 'a/der': null },
      pila: [PIDE, ...suman('1 + …')],
      luce: ['a/1'],
    },
  ),
  'lista-de-unos': seguir(
    PEDIDA,
    {
      nodos: { ...SIN_CUADRADO, u: UNOS(cuenta('1, resto', 'flecha-derecha')) },
      cables: {
        ...SIN_CABLES,
        'pila/izq': cable('u', 'der', 'quien-pide'),
        'u/der': cable('u', 'izq', 'flecha-derecha', DE_VUELTA),
      },
      rotulos: { izquierda: 'unos.resto = unos' },
      luce: ['u/0', 'u/der'],
    },
    { pila: [imprime('1, 1, 1')], luce: ['pila/0', 'u/der'] },
  ),
  'por-la-indireccion': seguir(
    SIN_MIRAR,
    { luce: ['p/0', 'p/izq', 'p/der'] },
    {
      nodos: { p: p(PRIMERO, ALLI), d: solo(d(ENTRE_CERO)) },
      cables: { 'p/izq': cable('c', 'der', 'indireccion'), 'p/der': null },
      luce: ['p/1', 'p/izq'],
    },
    {
      nodos: { c: c(DOS_POR_OCHO, DIECISEIS) },
      pila: [imprime('16')],
      hechas: [0, 1],
      luce: ['c/1', 'p/izq'],
    },
    { nodos: { d: VACIA }, luce: ['d/peana'] },
  ),
  'primero-se-calcula': seguir(
    SIN_MIRAR,
    {
      nodos: { c: c(DOS_POR_OCHO, DIECISEIS) },
      pila: [PIDE, { dice: 'raíz = 16', pieza: 'primero' }],
      hechas: [0, 1],
      luce: ['c/1', 'p/izq', 'pila/1'],
    },
    {
      nodos: {
        p: p(PRIMERO, valor(16, 'primero')),
        c: solo(c(DOS_POR_OCHO, DIECISEIS)),
        d: solo(d(ENTRE_CERO)),
      },
      cables: { 'p/izq': null, 'p/der': null },
      pila: [imprime('16')],
      luce: ['p/1'],
    },
  ),
  'la-cuenta-copiada': seguir(
    SIN_MIRAR,
    {
      nodos: { p: COPIA(PRIMERO), c: DE_LOS_DOS(DOS_POR_OCHO), q: EL_OTRO(Y_MAS_UNO), d: null },
      cables: {
        'pila/der-otro': cable('q', 'izq', 'quien-pide'),
        'p/izq': cable('c', 'izq', 'primero'),
        'p/der': null,
        'q/der': cable('c', 'izq', 'cuenta'),
      },
      rotulos: { derecha: 'primero(y, 1 / 0), y + 1' },
      luce: ['c/0', 'p/izq', 'q/der'],
    },
    { nodos: { p: COPIA(PRIMERO, COPIADA) }, cables: { 'p/izq': null }, luce: ['p/1', 'c/0'] },
    {
      nodos: { p: COPIA(PRIMERO, COPIADA, valor(16, 'primero')) },
      pila: [imprime('16, …')],
      hechas: [0, 1],
      luce: ['p/2'],
    },
    {
      nodos: { c: solo(DE_LOS_DOS(DOS_POR_OCHO, DIECISEIS)), q: EL_OTRO(Y_MAS_UNO, valor(17, 'cuenta')) },
      cables: { 'q/der': null },
      pila: [imprime('16, 17')],
      hechas: [1, 2],
      luce: ['c/1', 'q/1'],
    },
  ),
  'dos-seguidas': seguir(
    SIN_MIRAR,
    {
      nodos: {
        p: DE_FUERA(PRIMERO, ALLI),
        q: DE_DENTRO(PRIMERO, ALLI),
        c: LA_SUYA(DOS_POR_OCHO, DIECISEIS),
        d: null,
      },
      cables: {
        'p/izq': null,
        'p/der': cable('q', 'der', 'indireccion'),
        'q/izq': cable('c', 'der', 'indireccion'),
      },
      pila: [imprime('16')],
      hechas: [0, 1],
      rotulos: { derecha: 'primero(primero(2 * 8, 5), 6)' },
      luce: ['p/1', 'q/1', 'p/der', 'q/izq'],
    },
    {
      nodos: { p: solo(DE_FUERA(PRIMERO, ALLI)), q: solo(DE_DENTRO(PRIMERO, ALLI)) },
      cables: { 'p/der': null, 'q/izq': null, 'pila/der': cable('c', 'izq', 'quien-pide') },
      luce: ['p/1', 'q/1', 'pila/der'],
    },
  ),
  'pedir-la-division': seguir(
    SIN_MIRAR,
    { nodos: { p: p(SEGUNDO) }, rotulos: { derecha: 'segundo(2 * 8, 1 / 0)' }, luce: ['p/0', 'p/der'] },
    {
      nodos: { p: p(SEGUNDO, ALLI), c: solo(c(DOS_POR_OCHO)), d: d(ENTRE_CERO, ERROR) },
      cables: { 'p/izq': null, 'p/der': cable('d', 'izq', 'indireccion') },
      luce: ['d/1', 'p/der'],
    },
  ),
};
export const estadoDelPaso = pasosDe<Estado>(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Los nodos ---- */

const SUELO = 0.5;
const CUERPO = 1.35;
/** Lo que se ve de una ficha por encima de la que tiene delante. */
const RENGLON = 1.6;
const PEANA = { alto: 0.55, fondo: 2.5, sobra: 0.5 } as const;
const OREJA = { ancho: 1, alto: 0.4, fondo: 1.4 } as const;
const FICHA = { grueso: 0.16, paso: 0.6, echada: 10 } as const;
const LADO = { izq: -1, der: 1 } as const;

const DE_QUE: Readonly<Record<Ficha['clase'], Material>> = {
  cuenta: 'papel',
  valor: 'laca',
  indireccion: 'cobre',
  marca: 'resina',
};

const queQuepa = (texto: string, cuerpo: number, ancho: number): number =>
  Math.min(cuerpo, (cuerpo * (ancho - 0.5)) / anchoDeLetra(texto, cuerpo));

/** Lo alta que es una ficha: la primera que se pone, la que más, para que se vea por detrás de las otras. */
const altoDe = ({ caben }: Nodo, i: number): number => RENGLON * (caben - i);
/** El canto de abajo de su espalda. */
const pieDe = ({ en: [x, z] }: Nodo, i: number): V3 => [
  x,
  SUELO + PEANA.alto,
  z - PEANA.fondo / 2 + 0.45 + i * FICHA.paso,
];
const orejaDe = ({ en: [x, z], ancho }: Nodo, lado: Lado): V3 => [
  x + LADO[lado] * ((ancho + PEANA.sobra + OREJA.ancho) / 2),
  SUELO,
  z,
];

type Luz = (id: string) => number;

/** Una ficha de pie, con lo que dice arriba, que es lo que asoma cuando le ponen otra delante. */
function ficha(id: string, suyo: Nodo, i: number, { dice, pieza, clase }: Ficha, luz: number): Solido {
  const alto = altoDe(suyo, i);
  return {
    ...dePie(id, pieza, pieDe(suyo, i), [suyo.ancho, alto, FICHA.grueso], DE_QUE[clase], {
      echada: FICHA.echada,
      luz,
      tono: suyo.suelto === true ? -0.35 : 0,
      aparte: [0, 0.9 + i * 0.5, i * 1.1],
    }),
    impresos: [
      letra(
        dice,
        queQuepa(dice, CUERPO, suyo.ancho),
        [0, (RENGLON - alto) / 2],
        clase === 'marca' ? { tinta: 'claro' } : {},
      ),
    ],
  };
}

function dibujado(id: string, suyo: Nodo, luz: Luz): readonly Solido[] {
  const { en, ancho, pieza: de, fichas, suelto } = suyo;
  const [x, z] = en;
  const tono = suelto === true ? { tono: 0.25 } : {};
  return [
    caja(`${id}/peana`, de, [x, SUELO, z], [ancho + PEANA.sobra, PEANA.alto, PEANA.fondo], 'resina', {
      ...tono,
      luz: luz(`${id}/peana`),
    }),
    ...(['izq', 'der'] as const).map((lado) =>
      caja(
        `${id}/oreja-${lado}`,
        de,
        orejaDe(suyo, lado),
        [OREJA.ancho, OREJA.alto, OREJA.fondo],
        'aluminio',
        tono,
      ),
    ),
    ...fichas.map((una, i) => ficha(`${id}/${String(i)}`, suyo, i, una, luz(`${id}/${String(i)}`))),
  ];
}

/* ---- La pila ---- */

const ESCALON = { ancho: 8, alto: 0.7, fondo: 1.5, cuantos: 5 } as const;
const ESPERA = { alto: 1.45, cuerpo: 1.25 } as const;
/** El borde de atrás del escalón de arriba. */
const PILA_ATRAS = -4.4;
const escalonDe = (i: number): V3 => [
  0,
  SUELO + (ESCALON.cuantos - i) * ESCALON.alto,
  PILA_ATRAS + (i + 0.5) * ESCALON.fondo,
];
const laEscalera: readonly Solido[] = Array.from({ length: ESCALON.cuantos }, (_, i) => {
  const [x, y, z] = escalonDe(i);
  return caja(
    `pila/escalon-${String(i)}`,
    'quien-pide',
    [x, SUELO, z],
    [ESCALON.ancho, y - SUELO, ESCALON.fondo],
    'ceramica',
    { tono: i % 2 === 0 ? 0 : -0.1 },
  );
});
const ANCHO_DE_LA_PILA = ESCALON.ancho - 0.8;

function laPila({ pila, hechas: [sumas, productos] }: Estado, luz: Luz): readonly Solido[] {
  return [
    ...laEscalera,
    ...pila.map(({ dice, pieza }, i) => {
      const [x, y, z] = escalonDe(i);
      const id = `pila/${String(i)}`;
      return dePie(id, pieza, [x, y, z - 0.35], [ANCHO_DE_LA_PILA, ESPERA.alto, FICHA.grueso], 'papel', {
        renglones: [dice],
        cuerpo: queQuepa(dice, ESPERA.cuerpo, ANCHO_DE_LA_PILA),
        echada: FICHA.echada,
        luz: luz(id),
        aparte: [0, 0.8, 0.3 * i],
      });
    }),
    // Cuántas operaciones se llevan hechas, que es lo que hay que comparar entre un caso y otro.
    enCuesta(
      caja('marcador', null, [0, SUELO, 6.8], [ESCALON.ancho, 0.3, 3.6], 'plastico', {
        impresos: [`sumas: ${String(sumas)}`, `productos: ${String(productos)}`].map((renglon, i) =>
          letra(renglon, 1.25, [0, (i - 0.5) * 1.6], { tinta: 'claro' }),
        ),
      }),
      20,
    ),
  ];
}

/* ---- Los cables ---- */

const GRUESO = 0.15;
/** Hasta dónde se aparta del centro de la ficha el sitio del que sale un cable. */
const SALE = 2.7;
/** Lo que deja hasta la orilla. El que se va hacia atrás o vuelve a su nodo sale casi del canto, y así no la atraviesa. */
const ORILLA = { delante: 0.35, canto: 0.18 } as const;

/** De qué ficha salen los cables de un nodo: de la última que señala algo. */
function deQueFicha({ fichas }: Nodo): number {
  const cual = fichas.findLastIndex(({ clase }) => clase === 'cuenta' || clase === 'indireccion');
  return Math.max(0, cual);
}
function salidaDe(suyo: Nodo, lado: Lado, destino: Nodo): V3 {
  const i = deQueFicha(suyo);
  const [x, y, z] = pieDe(suyo, i);
  const alto = altoDe(suyo, i) - RENGLON * 0.86;
  const atras = (FICHA.echada * Math.PI) / 180;
  const porElCanto = destino === suyo || destino.en[1] < suyo.en[1];
  const medio = suyo.ancho / 2;
  return [
    x + LADO[lado] * (porElCanto ? medio - ORILLA.canto : Math.min(SALE, medio - ORILLA.delante)),
    y + alto * Math.cos(atras),
    z - alto * Math.sin(atras) + FICHA.grueso + 0.08,
  ];
}

function losCables({ nodos, cables }: Estado, luz: Luz): readonly Solido[] {
  return Object.entries(cables).flatMap(([id, suyo]) => {
    if (suyo === null) return [];
    const [de = '', por = ''] = id.split('/');
    const lado: Lado = por === 'izq' ? 'izq' : 'der';
    const destino = nodos[suyo.a];
    if (destino === undefined || destino === null) return [];
    const [x, , z] = orejaDe(destino, suyo.entra);
    const llega: V3 = [x, SUELO + OREJA.alto + GRUESO * 3, z];
    const aspecto = { luz: luz(id), aparte: [0, 0.9, 0.6] } as const;
    if (de === 'pila') {
      const [, y, zp] = escalonDe(0);
      const desde: V3 = [LADO[lado] * (ANCHO_DE_LA_PILA / 2 - 0.1), y + ESPERA.alto / 2, zp - 0.2];
      return flecha(id, suyo.pieza, desde, llega, { radio: GRUESO * 0.8, arco: suyo.arco }, aspecto);
    }
    const origen = nodos[de];
    if (origen === undefined || origen === null) return [];
    return flecha(
      id,
      suyo.pieza,
      salidaDe(origen, lado, destino),
      llega,
      { radio: GRUESO, arco: suyo.arco },
      aspecto,
    );
  });
}

/* ---- La mesa ---- */

const TABLERO = { ancho: 18.4, fondo: 12, z: 0.9 } as const;
const tablero = (id: 'izquierda' | 'derecha', dice: string): readonly Solido[] => {
  const x = MESA[id];
  return [
    caja(`mesa/${id}`, null, [x, 0, TABLERO.z], [TABLERO.ancho, SUELO, TABLERO.fondo], 'carton', {
      canto: 0.2,
    }),
    enCuesta(
      caja(
        `mesa/${id}/pide`,
        null,
        [x, SUELO, TABLERO.z + TABLERO.fondo / 2 - 0.2],
        [16.4, 0.2, 1.9],
        'papel',
        {
          impresos: [letra(dice, queQuepa(dice, 1.25, 16.4))],
        },
      ),
      30,
    ),
  ];
};

const solidosDe = (estado: Estado): readonly Solido[] => {
  const luz: Luz = (id) => (estado.luce.includes(id) ? 1 : 0);
  return [
    ...tablero('izquierda', estado.rotulos.izquierda),
    ...tablero('derecha', estado.rotulos.derecha),
    caja(
      'mesa/pila',
      'quien-pide',
      [0, 0, TABLERO.z],
      [ESCALON.ancho + 0.8, SUELO, TABLERO.fondo],
      'carton',
      {
        tono: -0.12,
        canto: 0.2,
      },
    ),
    ...laPila(estado, luz),
    ...Object.entries(estado.nodos).flatMap(([id, suyo]) => (suyo === null ? [] : dibujado(id, suyo, luz))),
    ...losCables(estado, luz),
  ];
};

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 36 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
