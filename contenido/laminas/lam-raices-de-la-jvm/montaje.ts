/**
 * El montón, en medio, y alrededor lo que lo sujeta: un hilo, las clases y el código en C. De cada raíz sale un cordón, y
 * todos llegan a la misma partícula, que tiene detrás sus dos vectores. A los dos nodos de delante no llega ninguno: se
 * apuntan entre ellos, y uno apunta a la partícula, que no los salva.
 *
 * En «De lo que menos dura a lo que más» las raíces se van yendo por orden, y la partícula sigue en pie con el último
 * cordón. `Particula` y `Vec2` son las del programa con el que empieza el capítulo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Raiz = 'variable' | 'operando' | 'registro' | 'objeto' | 'static' | 'llamada' | 'siempre';

export interface Estado {
  /** Las raíces que siguen ahí. */
  readonly quedan: readonly Raiz[];
  readonly mira?: Raiz | 'llega';
}

const TODAS: readonly Raiz[] = ['variable', 'operando', 'registro', 'objeto', 'static', 'llamada', 'siempre'];
/** Las que sobreviven a cualquier método, y las que hay mientras se ejecuta uno. */
const DE_FUERA: readonly Raiz[] = ['objeto', 'static', 'llamada', 'siempre'];
export const REPOSO: Estado = { quedan: TODAS };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'un-metodo': [
    { quedan: [...DE_FUERA, 'variable'], mira: 'variable' },
    { quedan: [...DE_FUERA, 'variable', 'operando'], mira: 'operando' },
    { quedan: TODAS, mira: 'registro' },
    { quedan: TODAS, mira: 'llega' },
  ],
  'lo-que-dura': [
    { quedan: TODAS, mira: 'operando' },
    { quedan: ['variable', ...DE_FUERA], mira: 'variable' },
    { quedan: ['objeto', 'static', 'siempre'], mira: 'objeto' },
    { quedan: ['static', 'siempre'], mira: 'static' },
    { quedan: ['siempre'], mira: 'siempre' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const FICHA = { alto: 0.7, fondo: 2.1 } as const;

/** La partícula, de la que cuelgan los dos vectores. */
const PARTICULA = { x: -1.6, z: -0.7, ancho: 7.4, fondo: 2.8, alto: 1.2 } as const;
const [IZQUIERDA, DERECHA] = [PARTICULA.x - PARTICULA.ancho / 2, PARTICULA.x + PARTICULA.ancho / 2];

interface DeRaiz {
  readonly raiz: Raiz;
  readonly pieza: string;
  readonly dice: string;
  readonly en: readonly [x: number, z: number];
  readonly ancho: number;
  /** De qué lado de su ficha sale el cordón, y a qué punto de la partícula llega. */
  readonly sale: readonly [x: number, z: number];
  readonly llega: readonly [x: number, z: number];
}

const DEL_HILO = [
  { raiz: 'variable', dice: 'variable' },
  { raiz: 'operando', dice: 'operando' },
  { raiz: 'registro', dice: 'registro' },
  { raiz: 'objeto', dice: 'Thread' },
] as const;

const RAICES: readonly DeRaiz[] = [
  ...DEL_HILO.map(({ raiz, dice }, i): DeRaiz => {
    const z = -3.2 + i * 2.45;
    return {
      raiz,
      pieza: `hilos/${raiz}`,
      dice,
      en: [-12.2, z],
      ancho: 6,
      sale: [-9.5, z],
      llega: [IZQUIERDA + 0.35, PARTICULA.z - 0.95 + i * 0.62],
    };
  }),
  {
    raiz: 'static',
    pieza: 'clases/static',
    dice: 'static',
    en: [5.9, -6.6],
    ancho: 4.4,
    sale: [4.6, -5.8],
    llega: [0.6, PARTICULA.z - 1.05],
  },
  {
    raiz: 'llamada',
    pieza: 'nativo/llamada',
    dice: 'JNI local',
    en: [12.4, -3.2],
    ancho: 6.4,
    sale: [9.5, -3.2],
    llega: [DERECHA - 0.35, PARTICULA.z - 0.6],
  },
  {
    raiz: 'siempre',
    pieza: 'nativo/siempre',
    dice: 'JNI global',
    en: [12.4, -0.75],
    ancho: 6.4,
    sale: [9.5, -0.75],
    llega: [DERECHA - 0.35, PARTICULA.z + 0.35],
  },
];

/** Una raíz con su cordón. Cuando se va, queda su sitio. */
function deRaiz(
  { raiz, pieza, dice, en, ancho, sale, llega }: DeRaiz,
  { quedan, mira }: Estado,
): readonly Solido[] {
  const esta = quedan.includes(raiz);
  const viva = mira === raiz;
  const delMetodo = raiz === 'variable' || raiz === 'operando' || raiz === 'registro';
  const alto = SUELO + FICHA.alto;
  return [
    caja(
      `raiz-${raiz}`,
      pieza,
      [en[0], SUELO, en[1]],
      [ancho, esta ? FICHA.alto : 0.06, FICHA.fondo],
      esta ? 'papel' : 'carton',
      {
        tono: esta ? 0 : -0.3,
        impresos: esta ? [letra(dice, 0.98)] : [],
        luz: viva ? 1 : 0,
        aparte: [0, 1, 0],
        turno: 0.4,
      },
    ),
    ...flecha(
      `raiz-${raiz}-cordon`,
      pieza,
      [sale[0], alto, sale[1]],
      [llega[0], SUELO + PARTICULA.alto, llega[1]],
      { tendida: esta, arco: 1.1, radio: 0.13 },
      { luz: !esta ? 0 : viva || (mira === 'llega' && delMetodo) ? 1 : 0.15 },
    ),
  ];
}

/** El suelo de un grupo de raíces, con su nombre en el borde. */
const grupo = (
  pieza: string,
  dice: string,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  rotulo: { readonly en: readonly [x: number, z: number]; readonly ancho: number },
): readonly Solido[] => [
  caja(`${pieza}-suelo`, pieza, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, SUELO, z1 - z0], 'carton'),
  caja(`${pieza}-rotulo`, pieza, [rotulo.en[0], SUELO, rotulo.en[1]], [rotulo.ancho, 0.3, 1.7], 'resina', {
    impresos: [letra(dice, 1, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
    aparte: [0, 1.8, 0],
    turno: 0.2,
  }),
];

function losGrupos(): readonly Solido[] {
  return [
    ...grupo('hilos', 'un hilo', [-15.6, -8.8], [-6.6, 5.6], { en: [-12.2, -5.4], ancho: 6 }),
    ...grupo('clases', 'clases', [-8.4, 8.5], [-8.1, -5.1], { en: [-5.75, -6.6], ancho: 4.5 }),
    caja(
      'clases-cargador',
      'clases/cargador',
      [-0.45, SUELO, -6.6],
      [5.3, FICHA.alto, FICHA.fondo],
      'papel',
      {
        impresos: [letra('cargador', 0.98)],
        aparte: [0, 1.4, 0],
        turno: 0.4,
      },
    ),
    ...grupo('nativo', 'código en C', [8.9, 15.9], [-6.6, 0.8], { en: [12.4, -5.4], ancho: 6.4 }),
  ];
}

const VECTORES = [-4.2, 1] as const;
const NODOS = { z: 6.2, izquierdo: 0.1, derecho: 5.5, ancho: 3.5 } as const;

function elMonton({ mira, quedan }: Estado): readonly Solido[] {
  const luz = mira === 'llega' ? 1 : quedan.length === 1 ? 0.5 : 0;
  const arriba = SUELO + PARTICULA.alto;
  const nodo = (id: string, x: number): Solido =>
    caja(id, 'monton/no-llega', [x, SUELO, NODOS.z], [NODOS.ancho, 0.4, 2.2], 'carton', {
      tono: -0.2,
      impresos: [letra('Nodo', 1)],
      aparte: [0, 1, 0],
      turno: 0.3,
    });
  const entre = (id: string, de: V3, a: V3): readonly Solido[] =>
    flecha(id, 'monton/no-llega', de, a, { arco: 0.9, radio: 0.1, material: 'electrodo' }, { luz: 0 });
  const alto = SUELO + 0.4;
  return [
    caja('monton-suelo', 'monton', [0.1, 0, 1.85], [15.4, SUELO, 12.3], 'resina', { tono: 0.1 }),
    caja('monton-rotulo', 'monton', [-5, SUELO, 6.9], [4.6, 0.06, 1.6], 'papel', {
      impresos: [letra('montón', 1.05, [0, 0], { letra: 'interfaz' })],
    }),
    caja(
      'particula',
      'monton/llega',
      [PARTICULA.x, SUELO, PARTICULA.z],
      [PARTICULA.ancho, PARTICULA.alto, PARTICULA.fondo],
      'ceramica',
      { impresos: [letra('Particula', 1.05)], luz, aparte: [0, 1.4, 0], turno: 0.4 },
    ),
    ...VECTORES.flatMap((x, i) => [
      caja(`vector-${String(i)}`, 'monton/llega', [x, SUELO, 3.1], [3.7, 0.9, 2.1], 'ceramica', {
        impresos: [letra('Vec2', 1.05)],
        luz: luz * 0.5,
        aparte: [0, 1, 0],
        turno: 0.3,
      }),
      ...flecha(
        `particula-a-vector-${String(i)}`,
        'monton/llega',
        [x, arriba, PARTICULA.z + 1],
        [x, SUELO + 0.9, 2.4],
        { arco: 0.7, radio: 0.11 },
        { luz: Math.max(luz, 0.15) },
      ),
    ]),
    nodo('nodo-izquierdo', NODOS.izquierdo),
    nodo('nodo-derecho', NODOS.derecho),
    ...entre(
      'nodo-va',
      [NODOS.izquierdo + NODOS.ancho / 2 - 0.35, alto, NODOS.z - 0.55],
      [NODOS.derecho - NODOS.ancho / 2 + 0.35, alto, NODOS.z - 0.55],
    ),
    ...entre(
      'nodo-vuelve',
      [NODOS.derecho - NODOS.ancho / 2 + 0.35, alto, NODOS.z + 0.6],
      [NODOS.izquierdo + NODOS.ancho / 2 - 0.35, alto, NODOS.z + 0.6],
    ),
    ...entre('nodo-a-particula', [NODOS.derecho - 0.3, alto, NODOS.z - 0.8], [DERECHA - 0.35, arriba, 0.35]),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...losGrupos(),
  ...elMonton(estado),
  ...RAICES.flatMap((una) => deRaiz(una, estado)),
  // El cargador tiene a la clase, y la clase, a sus variables.
  ...flecha(
    'cargador-a-static',
    'clases/cargador',
    [1.9, SUELO + FICHA.alto, -6.6],
    [3.85, SUELO + FICHA.alto, -6.6],
    { tendida: estado.quedan.includes('static'), arco: 0.6, radio: 0.09, material: 'electrodo' },
    { luz: 0 },
  ),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
