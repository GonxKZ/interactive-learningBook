/**
 * Un hilo dorado y los tres con los que puede hablar: uno de su warp, otro de otro warp de su bloque y otro de otro
 * bloque. En cada nivel hay un sitio donde se deja el dato y una barra que se baja para esperar, y cuanto más lejos está el
 * otro, más hacia quien mira hay que ir: registros, memoria compartida y memoria global.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Nivel = 'warp' | 'bloque' | 'rejilla';

export interface Estado {
  /** Por dónde va el dato. */
  readonly por: Nivel | null;
  /** Si se está esperando a los demás, con la barra bajada. */
  readonly espera: boolean;
}

export const REPOSO: Estado = { por: null, espera: false };

export const estadoDelPaso = pasosDe<Estado>({
  'de-cerca-a-lejos': [
    { por: 'warp', espera: false },
    { por: 'bloque', espera: false },
    { por: 'bloque', espera: true },
    { por: 'rejilla', espera: false },
    { por: 'rejilla', espera: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Los dos bloques que se ven enteros. */
const BLOQUES = [-7.3, 7.3] as const;
const ANCHO = 13.4;
/** Cada uno de los tres warps de un bloque, de atrás adelante. El dorado está en el de delante. */
const WARPS = [-4.9, -3, -1.1] as const;
const CARRILES = 32;
const ENTRE = 0.37;
const SUELO = 0.3;
const ZOCALO = SUELO + 0.25;

/** Dónde está cada hilo de los que hablan: el bloque, el warp y el carril. */
const sitio = (bloque: 0 | 1, warp: 0 | 1 | 2, carril: number): V3 => [
  BLOQUES[bloque] + (carril - (CARRILES - 1) / 2) * ENTRE,
  ZOCALO,
  WARPS[warp],
];
const DORADO = sitio(0, 2, 9);
const OTRO: Readonly<Record<Nivel, V3>> = {
  warp: sitio(0, 2, 20),
  bloque: sitio(0, 1, 26),
  rejilla: sitio(1, 2, 7),
};

const BARRERA_Z = 0.6;
const COMPARTIDA: V3 = [BLOQUES[0], SUELO, 2.2];
const FINAL_Z = 4.4;
const GLOBAL: V3 = [0, 0, 6.3];
/** La casilla en la que se deja el dato, en cada memoria. */
const CASILLA: Readonly<Record<'bloque' | 'rejilla', V3>> = {
  bloque: [-4.6, SUELO + 0.45, 2.2],
  rejilla: [-1.5, 0.55, 6.3],
};

/** Una barra con sus dos postes. Levantada deja pasar, y bajada no. */
function barra(id: string, pieza: string, centro: V3, largo: number, bajada: boolean): readonly Solido[] {
  const [x, y, z] = centro;
  return [
    ...([-1, 1] as const).map((lado): Solido => ({
      id: `${id}/poste/${String(lado)}`,
      pieza,
      forma: 'cilindro',
      en: [x + (lado * largo) / 2, y, z],
      mide: [0.45, 1.5, 0.45],
      material: 'aluminio',
    })),
    caja(id, pieza, [x, y + (bajada ? 0.12 : 1.05), z], [largo, 0.34, 0.34], 'oxido', {
      luz: bajada ? 0.9 : 0,
    }),
  ];
}

/** Los tres warps de un bloque. Al acabar el kernel, los hilos se van y quedan los sitios. */
function bloque(cual: 0 | 1, { por, espera }: Estado): readonly Solido[] {
  const x = BLOQUES[cual];
  const acabado = por === 'rejilla' && espera;
  return [
    caja(`bloque/${String(cual)}`, 'bloque', [x, 0, -1.2], [ANCHO, SUELO, 9.6], 'aluminio', { tono: 0.25 }),
    ...WARPS.flatMap((z, w): readonly Solido[] => {
      const pieza = cual === 0 && w === 2 ? 'warp' : 'bloque';
      return [
        caja(`warp/${String(cual)}/${String(w)}`, pieza, [x, SUELO, z], [12.6, 0.25, 1.2], 'silicio'),
        {
          ...caja(
            `hilos/${String(cual)}/${String(w)}`,
            pieza,
            [x - ((CARRILES - 1) / 2) * ENTRE, ZOCALO, z],
            [0.22, acabado ? 0.06 : 0.5, 0.7],
            'cobre',
          ),
          copias: { cuantas: [CARRILES, 1, 1], paso: [ENTRE, 1, 1] },
        } satisfies Solido,
      ];
    }),
    caja(
      `compartida/${String(cual)}`,
      'bloque/compartida',
      [x, SUELO, COMPARTIDA[2]],
      [12.6, 0.45, 1.9],
      'resina',
      {
        tono: 0.1,
        aparte: [0, 0.8, 0],
        turno: 0.5,
        ...(cual === 0 && {
          impresos: [letra('compartida', 1.15, [-2.4, 0], { tinta: 'claro' })],
        }),
      },
    ),
    ...barra(
      `barrera/${String(cual)}`,
      'bloque/barrera',
      [x, SUELO, BARRERA_Z],
      12.6,
      cual === 0 && por === 'bloque' && espera,
    ),
  ];
}

/** Uno de los que hablan, en alto sobre los demás de su warp, con su registro encima. */
const hablante = (
  id: string,
  pieza: string,
  [x, y, z]: V3,
  {
    material,
    luz,
    fuera,
  }: { readonly material: 'oro' | 'estaño'; readonly luz: number; readonly fuera: boolean },
): readonly Solido[] => [
  {
    id,
    pieza,
    forma: 'cilindro',
    en: [x, y, z],
    mide: [0.62, fuera ? 0.06 : 1.15, 0.62],
    material,
  },
  caja(
    `${id}/registro`,
    pieza,
    [x, y + (fuera ? 0.06 : 1.15), z],
    [0.85, fuera ? 0.02 : 0.32, 0.85],
    'papel',
    {
      luz: fuera ? 0 : luz,
      aparte: [0, 0.8, 0],
      turno: 0.2,
    },
  ),
];

function caminos({ por, espera }: Estado): readonly Solido[] {
  const cabeza = ([x, y, z]: V3): V3 => [x, y + 1.35, z];
  const hilo = (id: string, pieza: string, de: V3, a: V3, arco: number, luce: boolean): readonly Solido[] =>
    flecha(id, pieza, de, a, { radio: 0.1, arco }, { luz: luce ? 1 : 0 });
  const porMemoria = (nivel: 'bloque' | 'rejilla', pieza: string): readonly Solido[] => {
    const casilla = CASILLA[nivel];
    const [x, y, z] = casilla;
    const dejado = por === nivel;
    return [
      caja(`casilla/${nivel}`, pieza, casilla, [1.3, 0.2, 1.3], 'papel', { luz: dejado ? 1 : 0 }),
      ...hilo(`deja/${nivel}`, pieza, cabeza(DORADO), [x - 0.3, y + 0.3, z], 0.9, dejado && !espera),
      ...hilo(`recoge/${nivel}`, pieza, [x + 0.3, y + 0.3, z], cabeza(OTRO[nivel]), 0.9, false),
    ];
  };
  return [
    ...hilo(
      'de-registro-a-registro',
      'warp/registros',
      cabeza(DORADO),
      cabeza(OTRO.warp),
      0.9,
      por === 'warp',
    ),
    ...porMemoria('bloque', 'bloque/compartida'),
    ...porMemoria('rejilla', 'rejilla/global'),
  ];
}

/** La máscara: un diente por carril, delante de los hilos del warp del dorado. */
const mascara = ({ por }: Estado): Solido => ({
  ...caja(
    'mascara',
    'warp/espera',
    [BLOQUES[0] - ((CARRILES - 1) / 2) * ENTRE, ZOCALO, WARPS[2] + 0.5],
    [0.27, 0.24, 0.16],
    'oro',
    { luz: por === 'warp' ? 0.9 : 0 },
  ),
  copias: { cuantas: [CARRILES, 1, 1], paso: [ENTRE, 1, 1] },
});

function rejilla({ por, espera }: Estado): readonly Solido[] {
  return [
    caja('rejilla', 'rejilla', [0, -0.35, 0], [30, 0.35, 16.6], 'carton', { tono: -0.15 }),
    // Los demás bloques del lanzamiento, que están dentro o esperan sitio.
    {
      ...caja('mas-bloques', 'rejilla', [-12, 0, -7.2], [4.2, 0.3, 1.5], 'aluminio', { tono: 0.1 }),
      copias: { cuantas: [6, 1, 1], paso: [4.8, 1, 1] },
    },
    caja('global', 'rejilla/global', GLOBAL, [28.6, 0.55, 2.4], 'resina', {
      aparte: [0, 0, 1.2],
      turno: 0.8,
      impresos: [letra('memoria global', 1.25, [-9, 0], { tinta: 'claro' })],
    }),
    ...barra('final', 'rejilla/final', [0, 0, FINAL_Z], 28.6, por === 'rejilla' && espera),
    ...cartela(
      'dice-final',
      'rejilla/final',
      [9.6, 0, GLOBAL[2] - 0.1],
      { renglones: ['fin del kernel'], cuerpo: 0.95, alza: 0.55 },
      { luz: por === 'rejilla' && espera ? 0.7 : 0 },
    ),
  ];
}

export const montaje = (estado: Estado): Montaje => {
  const { por, espera } = estado;
  const fuera = por === 'rejilla' && espera;
  return conCamara(
    [
      ...rejilla(estado),
      ...bloque(0, estado),
      ...bloque(1, estado),
      mascara(estado),
      ...hablante('dorado', 'warp/registros', DORADO, { material: 'oro', luz: 1, fuera }),
      ...hablante('del-warp', 'warp/registros', OTRO.warp, {
        material: 'estaño',
        luz: por === 'warp' ? 1 : 0,
        fuera,
      }),
      ...hablante('del-bloque', 'bloque', OTRO.bloque, { material: 'estaño', luz: 0, fuera }),
      ...hablante('de-la-rejilla', 'rejilla', OTRO.rejilla, { material: 'estaño', luz: 0, fuera }),
      ...caminos(estado),
    ],
    { grados: -10, altura: 44 },
  );
};
