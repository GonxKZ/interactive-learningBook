/**
 * Dos hilos y dos cerrojos en corro, y un tercer hilo que llega por fuera. Un hilo es un carrete: de pie trabaja, y
 * tumbado duerme. De cada cerrojo sale una cuerda hacia quien lo tiene, y de cada hilo, otra hacia el cerrojo que espera.
 * Cuando están las cuatro, las cuerdas dan la vuelta entera por encima del aro del suelo.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Hilo = 'hilo-1' | 'hilo-2' | 'hilo-3';
type Cerrojo = 'cerrojo-ana' | 'cerrojo-luis';

export interface Estado {
  /** Quién tiene cada cerrojo. */
  readonly tiene: Readonly<Partial<Record<Cerrojo, Hilo>>>;
  /** Qué cerrojo espera cada hilo. El que espera, duerme. */
  readonly espera: Readonly<Partial<Record<Hilo, Cerrojo>>>;
  /** Si ha llegado ya el tercero. */
  readonly tercero?: boolean;
  readonly enciende?: Hilo | Cerrojo | 'vuelta';
}

const PARADOS: Estado = {
  tiene: { 'cerrojo-ana': 'hilo-1', 'cerrojo-luis': 'hilo-2' },
  espera: { 'hilo-1': 'cerrojo-luis', 'hilo-2': 'cerrojo-ana' },
};
export const REPOSO: Estado = {
  ...PARADOS,
  espera: { ...PARADOS.espera, 'hilo-3': 'cerrojo-ana' },
  tercero: true,
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'dos-cuentas': [
    { tiene: { 'cerrojo-ana': 'hilo-1' }, espera: {}, enciende: 'cerrojo-ana' },
    { tiene: PARADOS.tiene, espera: {}, enciende: 'cerrojo-luis' },
    { tiene: PARADOS.tiene, espera: { 'hilo-1': 'cerrojo-luis' }, enciende: 'hilo-1' },
    { ...PARADOS, enciende: 'hilo-2' },
    { ...PARADOS, enciende: 'vuelta' },
    { ...REPOSO, enciende: 'hilo-3' },
  ],
  'en-el-mismo-orden': [
    { tiene: { 'cerrojo-ana': 'hilo-1' }, espera: {}, enciende: 'cerrojo-ana' },
    { tiene: { 'cerrojo-ana': 'hilo-1' }, espera: { 'hilo-2': 'cerrojo-ana' }, enciende: 'hilo-2' },
    {
      tiene: { 'cerrojo-ana': 'hilo-1', 'cerrojo-luis': 'hilo-1' },
      espera: { 'hilo-2': 'cerrojo-ana' },
      enciende: 'cerrojo-luis',
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.3;
const SITIOS: Readonly<Record<Hilo | Cerrojo, readonly [x: number, z: number]>> = {
  'hilo-1': [-8.6, 0],
  'cerrojo-luis': [0, -7],
  'hilo-2': [8.6, 0],
  'cerrojo-ana': [0, 7],
  'hilo-3': [12.8, 8.4],
};
/** El nombre de cada hilo va por fuera del corro, para dejar libre el aro. */
const NOMBRES: Readonly<Record<Hilo, readonly [x: number, z: number]>> = {
  'hilo-1': [-16.6, 0],
  'hilo-2': [16.6, 0],
  'hilo-3': [20.4, 8.4],
};
const HILOS = {
  'hilo-1': ['hilo 1', 'de Ana a Luis'],
  'hilo-2': ['hilo 2', 'de Luis a Ana'],
  'hilo-3': ['hilo 3', 'solo mira'],
} as const;
const CERROJOS = { 'cerrojo-ana': 'Ana', 'cerrojo-luis': 'Luis' } as const;

const CARRETE = { alto: 3, tapa: 2.6, hilo: 1.8, canto: 0.4 } as const;

function carrete(hilo: Hilo, estado: Estado): readonly Solido[] {
  const [x, z] = SITIOS[hilo];
  const duerme = estado.espera[hilo] !== undefined;
  const luz = estado.enciende === hilo ? 1 : 0;
  const mas = { luz, aparte: [0, 2, 0], turno: 0.2 } as const;
  // Tumbado gira alrededor de su base, así que hay que subirlo medio carrete.
  const trozo = (cual: string, desde: number, ancho: number, alto: number, material: Material): Solido => ({
    id: `${hilo}-${cual}`,
    pieza: hilo,
    forma: 'cilindro',
    en: duerme ? [x - CARRETE.alto / 2 + desde, SUELO + CARRETE.tapa / 2, z] : [x, SUELO + desde, z],
    mide: [ancho, alto, ancho],
    material,
    giro: [0, 0, duerme ? -90 : 0],
    ...mas,
  });
  const [nombre, que] = HILOS[hilo];
  return [
    trozo('pie', 0, CARRETE.tapa, CARRETE.canto, 'carton'),
    trozo('hilo', CARRETE.canto, CARRETE.hilo, CARRETE.alto - 2 * CARRETE.canto, 'laca'),
    trozo('tapa', CARRETE.alto - CARRETE.canto, CARRETE.tapa, CARRETE.canto, 'carton'),
    caja(`${hilo}-nombre`, hilo, [NOMBRES[hilo][0], 0, NOMBRES[hilo][1]], [10.4, SUELO, 3.8], 'papel', {
      luz,
      impresos: [
        letra(nombre, 1.5, [0, -0.85], { letra: 'interfaz' }),
        letra(que, 1.35, [0, 0.9], { letra: 'interfaz' }),
      ],
    }),
  ];
}

/** Un candado, abierto si no lo tiene nadie. Lleva el nombre de la cuenta que guarda. */
function candado(cerrojo: Cerrojo, { tiene, enciende }: Estado): readonly Solido[] {
  const [x, z] = SITIOS[cerrojo];
  const cogido = tiene[cerrojo] !== undefined;
  const mas: Mas = { luz: enciende === cerrojo ? 1 : 0, aparte: [0, 2, 0], turno: 0.4 };
  const sube = cogido ? 0 : 0.7;
  return [
    caja(
      `${cerrojo}-cuerpo`,
      cerrojo,
      [x, SUELO + 1.3, z - 0.3],
      [4.6, 1.3, 2.7],
      cogido ? 'oro' : 'estaño',
      {
        ...mas,
        // Echado un poco hacia atrás, para que se lea desde arriba.
        giro: [62, 0, 0],
        impresos: [letra(CERROJOS[cerrojo], 1.6, [0, 0], { letra: 'interfaz' })],
      },
    ),
    {
      id: `${cerrojo}-arco`,
      pieza: cerrojo,
      forma: 'hilo',
      en: [x - 1.3, SUELO + 2.2 + sube, z - 0.7],
      hasta: [x + 1.3, SUELO + 2.2 + sube * 1.9, z - 0.7],
      radio: 0.3,
      arco: 1.9,
      material: 'tungsteno',
      ...mas,
    },
  ];
}

/** Las cuerdas salen y llegan al borde de cada cosa, y todas van en el sentido de las agujas del reloj. */
const PUNTAS: Readonly<Record<string, readonly [de: V3, a: V3]>> = {
  'cerrojo-ana>hilo-1': [
    [-2.7, 1.2, 7],
    [-8.2, 1.2, 1.9],
  ],
  'hilo-1>cerrojo-luis': [
    [-8.2, 1.2, -1.9],
    [-2.7, 1.2, -7],
  ],
  'cerrojo-luis>hilo-2': [
    [2.7, 1.2, -7],
    [8.2, 1.2, -1.9],
  ],
  'hilo-2>cerrojo-ana': [
    [8.2, 1.2, 1.9],
    [2.7, 1.2, 7],
  ],
  'hilo-3>cerrojo-ana': [
    [10.8, 1.2, 8.4],
    [2.8, 1.2, 7.8],
  ],
  // Solo cuando el primero coge los dos.
  'cerrojo-luis>hilo-1': [
    [-2.7, 1.2, -7],
    [-8.2, 1.2, -1.9],
  ],
};

function cuerdas({ tiene, espera, enciende }: Estado): readonly Solido[] {
  const deLaVuelta = enciende === 'vuelta';
  const una = (id: string, pieza: IdPieza, clase: 'tiene' | 'espera', hay: boolean): readonly Solido[] => {
    const [de, a] = PUNTAS[id] ?? [[0, 0, 0] as const, [0, 0, 0] as const];
    if (!hay) return [];
    const suya = id.split('>').some((uno) => uno === enciende);
    return flecha(
      id,
      pieza,
      de,
      a,
      { arco: 1, radio: clase === 'tiene' ? 0.24 : 0.12, material: clase === 'tiene' ? 'oro' : 'cobre' },
      { luz: deLaVuelta && !id.startsWith('hilo-3') ? 1 : suya ? 0.7 : 0, aparte: [0, 2, 0], turno: 0.6 },
    );
  };
  return [
    ...una('cerrojo-ana>hilo-1', 'cerrojo-ana', 'tiene', tiene['cerrojo-ana'] === 'hilo-1'),
    ...una('cerrojo-luis>hilo-2', 'cerrojo-luis', 'tiene', tiene['cerrojo-luis'] === 'hilo-2'),
    ...una('cerrojo-luis>hilo-1', 'cerrojo-luis', 'tiene', tiene['cerrojo-luis'] === 'hilo-1'),
    ...una('hilo-1>cerrojo-luis', 'hilo-1', 'espera', espera['hilo-1'] === 'cerrojo-luis'),
    ...una('hilo-2>cerrojo-ana', 'hilo-2', 'espera', espera['hilo-2'] === 'cerrojo-ana'),
    ...una('hilo-3>cerrojo-ana', 'hilo-3', 'espera', espera['hilo-3'] === 'cerrojo-ana'),
  ];
}

/** Una elipse de papel, con tantos lados que no se notan. */
const elipse = (ancho: number, fondo: number): readonly (readonly [x: number, z: number])[] =>
  Array.from({ length: 96 }, (_, i) => {
    const angulo = (i * 2 * Math.PI) / 96;
    return [(Math.cos(angulo) * ancho) / 2, (Math.sin(angulo) * fondo) / 2];
  });

/** La mesa redonda y, sobre ella, el aro por el que se va siguiendo las cuerdas. */
const mesa = ({ enciende }: Estado): readonly Solido[] => [
  {
    id: 'mesa',
    forma: 'hoja',
    en: [0, 0, 0],
    hoja: { contorno: elipse(21.6, 19) },
    grosor: SUELO,
    material: 'carton',
  },
  {
    id: 'aro',
    pieza: 'vuelta',
    forma: 'hoja',
    en: [0, SUELO, 0],
    hoja: { contorno: elipse(18.4, 15.4), huecos: [elipse(16, 13)] },
    grosor: 0.16,
    material: 'aluminio',
    luz: enciende === 'vuelta' ? 1 : 0,
  },
];

/** Qué quiere decir cada cuerda. */
const leyenda = (): readonly Solido[] =>
  (
    [
      ['lo tiene', 'oro', 0.24, -8.6],
      ['lo espera', 'cobre', 0.12, -5.6],
    ] as const
  ).flatMap(([texto, material, radio, z]) => [
    tarjeta(`leyenda-${material}`, null, [19.4, 0, z], {
      renglones: [texto],
      cuerpo: 1.6,
      ancho: 9.6,
      fondo: 2.6,
      letra: 'interfaz',
      grosor: SUELO,
    }),
    {
      id: `muestra-${material}`,
      forma: 'hilo' as const,
      en: [10.6, 0.4, z] as const,
      hasta: [14, 0.4, z] as const,
      radio,
      material,
    },
  ]);

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...mesa(estado),
  ...candado('cerrojo-ana', estado),
  ...candado('cerrojo-luis', estado),
  ...carrete('hilo-1', estado),
  ...carrete('hilo-2', estado),
  ...(estado.tercero === true ? carrete('hilo-3', estado) : []),
  ...cuerdas(estado),
  ...leyenda(),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 42 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
