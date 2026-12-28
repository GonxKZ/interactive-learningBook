/**
 * Cinco islas, una por década, de la más antigua a la más nueva, y un hilo por cada cosa que un lenguaje reconoce haber
 * tomado de otro. Los hilos pasan entre las fichas, por los huecos que quedan de una fila a la siguiente.
 *
 * Dentro de cada isla están cerca los que tienen que ver: arriba, lo que lleva a JavaScript; en medio, lo que lleva a Rust,
 * y abajo, la familia de C.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const ISLAS = [
  {
    id: 'antes-de-1970',
    nombre: 'antes de 1970',
    son: { simula: 'Simula', lisp: 'Lisp', algol: 'ALGOL 60', bcpl: 'BCPL' },
  },
  {
    id: 'los-setenta',
    nombre: 'los setenta',
    son: { smalltalk: 'Smalltalk', scheme: 'Scheme', ml: 'ML', csp: 'CSP', pascal: 'Pascal', c: 'C' },
  },
  {
    id: 'los-ochenta',
    nombre: 'los ochenta',
    son: {
      self: 'Self',
      haskell: 'Haskell',
      erlang: 'Erlang',
      newsqueak: 'Newsqueak',
      abc: 'ABC',
      cpp: 'C++',
    },
  },
  {
    id: 'los-noventa',
    nombre: 'los noventa',
    son: { javascript: 'JavaScript', java: 'Java', python: 'Python' },
  },
  { id: 'desde-2000', nombre: 'desde 2000', son: { rust: 'Rust', go: 'Go' } },
] as const;
/** La fila de cada uno, contada desde atrás. */
const FILA: Readonly<Record<string, number>> = {
  simula: 0,
  lisp: 1,
  algol: 2,
  bcpl: 5,
  smalltalk: 0,
  scheme: 1,
  ml: 2,
  csp: 3,
  pascal: 4,
  c: 5,
  self: 0,
  haskell: 1,
  erlang: 2,
  newsqueak: 3,
  abc: 4,
  cpp: 5,
  javascript: 0,
  java: 2,
  python: 4,
  rust: 1.6,
  go: 4,
};

/**
 * De quién a quién. `por` es la fila por la que se cruza cada isla que hay en medio, y `sale` y `llega`, cuánto se aparta
 * del centro de la ficha, para que no salgan todos del mismo punto.
 */
interface Hilo {
  readonly de: string;
  readonly a: string;
  readonly por?: readonly number[];
  readonly sale?: number;
  readonly llega?: number;
}
const HILOS: readonly Hilo[] = [
  { de: 'algol', a: 'simula', sale: -0.35 },
  { de: 'algol', a: 'pascal', sale: 0.2, llega: -0.2 },
  { de: 'bcpl', a: 'c', sale: -0.1, llega: 0 },
  { de: 'lisp', a: 'scheme' },
  { de: 'simula', a: 'smalltalk', sale: -0.2 },
  { de: 'simula', a: 'cpp', por: [4.5], sale: 0.35, llega: -0.4 },
  { de: 'bcpl', a: 'cpp', por: [5.55], sale: 0.4, llega: 0.5 },
  { de: 'smalltalk', a: 'self', sale: -0.2 },
  { de: 'smalltalk', a: 'java', por: [0.42], sale: 0.35, llega: -0.4 },
  { de: 'scheme', a: 'javascript', por: [0.58], sale: -0.4, llega: 0.35 },
  { de: 'scheme', a: 'rust', por: [1.5, 1], sale: 0.1, llega: -0.6 },
  { de: 'ml', a: 'haskell', sale: -0.4, llega: 0.3 },
  { de: 'ml', a: 'rust', por: [2.5, 1.35], sale: 0.3, llega: -0.15 },
  { de: 'csp', a: 'go', por: [3.42, 3.2], sale: 0.1, llega: -0.5 },
  { de: 'pascal', a: 'go', por: [3.58, 3.4], sale: -0.3, llega: -0.1 },
  { de: 'c', a: 'cpp', sale: -0.15, llega: -0.1 },
  { de: 'cpp', a: 'c', sale: 0.25, llega: 0.3 },
  { de: 'c', a: 'python', por: [4.42], sale: -0.5, llega: 0.3 },
  { de: 'c', a: 'go', por: [4.58, 4.6], sale: -0.33, llega: 0.4 },
  { de: 'self', a: 'javascript', sale: -0.1, llega: -0.1 },
  { de: 'haskell', a: 'rust', por: [1.18], sale: 0.2, llega: -0.38 },
  { de: 'erlang', a: 'rust', por: [2.6], sale: 0.2, llega: 0.1 },
  { de: 'newsqueak', a: 'rust', por: [2.78], sale: -0.1, llega: 0.33 },
  { de: 'abc', a: 'python', sale: 0, llega: -0.1 },
  { de: 'cpp', a: 'java', sale: -0.5, llega: 0.4 },
  { de: 'cpp', a: 'rust', por: [3], sale: -0.25, llega: 0.6 },
  { de: 'java', a: 'javascript', sale: -0.35 },
  { de: 'python', a: 'javascript', sale: -0.35 },
];

export interface Estado {
  readonly habla?: string;
  /** Los hilos encendidos: «ml-rust». */
  readonly hilos: readonly string[];
}
export const REPOSO: Estado = { hilos: [] };
const DE_RUST = ['ml', 'haskell', 'newsqueak', 'erlang', 'scheme', 'cpp'] as const;
const DE_JAVASCRIPT = ['scheme', 'java', 'self'] as const;
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'lo-que-tomo-rust': [
    ...DE_RUST.map((de) => ({ habla: de, hilos: [`${de}-rust`] })),
    { habla: 'rust', hilos: DE_RUST.map((de) => `${de}-rust`) },
  ],
  'de-bcpl-a-go': [
    { habla: 'bcpl', hilos: [] },
    { habla: 'c', hilos: ['bcpl-c'] },
    { habla: 'cpp', hilos: ['bcpl-c', 'c-cpp', 'bcpl-cpp'] },
    { habla: 'go', hilos: ['bcpl-c', 'c-go'] },
    { habla: 'pascal', hilos: ['algol-pascal', 'pascal-go'] },
  ],
  'los-padres-de-javascript': [
    ...DE_JAVASCRIPT.map((de) => ({ habla: de, hilos: [`${de}-javascript`] })),
    { habla: 'javascript', hilos: DE_JAVASCRIPT.map((de) => `${de}-javascript`) },
    { habla: 'python', hilos: ['python-javascript'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.35;
const FICHA = { ancho: 6.5, alto: 0.5, fondo: 1.85 } as const;
const ISLA = 7.5;
const PASO = ISLA + 2.9;
const ENTRE_FILAS = 3;
const xDe = (isla: number): number => (isla - (ISLAS.length - 1) / 2) * PASO;
const zDe = (fila: number): number => -6.2 + fila * ENTRE_FILAS;
const DETRAS = zDe(0) - 3.2;
const DELANTE = zDe(5) + 2.1;

const islaDe = (cual: string): number => ISLAS.findIndex(({ son }) => Object.hasOwn(son, cual));
const piezaDe = (cual: string): string => `${ISLAS[islaDe(cual)]?.id ?? ''}/${cual}`;

function islas({ habla }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0.9, 0.9], turno: 0.3 };
  return ISLAS.flatMap(({ id, nombre, son }, i) => [
    caja(id, id, [xDe(i), 0, (DETRAS + DELANTE) / 2], [ISLA, SUELO, DELANTE - DETRAS], 'carton'),
    caja(`nombre-${id}`, null, [xDe(i), SUELO, DETRAS + 1], [ISLA - 0.4, 0.02, 1.5], 'carton', {
      impresos: [letra(nombre, 1.32, [0, 0], { letra: 'interfaz' })],
    }),
    ...Object.entries(son).map(([cual, dice]) =>
      caja(
        `ficha-${cual}`,
        `${id}/${cual}`,
        [xDe(i), SUELO, zDe(FILA[cual] ?? 0)],
        [FICHA.ancho, FICHA.alto, FICHA.fondo],
        'papel',
        { ...mas, luz: habla === cual ? 1 : 0, impresos: [letra(dice, CUERPO)] },
      ),
    ),
  ]);
}

/** Por dónde va un hilo: del borde derecho de una ficha al izquierdo de otra, pasando entre las filas de las de en medio. */
function camino({ de, a, por = [], sale = 0, llega = 0 }: Hilo): readonly V3[] {
  const [i, j] = [islaDe(de), islaDe(a)];
  const [z0, z1] = [zDe(FILA[de] ?? 0) + sale, zDe(FILA[a] ?? 0) + llega];
  const alto = SUELO + 0.3;
  const medio = FICHA.ancho / 2;
  if (i === j) {
    // En la misma isla, por el pasillo de su derecha. Los más largos, más afuera.
    const fuera = xDe(i) + medio + 0.55 + Math.abs(z1 - z0) * 0.09;
    return [
      [xDe(i) + medio, alto, z0],
      [fuera, alto, z0 - 0.5],
      [fuera, alto, z1 + 0.8],
      [xDe(i) + medio, alto, z1 + 0.35],
    ];
  }
  const hacia = Math.sign(j - i);
  return [
    [xDe(i) + hacia * medio, alto, z0],
    ...por.flatMap((fila, k): readonly V3[] => {
      const x = xDe(i + hacia * (k + 1));
      return [
        [x - hacia * (medio + 0.35), alto, zDe(fila)],
        [x + hacia * (medio + 0.35), alto, zDe(fila)],
      ];
    }),
    [xDe(j) - hacia * medio, alto, z1],
  ];
}

const hilos = ({ hilos: encendidos }: Estado): readonly Solido[] =>
  HILOS.flatMap((hilo): readonly Solido[] => {
    const id = `${hilo.de}-${hilo.a}`;
    const luz = encendidos.includes(id) ? 1 : 0;
    // Encendido va algo más alto, y pasa por encima de los que cruza.
    const puntos = camino(hilo).map(([x, y, z]): V3 => [x, y + luz * 0.15, z]);
    const radio = luz > 0 ? 0.13 : 0.055;
    const comun = { pieza: piezaDe(hilo.a), material: 'cobre' as const, luz };
    const bola = (cual: string, [x, y, z]: V3, mide: number): Solido => ({
      ...comun,
      id: `${id}/${cual}`,
      forma: 'esfera',
      en: [x, y - mide / 2, z],
      mide: [mide, mide, mide],
    });
    return puntos
      .slice(1)
      .flatMap((hasta, k): readonly Solido[] => [
        { ...comun, id: `${id}/${String(k)}`, forma: 'hilo', en: puntos[k] ?? hasta, hasta, radio, arco: 0 },
        k === puntos.length - 2
          ? bola('punta', hasta, Math.max(0.36, radio * 4))
          : bola(`codo-${String(k)}`, hasta, 2 * radio),
      ]);
  });

const todos = (estado: Estado): readonly Solido[] => [...islas(estado), ...hilos(estado)];
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -3, altura: 58 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
