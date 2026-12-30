/**
 * Seis nudos, cada uno más bajo que el anterior, y los tubos que los unen. Un tubo es un haz con tantos caños como litros
 * caben, y los que llevan agua se distinguen de los que van vacíos. Encima de cada nudo va escrito lo que pasa por él. Las
 * flechas de la red residual van por encima de los tubos: hacia delante, sobre los caños vacíos, y hacia atrás, sobre los
 * llenos.
 *
 * Una cuerda tendida en la mesa parte los nudos en dos grupos, y una tablilla dice cuánto cabe por los tubos que la cruzan.
 * La mesa está cortada por donde menos cabe, y ahí se separa.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Punto = readonly [x: number, z: number];
interface Nudo {
  readonly nombre: string;
  readonly en: Punto;
  readonly alto: number;
}
const NUDOS = {
  presa: { nombre: 'Presa', en: [-12.2, 0], alto: 2.3 },
  arco: { nombre: 'Arco', en: [-5.3, -7], alto: 1.8 },
  canal: { nombre: 'Canal', en: [-5.3, 7], alto: 1.7 },
  balsa: { nombre: 'Balsa', en: [5, -7], alto: 1.4 },
  dique: { nombre: 'Dique', en: [5, 7], alto: 1.1 },
  villa: { nombre: 'Villa', en: [14.4, 0], alto: 0.6 },
} as const satisfies Record<string, Nudo>;
type IdNudo = keyof typeof NUDOS;
const TODOS = ['presa', 'arco', 'canal', 'balsa', 'dique', 'villa'] as const satisfies readonly IdNudo[];

interface Tubo {
  readonly id: string;
  readonly de: IdNudo;
  readonly a: IdNudo;
  readonly cartel: Punto;
}
/** De dónde sale cada uno, adónde llega y dónde va su cartel. */
const TUBOS = [
  { id: 'presa-arco', de: 'presa', a: 'arco', cartel: [-12.2, -6.6] },
  { id: 'presa-canal', de: 'presa', a: 'canal', cartel: [-12.2, 6.6] },
  { id: 'arco-dique', de: 'arco', a: 'dique', cartel: [-4.6, 0.6] },
  { id: 'arco-balsa', de: 'arco', a: 'balsa', cartel: [-0.3, -11.3] },
  { id: 'canal-dique', de: 'canal', a: 'dique', cartel: [-0.6, 11.2] },
  { id: 'balsa-dique', de: 'balsa', a: 'dique', cartel: [8.25, 0] },
  { id: 'dique-villa', de: 'dique', a: 'villa', cartel: [12.5, 6.6] },
  { id: 'balsa-villa', de: 'balsa', a: 'villa', cartel: [12.5, -6.6] },
] as const satisfies readonly Tubo[];
type IdTubo = (typeof TUBOS)[number]['id'];
/** Litros por segundo en cada tubo: los que lleva o los que caben. */
type Litros = Readonly<Record<IdTubo, number>>;

const CABEN: Litros = {
  'presa-arco': 4,
  'presa-canal': 3,
  'arco-dique': 4,
  'arco-balsa': 3,
  'canal-dique': 3,
  'balsa-dique': 2,
  'dique-villa': 3,
  'balsa-villa': 4,
};
const VACIOS: Litros = {
  'presa-arco': 0,
  'presa-canal': 0,
  'arco-dique': 0,
  'arco-balsa': 0,
  'canal-dique': 0,
  'balsa-dique': 0,
  'dique-villa': 0,
  'balsa-villa': 0,
};
/** Lo que llevan después de cada uno de los tres caminos. */
const CON_UNO: Litros = { ...VACIOS, 'presa-arco': 3, 'arco-dique': 3, 'dique-villa': 3 };
const CON_DOS: Litros = { ...CON_UNO, 'presa-arco': 4, 'arco-balsa': 1, 'balsa-villa': 1 };
const CON_TRES: Litros = {
  ...CON_DOS,
  'presa-canal': 2,
  'canal-dique': 2,
  'arco-dique': 1,
  'arco-balsa': 3,
  'balsa-villa': 3,
};

/** Las maneras de partir que se ven, con lo que queda del lado de la presa y por dónde va la cuerda. */
interface Corte {
  readonly conLaPresa: readonly IdNudo[];
  readonly cuerda: readonly Punto[];
}
const FONDO = 12.7;
const CORTES = {
  menor: {
    conLaPresa: ['presa', 'arco', 'canal', 'dique'],
    cuerda: [
      [2.6, -FONDO],
      [2.6, -10],
      [1, -8.6],
      [1, -4.4],
      [2.6, -1.4],
      [4, 2],
      [8.2, 2.6],
      [8.75, 5.6],
      [8.75, FONDO],
    ],
  },
  'solo-la-presa': {
    conLaPresa: ['presa'],
    cuerda: [
      [-8.85, -FONDO],
      [-8.85, -6.4],
      [-8.6, -3],
      [-8.4, 0],
      [-8.6, 3],
      [-8.85, 6.4],
      [-8.85, FONDO],
    ],
  },
  'con-canal': {
    conLaPresa: ['presa', 'canal'],
    cuerda: [
      [-8.85, -FONDO],
      [-8.85, -6.4],
      [-8.4, -1.6],
      [-8.1, 2.2],
      [-2.8, 2.3],
      [-0.1, 5.4],
      [-0.1, 8.6],
      [2.7, 9.9],
      [2.7, FONDO],
    ],
  },
  'con-arco': {
    conLaPresa: ['presa', 'arco'],
    cuerda: [
      [2.6, -FONDO],
      [2.6, -10],
      [1, -8.6],
      [0.6, -5.6],
      [-2.4, -2.9],
      [-7.8, -1.6],
      [-8.3, 1.8],
      [-8.85, 6.4],
      [-8.85, FONDO],
    ],
  },
  'con-canal-y-dique': {
    conLaPresa: ['presa', 'canal', 'dique'],
    cuerda: [
      [-8.85, -FONDO],
      [-8.85, -6],
      [-8.2, -2.2],
      [-7.4, -1.6],
      [2, -1.6],
      [4, 2],
      [8.2, 2.6],
      [8.75, 5.6],
      [8.75, FONDO],
    ],
  },
  'todos-menos-la-villa': {
    conLaPresa: ['presa', 'arco', 'canal', 'dique', 'balsa'],
    cuerda: [
      [8.45, -FONDO],
      [8.45, -6.2],
      [10.2, -2.6],
      [11.05, 0],
      [10.2, 2.6],
      [8.75, 5.6],
      [8.75, FONDO],
    ],
  },
} as const satisfies Record<string, Corte>;
type IdCorte = keyof typeof CORTES;

export interface Estado {
  readonly lleva: Litros;
  readonly caben: Litros;
  readonly rotos: readonly IdTubo[];
  /** Qué flechas se ven de la red residual. */
  readonly flechas: 'todas' | 'solo-hacia-delante' | 'ninguna';
  /** Los nudos a los que ya se ha llegado buscando otro camino. */
  readonly alcanzados: readonly IdNudo[];
  /** Las flechas por las que se ha pasado, y si iban por lo que cabe o por lo que se quita. */
  readonly camino: readonly `${'cabe' | 'quitar'} ${IdTubo}`[];
  readonly corte: IdCorte | null;
  /** Lo que dice la tablilla, si no es cuánto cabe por el corte. */
  readonly cuenta: string | null;
  readonly separada: boolean;
  /** Las piezas encendidas. */
  readonly luz: readonly string[];
}

export const REPOSO: Estado = {
  lleva: CON_TRES,
  caben: CABEN,
  rotos: [],
  flechas: 'todas',
  alcanzados: [],
  camino: [],
  corte: 'menor',
  cuenta: null,
  separada: true,
  luz: [],
};
/** La red de una pieza, sin partir. */
const ENTERA: Estado = { ...REPOSO, corte: null, separada: false };
const SIN_FLECHAS: Estado = { ...ENTERA, flechas: 'ninguna' };
const CONTANDO: Estado = { ...REPOSO, flechas: 'ninguna' };

const HASTA_DIQUE = ['cabe presa-canal', 'cabe canal-dique'] as const;
const HASTA_LA_VILLA = [...HASTA_DIQUE, 'quitar arco-dique', 'cabe arco-balsa', 'cabe balsa-villa'] as const;
const LOS_CUATRO = ['presa', 'canal', 'dique', 'arco'] as const;

const partida = (corte: IdCorte, ...luz: readonly string[]): Estado => ({
  ...SIN_FLECHAS,
  corte,
  luz: ['corte', ...luz],
});

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'desde-cero': [
    { ...ENTERA, lleva: VACIOS },
    { ...ENTERA, lleva: CON_UNO, luz: ['red/presa-arco', 'red/arco-dique', 'red/dique-villa'] },
    { ...ENTERA, lleva: CON_DOS, luz: ['red/presa-arco', 'red/arco-balsa', 'red/balsa-villa'] },
    {
      ...ENTERA,
      luz: ['red/presa-canal', 'red/canal-dique', 'red/arco-dique', 'red/arco-balsa', 'red/balsa-villa'],
    },
  ],
  'solo-hacia-delante': [
    { ...ENTERA, lleva: CON_DOS, flechas: 'solo-hacia-delante', luz: ['red/villa'] },
    {
      ...ENTERA,
      lleva: CON_DOS,
      flechas: 'solo-hacia-delante',
      alcanzados: ['presa', 'canal', 'dique'],
      camino: HASTA_DIQUE,
      luz: ['red/dique-villa'],
    },
    { ...ENTERA, lleva: CON_DOS, alcanzados: TODOS, camino: HASTA_LA_VILLA },
  ],
  'dos-que-cambian-de-sitio': [
    {
      ...SIN_FLECHAS,
      lleva: { ...CON_DOS, 'presa-canal': 2, 'canal-dique': 2 },
      luz: ['red/dique', 'red/canal-dique'],
    },
    {
      ...SIN_FLECHAS,
      lleva: { ...CON_DOS, 'presa-canal': 2, 'canal-dique': 2, 'arco-dique': 1 },
      luz: ['red/arco', 'red/arco-dique'],
    },
    {
      ...SIN_FLECHAS,
      lleva: { ...CON_DOS, 'presa-canal': 2, 'canal-dique': 2, 'arco-dique': 1, 'arco-balsa': 3 },
      luz: ['red/balsa', 'red/arco-balsa'],
    },
    { ...SIN_FLECHAS, luz: ['red/villa', 'red/balsa-villa'] },
  ],
  'hasta-donde': [
    { ...ENTERA, alcanzados: ['presa'], luz: ['red/presa-arco'] },
    { ...ENTERA, alcanzados: ['presa', 'canal'], camino: HASTA_DIQUE.slice(0, 1) },
    { ...ENTERA, alcanzados: ['presa', 'canal', 'dique'], camino: HASTA_DIQUE, luz: ['red/dique-villa'] },
    {
      ...ENTERA,
      alcanzados: LOS_CUATRO,
      camino: [...HASTA_DIQUE, 'quitar arco-dique'],
      luz: ['red/arco-balsa'],
    },
    { ...REPOSO, alcanzados: LOS_CUATRO, luz: ['corte'] },
  ],
  'por-que-basta': [
    { ...CONTANDO, cuenta: 'cruzan 3', luz: ['red/arco-balsa'] },
    { ...CONTANDO, cuenta: 'cruzan 3 + 3', luz: ['red/dique-villa'] },
    { ...CONTANDO, cuenta: '3 + 3 − 0', luz: ['red/balsa-dique'] },
    { ...CONTANDO, luz: ['corte', 'red/villa'] },
  ],
  'otros-cortes': [
    partida('solo-la-presa', 'red/presa-arco', 'red/presa-canal'),
    partida('con-arco', 'red/presa-canal', 'red/arco-dique', 'red/arco-balsa'),
    partida('con-canal-y-dique', 'red/presa-arco', 'red/dique-villa'),
    partida('todos-menos-la-villa', 'red/dique-villa', 'red/balsa-villa'),
    { ...CONTANDO, luz: ['corte', 'red/arco-balsa', 'red/dique-villa'] },
  ],
  'todos-llenos': [
    { ...SIN_FLECHAS, lleva: { ...CON_TRES, 'arco-dique': 4 }, luz: ['red/arco', 'red/arco-dique'] },
    { ...SIN_FLECHAS, lleva: CABEN, luz: ['red/dique'] },
    { ...SIN_FLECHAS, luz: ['red/arco', 'red/dique'] },
  ],
  'otro-reparto': [
    {
      ...ENTERA,
      lleva: {
        ...CON_TRES,
        'presa-arco': 3,
        'presa-canal': 3,
        'arco-dique': 0,
        'canal-dique': 3,
      },
      luz: ['red/presa', 'red/villa'],
    },
    {
      ...REPOSO,
      lleva: {
        ...CON_TRES,
        'presa-arco': 3,
        'presa-canal': 3,
        'arco-dique': 0,
        'canal-dique': 3,
      },
      alcanzados: LOS_CUATRO,
      camino: ['cabe presa-arco', 'cabe arco-dique', 'quitar canal-dique'],
      luz: ['corte'],
    },
  ],
  'uno-que-vuelve': [
    {
      ...CONTANDO,
      lleva: { ...CON_TRES, 'presa-canal': 1, 'canal-dique': 1, 'balsa-dique': 1, 'balsa-villa': 2 },
      cuenta: '3 + 3 − 1',
      luz: ['red/balsa-dique', 'red/villa'],
    },
    {
      ...ENTERA,
      lleva: { ...CON_TRES, 'presa-canal': 1, 'canal-dique': 1, 'balsa-dique': 1, 'balsa-villa': 2 },
      alcanzados: TODOS,
      camino: [...HASTA_DIQUE, 'quitar balsa-dique', 'cabe balsa-villa'],
    },
    { ...CONTANDO, cuenta: '3 + 3 − 0', luz: ['red/balsa-dique', 'red/villa'] },
  ],
  'ensanchar-en-balde': [
    { ...ENTERA, caben: { ...CABEN, 'presa-arco': 6 }, luz: ['red/presa-arco'] },
    { ...REPOSO, caben: { ...CABEN, 'presa-arco': 6 }, alcanzados: LOS_CUATRO, luz: ['corte'] },
  ],
  'ensanchar-el-que-toca': [
    {
      ...ENTERA,
      caben: { ...CABEN, 'dique-villa': 4 },
      alcanzados: ['presa', 'canal', 'dique', 'villa'],
      camino: [...HASTA_DIQUE, 'cabe dique-villa'],
      luz: ['red/dique-villa'],
    },
    {
      ...ENTERA,
      caben: { ...CABEN, 'dique-villa': 4 },
      lleva: { ...CON_TRES, 'presa-canal': 3, 'canal-dique': 3, 'dique-villa': 4 },
      luz: ['red/villa', 'red/dique-villa'],
    },
    {
      ...ENTERA,
      caben: { ...CABEN, 'dique-villa': 5 },
      lleva: { ...CON_TRES, 'presa-canal': 3, 'canal-dique': 3, 'dique-villa': 4 },
      corte: 'solo-la-presa',
      alcanzados: ['presa'],
      luz: ['corte', 'red/presa-arco', 'red/presa-canal'],
    },
  ],
  'dejarla-sin-agua': [
    {
      ...SIN_FLECHAS,
      rotos: ['dique-villa'],
      lleva: { ...VACIOS, 'presa-arco': 3, 'arco-balsa': 3, 'balsa-villa': 3 },
      luz: ['red/villa'],
    },
    {
      ...SIN_FLECHAS,
      rotos: ['dique-villa', 'arco-balsa'],
      lleva: VACIOS,
      luz: ['red/arco-balsa', 'red/villa'],
    },
    {
      ...SIN_FLECHAS,
      rotos: ['presa-arco', 'presa-canal'],
      lleva: VACIOS,
      luz: ['red/presa-arco', 'red/presa-canal', 'red/villa'],
    },
  ],
  'sin-canal': [
    {
      ...SIN_FLECHAS,
      rotos: ['canal-dique'],
      lleva: { ...CON_TRES, 'presa-canal': 0, 'canal-dique': 0, 'dique-villa': 1 },
      luz: ['red/canal-dique', 'red/villa'],
    },
    {
      ...ENTERA,
      rotos: ['canal-dique'],
      caben: { ...CABEN, 'canal-dique': 0 },
      lleva: { ...CON_TRES, 'presa-canal': 0, 'canal-dique': 0, 'dique-villa': 1 },
      corte: 'con-canal',
      alcanzados: ['presa', 'canal'],
      luz: ['corte', 'red/presa-arco'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.35;
const RADIO = 3.1;
const CANO = { radio: 0.3, paso: 0.68 } as const;
/** Lo que se aparta el lado de la villa. */
const SEPARA = 2;

const encendida = ({ luz }: Estado, pieza: string): number => (luz.includes(pieza) ? 1 : 0);
/** El lado de la mesa en el que está cada nudo no cambia, aunque la cuerda se tienda por otro sitio. */
const enLaOtraMitad = (id: IdNudo): boolean => !CORTES.menor.conLaPresa.some((suyo) => suyo === id);
const corrido = ({ separada }: Estado, conLaVilla: boolean): number => (separada && conLaVilla ? SEPARA : 0);
const sitioDe = (id: IdNudo, estado: Estado): V3 => {
  const { en, alto } = NUDOS[id];
  return [en[0] + corrido(estado, enLaOtraMitad(id)), SUELO + alto, en[1]];
};

/** Lo que pasa por un nudo. Si no sale lo mismo que entra, se escriben las dos cosas. */
function loQuePasa(id: IdNudo, { lleva }: Estado): string {
  const suma = (cuales: readonly { readonly id: IdTubo }[]): number =>
    cuales.reduce((total, uno) => total + lleva[uno.id], 0);
  const entra = suma(TUBOS.filter(({ a }) => a === id));
  const sale = suma(TUBOS.filter(({ de }) => de === id));
  if (id === 'presa') return String(sale);
  return id === 'villa' || entra === sale ? String(entra) : `${String(entra)}→${String(sale)}`;
}

const nudos = (estado: Estado): readonly Solido[] =>
  TODOS.map((id): Solido => {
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
      impresos: [
        letra(NUDOS[id].nombre, 1.9, [0, -1], { letra: 'interfaz' }),
        letra(loQuePasa(id, estado), 2, [0, 1.25]),
      ],
    };
  });

/**
 * Los dos extremos de un caño, dentro ya de sus nudos, y hacia dónde queda su lado. Los nudos son redondos, así que un
 * caño que va apartado del centro del haz tiene que ser más largo para llegar.
 */
function extremos(
  { de, a }: Tubo,
  estado: Estado,
  aparte = 0,
): { readonly de: V3; readonly a: V3; readonly lado: Punto } {
  const [x0, y0, z0] = sitioDe(de, estado);
  const [x1, y1, z1] = sitioDe(a, estado);
  const largo = Math.hypot(x1 - x0, z1 - z0);
  const [ux, uz] = [(x1 - x0) / largo, (z1 - z0) / largo];
  const corta = Math.sqrt(RADIO ** 2 - (Math.abs(aparte) + CANO.radio) ** 2) - 0.1;
  return {
    de: [x0 + ux * corta, y0 - 0.5, z0 + uz * corta],
    a: [x1 - ux * corta, y1 - 0.5, z1 - uz * corta],
    lado: [-uz, ux],
  };
}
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
const alSuelo = ([x, , z]: V3): V3 => [x, SUELO + CANO.radio, z];

/** Un haz de caños: los llenos primero y los vacíos después. Lo que hay entre ellos es lo que dice el cartel. */
function tubo(cual: Tubo & { readonly id: IdTubo }, estado: Estado): readonly Solido[] {
  const pieza = `red/${cual.id}`;
  const [lleva, caben] = [estado.lleva[cual.id], estado.caben[cual.id]];
  const roto = estado.rotos.includes(cual.id);
  const { lado } = extremos(cual, estado);
  const luz = encendida(estado, pieza);
  const cuantos = roto ? CABEN[cual.id] : caben;
  const enHaz = (cano: number): number => (cano - (cuantos - 1) / 2) * CANO.paso;
  const [x, z] = cual.cartel;
  return [
    ...Array.from({ length: cuantos }, (_, cano): readonly Solido[] => {
      const lleno = cano < lleva;
      const { de, a } = extremos(cual, estado, enHaz(cano));
      const [desde, hasta] = [alLado(de, lado, enHaz(cano)), alLado(a, lado, enHaz(cano))];
      const suyo = {
        pieza,
        forma: 'hilo',
        radio: CANO.radio,
        arco: 0,
        material: lleno ? 'silicio' : 'aluminio',
        tono: lleno ? 0.1 : 0.45,
        luz,
      } as const;
      const id = `${pieza}/${String(cano)}`;
      if (!roto) return [{ ...suyo, id, en: desde, hasta }];
      return [
        { ...suyo, id, en: desde, hasta: alSuelo(entre(desde, hasta, 0.36)) },
        { ...suyo, id: `${id}/resto`, en: hasta, hasta: alSuelo(entre(desde, hasta, 0.64)) },
      ];
    }).flat(),
    caja(
      `${pieza}/cartel`,
      pieza,
      [x + corrido(estado, x > 5), SUELO, z],
      [cual.id === 'balsa-dique' ? 5.1 : 5.8, 0.25, 2.7],
      'papel',
      {
        luz,
        impresos: [
          letra(roto ? 'roto' : `${String(lleva)} de ${String(caben)}`, 1.85, [0, 0], { letra: 'interfaz' }),
        ],
      },
    ),
    ...(roto ? [] : flechasDe(cual, estado, (cano) => alLado([0, 0, 0], lado, enHaz(cano)))),
  ];
}

/**
 * Las de la red residual que salen de un tubo. Cada una va sobre el medio de sus caños, y es más gruesa cuantos más tiene
 * debajo.
 */
function flechasDe(
  cual: Tubo & { readonly id: IdTubo },
  estado: Estado,
  enElHaz: (cano: number) => V3,
): readonly Solido[] {
  const [lleva, caben] = [estado.lleva[cual.id], estado.caben[cual.id]];
  const { de, a } = extremos(cual, estado);
  const una = (tipo: 'cabe' | 'quitar', desde: number, cuantos: number): readonly Solido[] => {
    const [corre, , aFondo] = enElHaz(desde + (cuantos - 1) / 2);
    const [sale, llega] = tipo === 'cabe' ? [de, a] : [a, de];
    const punto = (parte: number): V3 => {
      const [x, y, z] = entre(sale, llega, parte);
      return [x + corre, y + 1.05, z + aFondo];
    };
    const deCamino = estado.camino.includes(`${tipo} ${cual.id}`);
    return flecha(
      `${tipo}-${cual.id}`,
      `residual/${tipo}`,
      punto(0.12),
      punto(0.86),
      {
        radio: 0.1 + 0.03 * cuantos + (deCamino ? 0.08 : 0),
        arco: 0.35,
        material: tipo === 'cabe' ? 'oro' : 'cobre',
      },
      {
        ejemplar: cual.id,
        luz: Math.max(encendida(estado, `residual/${tipo}`), deCamino ? 0.8 : 0),
        aparte: [0, 0.6, 0],
        turno: 0,
      },
    );
  };
  return [
    ...(estado.flechas !== 'ninguna' && lleva < caben ? una('cabe', lleva, caben - lleva) : []),
    ...(estado.flechas === 'todas' && lleva > 0 ? una('quitar', 0, lleva) : []),
  ];
}

const BORDE = { izquierda: -15.9, derecha: 17.9 } as const;

const mesa = (estado: Estado): readonly Solido[] => {
  const { cuerda } = CORTES.menor;
  const comun = { forma: 'hoja', grosor: SUELO, material: 'carton' } as const;
  return [
    {
      ...comun,
      id: 'lado-de-la-presa',
      pieza: 'corte/presa',
      en: [0, 0, 0],
      hoja: { contorno: [[BORDE.izquierda, -FONDO], ...cuerda, [BORDE.izquierda, FONDO]] },
      tono: 0.1,
      luz: encendida(estado, 'corte/presa') * 0.6,
    },
    {
      ...comun,
      id: 'lado-de-la-villa',
      pieza: 'corte/villa',
      en: [corrido(estado, true), 0, 0],
      hoja: { contorno: [[BORDE.derecha, -FONDO], [BORDE.derecha, FONDO], ...cuerda.toReversed()] },
      tono: estado.separada ? -0.35 : 0.1,
      luz: encendida(estado, 'corte/villa') * 0.6,
    },
  ];
};

/** La cuerda que parte los nudos en dos grupos y la tablilla con lo que cabe de un lado al otro. */
function corte(estado: Estado): readonly Solido[] {
  if (estado.corte === null) return [];
  const { conLaPresa, cuerda }: Corte = CORTES[estado.corte];
  const luz = encendida(estado, 'corte');
  const aEsteLado = (id: IdNudo): boolean => conLaPresa.includes(id);
  const caben = TUBOS.filter(({ de, a }) => aEsteLado(de) && !aEsteLado(a)).reduce(
    (total, { id }) => total + estado.caben[id],
    0,
  );
  return [
    ...cuerda.slice(1).map(([x, z], i): Solido => {
      const [x0, z0] = cuerda[i] ?? [x, z];
      return {
        id: `cuerda-${String(i)}`,
        pieza: 'corte',
        forma: 'hilo',
        en: [x0, SUELO + 0.05, z0],
        hasta: [x, SUELO + 0.05, z],
        radio: 0.17,
        arco: 0,
        material: 'tungsteno',
        luz,
      };
    }),
    caja('tablilla', 'corte', [13.2 + corrido(estado, true), SUELO, -11.1], [8.6, 0.4, 2.6], 'papel', {
      luz,
      impresos: [letra(estado.cuenta ?? `caben ${String(caben)}`, 1.85, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mesa(estado),
  ...corte(estado),
  ...nudos(estado),
  ...TUBOS.flatMap((cual) => tubo(cual, estado)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -6, altura: 62 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
