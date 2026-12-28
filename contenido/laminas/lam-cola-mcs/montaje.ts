/**
 * Tres hilos, cada uno un carrete con su letra, y delante de cada uno, el nodo que ha traído. En el nodo hay dos casillas:
 * `espera`, con una luz que se enciende cuando le toca entrar, y `detras`, de donde sale el cordel al nodo siguiente.
 *
 * De cada carrete sale otro cordel a lo que está mirando o escribiendo. Quien espera mira su propio nodo, y quien sale solo
 * escribe en el del siguiente. Está dentro quien ocupa la tarima. `ultimo` es el cerrojo entero.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const HILOS = ['a', 'b', 'c'] as const;
type Hilo = (typeof HILOS)[number];
const CASILLAS = ['espera', 'detras'] as const;
type Casilla = (typeof CASILLAS)[number];

/** Lo que mira o escribe un hilo, y si llega a tocarlo o se queda a punto. */
interface Mano {
  readonly de: Hilo;
  readonly a: readonly [Hilo, Casilla] | 'ultimo';
  readonly aPunto?: boolean;
}

export interface Estado {
  readonly dentro: Hilo;
  /** Los que ya han salido, con su nodo. */
  readonly fuera: readonly Hilo[];
  /** A quién señala `detras` en cada nodo. */
  readonly detras: Readonly<Partial<Record<Hilo, Hilo>>>;
  /** Los que ya tienen un `false` en `espera`. */
  readonly avisados: readonly Hilo[];
  readonly ultimo: Hilo;
  readonly manos: readonly Mano[];
  /** Lo que se enciende, por el `id` del sólido. */
  readonly luces: readonly string[];
}

const B_GIRA: Mano = { de: 'b', a: ['b', 'espera'] };
const C_GIRA: Mano = { de: 'c', a: ['c', 'espera'] };
const C_A_PUNTO: Mano = { de: 'c', a: ['b', 'detras'], aPunto: true };

export const REPOSO: Estado = {
  dentro: 'a',
  fuera: [],
  detras: { a: 'b' },
  avisados: [],
  ultimo: 'c',
  manos: [B_GIRA, C_A_PUNTO],
  luces: [],
};
const ENGANCHADO: Estado = { ...REPOSO, detras: { a: 'b', b: 'c' }, manos: [B_GIRA, C_GIRA] };
const B_DENTRO: Estado = {
  ...REPOSO,
  dentro: 'b',
  fuera: ['a'],
  detras: {},
  avisados: ['b'],
  manos: [C_A_PUNTO],
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'llega-c': [
    { ...REPOSO, ultimo: 'b', manos: [B_GIRA], luces: ['c-espera', 'c-detras'] },
    { ...REPOSO, manos: [B_GIRA, { de: 'c', a: 'ultimo' }], luces: ['ultimo', 'mano-c'] },
    {
      ...ENGANCHADO,
      manos: [B_GIRA, { de: 'c', a: ['b', 'detras'] }],
      luces: ['b-detras', 'cordel-b', 'mano-c'],
    },
    { ...ENGANCHADO, luces: ['c-espera', 'mano-c'] },
  ],
  'sale-a': [
    {
      ...ENGANCHADO,
      manos: [B_GIRA, C_GIRA, { de: 'a', a: ['a', 'detras'] }],
      luces: ['a-detras', 'cordel-a', 'mano-a'],
    },
    {
      ...ENGANCHADO,
      avisados: ['b'],
      manos: [B_GIRA, C_GIRA, { de: 'a', a: ['b', 'espera'] }],
      luces: ['b-espera', 'mano-a'],
    },
    { ...B_DENTRO, detras: { b: 'c' }, manos: [C_GIRA], luces: ['carrete-b', 'b-espera'] },
  ],
  'sale-b-antes-de-tiempo': [
    { ...B_DENTRO, manos: [C_A_PUNTO, { de: 'b', a: ['b', 'detras'] }], luces: ['b-detras', 'mano-b'] },
    { ...B_DENTRO, manos: [C_A_PUNTO, { de: 'b', a: 'ultimo' }], luces: ['ultimo', 'mano-b'] },
    { ...B_DENTRO, manos: [C_A_PUNTO, { de: 'b', a: ['b', 'detras'] }], luces: ['b-detras', 'mano-c'] },
    {
      ...B_DENTRO,
      detras: { b: 'c' },
      avisados: ['b', 'c'],
      manos: [C_GIRA, { de: 'b', a: ['c', 'espera'] }],
      luces: ['c-espera', 'mano-b'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Las medidas ---- */

const ENTRE = 13;
const xDe = (hilo: Hilo): number => (HILOS.indexOf(hilo) - 1) * ENTRE;
const NODO = { ancho: 11.4, alto: 0.5, fondo: 5, z: 1.4 } as const;
const CASILLA = { ancho: 5.1, alto: 0.7, fondo: 3.5 } as const;
const ENCIMA = NODO.alto + CASILLA.alto;
const DX: Readonly<Record<Casilla, number>> = { espera: -2.75, detras: 2.75 };
const CARRETE = 1.9;
const TARIMA = { x: -ENTRE, z: -5, alto: 0.9 } as const;
const DETRAS_DEL_NODO = -4.4;
const ULTIMO: V3 = [1.2, 0, 7.4];

const luzDe = ({ luces }: Estado, id: string): number => (luces.includes(id) ? 1 : 0);

/** Dónde está cada hilo: en la tarima, detrás de su nodo o ya fuera. */
const sitioDe = (hilo: Hilo, { dentro, fuera }: Estado): V3 =>
  dentro === hilo
    ? [TARIMA.x, TARIMA.alto, TARIMA.z]
    : fuera.includes(hilo)
      ? [TARIMA.x - 6.6, 0, TARIMA.z + 1]
      : [xDe(hilo), 0, DETRAS_DEL_NODO];

function carrete(estado: Estado, hilo: Hilo): readonly Solido[] {
  const [x, y, z] = sitioDe(hilo, estado);
  const disco = (id: string, alto: number, mide: V3, mas: Mas = {}): Solido => ({
    id: `${id}-${hilo}`,
    pieza: `nodo-${hilo}`,
    forma: 'cilindro',
    en: [x, y + alto, z],
    mide,
    material: 'carton',
    luz: luzDe(estado, `carrete-${hilo}`),
    ...mas,
  });
  return [
    disco('tapa-de-abajo', 0, [2.9, 0.3, 2.9]),
    {
      ...disco('vueltas', 0.3, [2.1, 0.24, 2.1]),
      material: 'cobre',
      copias: { cuantas: [1, 5, 1], paso: [0, 0.26, 0] },
    },
    disco('tapa-de-arriba', CARRETE - 0.3, [2.9, 0.3, 2.9], {
      impresos: [letra(hilo.toUpperCase(), 1.9, [0, 0], { letra: 'interfaz' })],
    }),
  ];
}

/** Lo que pone en una casilla. */
function vale({ avisados, detras }: Estado, hilo: Hilo, cual: Casilla): string {
  if (cual === 'espera') return avisados.includes(hilo) ? 'false' : 'true';
  const siguiente = detras[hilo];
  return siguiente === undefined ? 'nulo' : `nodo ${siguiente.toUpperCase()}`;
}

/** Una casilla del nodo, con su nombre y lo que vale. La de `espera` lleva una luz: encendida, ya no hay que esperar. */
function casilla(estado: Estado, hilo: Hilo, cual: Casilla): readonly Solido[] {
  const id = `${hilo}-${cual}`;
  const pieza = `nodo-${hilo}/${cual}`;
  const x = xDe(hilo) + DX[cual];
  const ido = estado.fuera.includes(hilo);
  const avisado = estado.avisados.includes(hilo) && !ido;
  const corrido = cual === 'espera' ? 0.55 : 0;
  const mas: Mas = { aparte: [0, 0.6, 0], turno: 0.3 };
  return [
    caja(
      id,
      pieza,
      [x, NODO.alto, NODO.z],
      [CASILLA.ancho, ido ? 0.03 : CASILLA.alto, CASILLA.fondo],
      'papel',
      {
        tono: ido ? -0.3 : 0,
        impresos: ido
          ? []
          : [letra(cual, 1.25, [corrido, -0.74]), letra(vale(estado, hilo, cual), 1.2, [corrido, 0.77])],
        luz: ido ? 0 : luzDe(estado, id),
        ...mas,
      },
    ),
    ...(cual === 'espera'
      ? [
          {
            id: `luz-${hilo}`,
            pieza,
            forma: 'esfera',
            en: [x - 1.75, NODO.alto + (ido ? -0.6 : CASILLA.alto - 0.35), NODO.z + 0.75],
            mide: ido ? [0.4, 0.4, 0.4] : [1, 1, 1],
            material: avisado ? 'dato' : 'resina',
            luz: avisado ? 1 : 0,
            ...mas,
          } satisfies Solido,
        ]
      : []),
  ];
}

/** El cordel de `detras`, de un nodo al siguiente. */
function cordel(estado: Estado, hilo: Hilo): readonly Solido[] {
  const siguiente = estado.detras[hilo];
  const de: V3 = [xDe(hilo) + DX.detras + 2, ENCIMA, NODO.z - 1.1];
  const a: V3 =
    siguiente === undefined ? de : [xDe(siguiente) - NODO.ancho / 2 + 0.25, NODO.alto, NODO.z - 1.1];
  return flecha(
    `cordel-${hilo}`,
    `nodo-${hilo}/detras`,
    de,
    a,
    { tendida: siguiente !== undefined, arco: 1.1, radio: 0.13 },
    { luz: Math.max(luzDe(estado, `cordel-${hilo}`), 0.1), aparte: [0, 0.6, 0], turno: 0.3 },
  );
}

/** Lo que cada hilo está mirando o escribiendo. */
function mano(estado: Estado, { de, a, aPunto = false }: Mano): readonly Solido[] {
  const [x, y, z] = sitioDe(de, estado);
  const llega = (): V3 => {
    // Cada uno por su lado, para no pasar por encima de lo que pone en los nodos.
    if (a === 'ultimo') return [ULTIMO[0] + (de === 'c' ? 2.4 : -2.9), 1.1, ULTIMO[2] - 0.9];
    const [quien, cual] = a;
    const dx = de === quien ? 0.6 : cual === 'detras' ? 1.6 : -0.9;
    return [xDe(quien) + DX[cual] + dx, ENCIMA + (aPunto ? 1.5 : 0), NODO.z - 1.5];
  };
  const suyo = a !== 'ultimo' && a[0] === de;
  return flecha(
    `mano-${de}`,
    `nodo-${de}`,
    [x, y + CARRETE / 2, z + 1],
    llega(),
    { arco: a === 'ultimo' ? 2.2 : suyo ? 0.6 : 1.9, radio: 0.1, material: 'electrodo' },
    { luz: luzDe(estado, `mano-${de}`) },
  );
}

function nodo(estado: Estado, hilo: Hilo): readonly Solido[] {
  const ido = estado.fuera.includes(hilo);
  return [
    caja(
      `nodo-${hilo}`,
      `nodo-${hilo}`,
      [xDe(hilo), 0, NODO.z],
      [NODO.ancho, ido ? 0.05 : NODO.alto, NODO.fondo],
      'carton',
      { tono: ido ? -0.3 : 0 },
    ),
    ...CASILLAS.flatMap((cual) => casilla(estado, hilo, cual)),
    ...cordel(estado, hilo),
  ];
}

function elCerrojo(estado: Estado): readonly Solido[] {
  const [x, y, z] = ULTIMO;
  const luz = luzDe(estado, 'ultimo');
  const esC = estado.ultimo === 'c';
  return [
    caja('ultimo', 'ultimo', [x, y, z], [6.4, 1.1, 2.4], 'resina', {
      impresos: [letra('ultimo', 1.4, [-0.4, 0], { tinta: 'claro' })],
      luz,
      aparte: [0, 0.6, 0.6],
      turno: 0.5,
    }),
    ...flecha(
      'ultimo-cordel',
      'ultimo',
      [x + 2.5, 1.1, z],
      [xDe(estado.ultimo) + (esC ? -2 : 2.6), NODO.alto, NODO.z + NODO.fondo / 2 - 0.3],
      { arco: 1.2, radio: 0.14 },
      { luz: Math.max(luz, 0.15) },
    ),
    // Quien está dentro ocupa la tarima.
    caja('tarima', `nodo-${estado.dentro}`, [TARIMA.x, 0, TARIMA.z], [7, TARIMA.alto, 4.2], 'oro'),
    dePie('letrero-de-dentro', `nodo-${estado.dentro}`, [TARIMA.x, 0.2, -1.35], [7, 2, 0.25], 'papel', {
      renglones: ['dentro'],
      cuerpo: 1.45,
      letra: 'interfaz',
      echada: 42,
      // Sube con las casillas del nodo de delante, que si no lo tapan.
      aparte: [0, 0.75, 0],
      turno: 0.3,
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...elCerrojo(estado),
  ...HILOS.flatMap((hilo) => [...nodo(estado, hilo), ...carrete(estado, hilo)]),
  ...estado.manos.flatMap((una) => mano(estado, una)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 42 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
