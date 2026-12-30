/**
 * Seis depósitos, cada uno más bajo que el anterior, y los tubos que los unen. Un tubo es un haz con tantos caños como
 * litros caben, y los que llevan agua se distinguen de los que van vacíos. Por encima de cada haz van las flechas de la
 * red residual: hacia delante por los caños vacíos y hacia atrás por los llenos.
 *
 * La mesa está cortada en dos. Al llegar al corte se separa, y solo quedan tres haces entre un lado y el otro.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Punto = readonly [x: number, z: number];
interface Nudo {
  readonly nombre: string;
  readonly en: Punto;
  readonly alto: number;
  /** A qué lado del corte cae. */
  readonly lado: 'presa' | 'villa';
}
const NUDOS = {
  presa: { nombre: 'Presa', en: [-18.4, 0], alto: 2.3, lado: 'presa' },
  arco: { nombre: 'Arco', en: [-7.4, -6.2], alto: 1.8, lado: 'presa' },
  canal: { nombre: 'Canal', en: [-9.4, 6.2], alto: 1.7, lado: 'presa' },
  dique: { nombre: 'Dique', en: [3.6, 6.4], alto: 1.1, lado: 'presa' },
  balsa: { nombre: 'Balsa', en: [8.4, -6.2], alto: 1.4, lado: 'villa' },
  villa: { nombre: 'Villa', en: [18.4, 2.2], alto: 0.6, lado: 'villa' },
} as const satisfies Record<string, Nudo>;
type IdNudo = keyof typeof NUDOS;

/** Lo que pasa por cada tubo y lo que cabe, en litros por segundo, y dónde va su cartel. */
const TUBOS = [
  { de: 'presa', a: 'arco', lleva: 4, cabe: 4, cartel: [-17.6, -7.6] },
  { de: 'presa', a: 'canal', lleva: 2, cabe: 3, cartel: [-17.6, 6.6] },
  { de: 'arco', a: 'dique', lleva: 1, cabe: 4, cartel: [-5.6, 0.7] },
  { de: 'arco', a: 'balsa', lleva: 3, cabe: 3, cartel: [-2, -10.2] },
  { de: 'canal', a: 'dique', lleva: 2, cabe: 3, cartel: [-3, 9.4] },
  { de: 'balsa', a: 'dique', lleva: 0, cabe: 2, cartel: [10.2, 0.4] },
  { de: 'dique', a: 'villa', lleva: 3, cabe: 3, cartel: [15.2, 8.2] },
  { de: 'balsa', a: 'villa', lleva: 3, cabe: 4, cartel: [17.4, -6.6] },
] as const satisfies readonly {
  readonly de: IdNudo;
  readonly a: IdNudo;
  readonly lleva: number;
  readonly cabe: number;
  readonly cartel: Punto;
}[];
type Tubo = (typeof TUBOS)[number];

export interface Estado {
  /** Los nudos a los que ya se ha llegado buscando otro camino. */
  readonly alcanzados: readonly IdNudo[];
  /** Las flechas de la red residual por las que se ha pasado. */
  readonly camino: readonly string[];
  readonly residual: boolean;
  readonly separada: boolean;
  /** Las piezas encendidas. */
  readonly luz: readonly string[];
}

export const REPOSO: Estado = { alcanzados: [], camino: [], residual: true, separada: true, luz: [] };
const JUNTA: Estado = { ...REPOSO, separada: false };
const TODOS_LOS_DE_AQUI = ['presa', 'canal', 'dique', 'arco'] as const;
const HASTA_ARCO = ['residual/presa-canal', 'residual/canal-dique', 'residual/dique-arco'];
const CORTADA: Estado = { ...REPOSO, residual: false };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'hasta-donde': [
    { ...JUNTA, alcanzados: ['presa'], luz: ['red/presa', 'red/presa-arco'] },
    ...[1, 2, 3].map((cuantos) => ({
      ...JUNTA,
      alcanzados: TODOS_LOS_DE_AQUI.slice(0, cuantos + 1),
      camino: HASTA_ARCO.slice(0, cuantos),
      luz: HASTA_ARCO.slice(cuantos - 1, cuantos),
    })),
    { ...JUNTA, alcanzados: TODOS_LOS_DE_AQUI, camino: HASTA_ARCO, luz: ['red/arco-balsa'] },
    { ...REPOSO, alcanzados: TODOS_LOS_DE_AQUI, luz: ['corte'] },
  ],
  'por-que-basta': [
    { ...CORTADA, luz: ['red/arco-balsa'] },
    { ...CORTADA, luz: ['red/dique-villa'] },
    { ...CORTADA, luz: ['red/balsa-dique'] },
    { ...CORTADA, luz: ['red/villa', 'red/arco-balsa', 'red/dique-villa', 'corte'] },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.35;
const RADIO = 2.75;
/** Lo que se aparta el lado de la villa. */
const SEPARA = { juntas: 0.35, abiertas: 3.2 } as const;

const corrido = ({ separada }: Estado, lado: Nudo['lado']): number =>
  lado === 'presa' ? 0 : separada ? SEPARA.abiertas : SEPARA.juntas;
const sitioDe = (id: IdNudo, estado: Estado): V3 => {
  const { en, alto, lado } = NUDOS[id];
  return [en[0] + corrido(estado, lado), SUELO + alto, en[1]];
};
const encendida = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);

const depositos = (estado: Estado): readonly Solido[] =>
  (['presa', 'arco', 'canal', 'dique', 'balsa', 'villa'] as const).map((id): Solido => {
    const [x, y, z] = sitioDe(id, estado);
    const llega = estado.alcanzados.includes(id);
    return {
      id,
      pieza: `red/${id}`,
      forma: 'cilindro',
      en: [x, SUELO, z],
      mide: [2 * RADIO, y - SUELO, 2 * RADIO],
      material: llega ? 'dato' : 'papel',
      luz: Math.max(encendida(estado, `red/${id}`), llega ? 0.45 : 0),
      impresos: [letra(NUDOS[id].nombre, 1.55, [0, 0], { letra: 'interfaz' })],
    };
  });

/** Los dos extremos de un tubo, en el borde de sus depósitos, y hacia dónde queda su lado. */
function extremos(
  { de, a }: Tubo,
  estado: Estado,
): { readonly de: V3; readonly a: V3; readonly lado: Punto } {
  const [x0, y0, z0] = sitioDe(de, estado);
  const [x1, y1, z1] = sitioDe(a, estado);
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const [ux, uz] = [(x1 - x0) / largo, (z1 - z0) / largo];
  const corta = RADIO - 0.25;
  return {
    de: [x0 + ux * corta, y0 - 0.5, z0 + uz * corta],
    a: [x1 - ux * corta, y1 - 0.5, z1 - uz * corta],
    lado: [-uz, ux],
  };
}
const CANO = { radio: 0.3, paso: 0.68 } as const;
const alLado = ([x, y, z]: V3, [px, pz]: Punto, cuanto: number, sube = 0): V3 => [
  x + px * cuanto,
  y + sube,
  z + pz * cuanto,
];
const entre = ([x0, y0, z0]: V3, [x1, y1, z1]: V3, parte: number): V3 => [
  x0 + (x1 - x0) * parte,
  y0 + (y1 - y0) * parte,
  z0 + (z1 - z0) * parte,
];

/** Un haz de caños: los llenos primero y los vacíos después. Lo que hay entre ellos es lo que dice el cartel. */
function tubo(cual: Tubo, estado: Estado): readonly Solido[] {
  const pieza = `red/${cual.de}-${cual.a}`;
  const { de, a, lado } = extremos(cual, estado);
  const luz = encendida(estado, pieza);
  const enHaz = (cano: number): number => (cano - (cual.cabe - 1) / 2) * CANO.paso;
  const cruza = NUDOS[cual.de].lado !== NUDOS[cual.a].lado;
  const [x, z] = cual.cartel;
  const suLado = cruza ? (x > 5 ? 'villa' : 'presa') : NUDOS[cual.de].lado;
  /** El centro de los que van llenos o de los que van vacíos, que es por donde pasa su flecha. */
  const centro = (desde: number, cuantos: number): number => enHaz(desde + (cuantos - 1) / 2);
  const residual = (id: string, corre: number, alReves: boolean): readonly Solido[] => {
    const suya = `residual/${id}`;
    const [sale, llega] = alReves ? [a, de] : [de, a];
    const [desde, hasta] = [0.14, 0.86].map((parte) => alLado(entre(sale, llega, parte), lado, corre, 1.05));
    if (desde === undefined || hasta === undefined) return [];
    const deCamino = estado.camino.includes(suya);
    const comun = {
      pieza: suya,
      material: alReves ? ('cobre' as const) : ('oro' as const),
      luz: Math.max(encendida(estado, suya), deCamino ? 0.7 : 0),
      aparte: [0, 0.5, 0] as const,
      turno: 0,
    };
    const radio = deCamino ? 0.2 : 0.13;
    return [
      { ...comun, id: suya, forma: 'hilo', en: desde, hasta, radio, arco: 0.35 },
      {
        ...comun,
        id: `${suya}/punta`,
        forma: 'esfera',
        en: [hasta[0], hasta[1] - radio * 2, hasta[2]],
        mide: [radio * 4, radio * 4, radio * 4],
      },
    ];
  };
  return [
    ...Array.from({ length: cual.cabe }, (_, cano): Solido => {
      const lleno = cano < cual.lleva;
      return {
        id: `${pieza}/${String(cano)}`,
        pieza,
        forma: 'hilo',
        en: alLado(de, lado, enHaz(cano)),
        hasta: alLado(a, lado, enHaz(cano)),
        radio: CANO.radio,
        arco: 0,
        material: lleno ? 'silicio' : 'aluminio',
        tono: lleno ? 0.1 : 0.45,
        luz,
      };
    }),
    caja(`${pieza}/cartel`, pieza, [x + corrido(estado, suLado), SUELO, z], [6, 0.25, 2.3], 'papel', {
      luz,
      impresos: [letra(`${String(cual.lleva)} de ${String(cual.cabe)}`, 1.5)],
    }),
    ...(estado.residual && cual.lleva < cual.cabe
      ? residual(`${cual.de}-${cual.a}`, centro(cual.lleva, cual.cabe - cual.lleva), false)
      : []),
    ...(estado.residual && cual.lleva > 0
      ? residual(`${cual.a}-${cual.de}`, centro(0, cual.lleva), true)
      : []),
  ];
}

/** Por dónde va el corte: deja a Balsa y a Villa a un lado y a los otros cuatro al otro. */
const LINEA: readonly Punto[] = [
  [1.4, -11.4],
  [2, -3.4],
  [6.6, 1.4],
  [10.6, 3.8],
  [12.6, 11.4],
];
const BORDE = 22.4;

function mesa(estado: Estado): readonly Solido[] {
  const luz = encendida(estado, 'corte');
  const corre = corrido(estado, 'villa');
  return [
    {
      id: 'lado-de-la-presa',
      pieza: 'corte/presa',
      forma: 'hoja',
      en: [0, 0, 0],
      hoja: { contorno: [[-BORDE, -11.4], ...LINEA, [-BORDE, 11.4]] },
      grosor: SUELO,
      material: 'carton',
      tono: 0.1,
      luz: luz * 0.6,
    },
    {
      id: 'lado-de-la-villa',
      pieza: 'corte/villa',
      forma: 'hoja',
      en: [corre, 0, 0],
      hoja: { contorno: [[BORDE, -11.4], [BORDE, 11.4], ...LINEA.toReversed()] },
      grosor: SUELO,
      material: 'carton',
      tono: -0.35,
    },
    // El filo del corte, por el lado al que se llega.
    ...LINEA.slice(1).map(([x, z], i): Solido => {
      const [x0, z0] = LINEA[i] ?? [x, z];
      return {
        id: `filo-${String(i)}`,
        pieza: 'corte',
        forma: 'hilo',
        en: [x0, SUELO, z0],
        hasta: [x, SUELO, z],
        radio: 0.13,
        arco: 0,
        material: 'tungsteno',
        luz,
      };
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mesa(estado),
  ...depositos(estado),
  ...TUBOS.flatMap((cual) => tubo(cual, estado)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -6, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
