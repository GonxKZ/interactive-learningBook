/**
 * Un transistor de la fila 7935, cortado por la mitad: a la izquierda su vaso, a la derecha el cable de su columna y, entre
 * los dos, el trozo de cristal que la puerta abre y cierra. El depósito del cable tiene por dentro diez veces la base del
 * vaso, así que los niveles a los que se quedan son los de la cuenta: (1 × vaso + 10 × cable) / 11. La raya de cobre es la
 * mitad, 0,75 voltios.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Mirada = 'vaso' | 'cable' | 'puerta' | 'canal' | 'orillas';

/** Cómo está el camino de debajo del óxido. */
type Camino = 'no-hay' | 'se-forma' | 'entero' | 'cortado' | 'se-cuela-uno';

export interface Estado {
  readonly ocurre: readonly Mirada[];
  /** Voltios en el vaso y en el cable. */
  readonly vaso: number;
  readonly cable: number;
  /** La tensión de la puerta. Para abrir del todo tiene que pasar de 1,5. */
  readonly puerta: 0 | 1.5 | 'mas';
  readonly camino: Camino;
  /** Un cable el doble de largo. */
  readonly largo?: boolean;
}

const LLENO = 1.5;
const CUERPO = 1.94;
const FONDO = 6;
const HONDO = 14;
const SUELO = 3.4;
/** De la orilla del vaso a la del cable, lo que hay bajo la puerta. */
const PASO = { desde: -4.6, hasta: 3.4 } as const;
const MEDIO = (PASO.desde + PASO.hasta) / 2;
const LARGO = PASO.hasta - PASO.desde;
const EL_VASO = -10;
const EL_CABLE = 11;
const ALTO = 7;
const PARED = 0.2;
/** A qué altura queda, dentro del vaso o del depósito, un nivel de 0 a 1. */
const alturaDe = (nivel: number): number => SUELO + PARED + (ALTO - 1.6 * PARED) * nivel;
const decimales = new Intl.NumberFormat('es', { maximumFractionDigits: 3 });
const voltios = (cuantos: number): string => `${decimales.format(cuantos)}\u202fV`;

const enciende = ({ ocurre }: Estado, cual: Mirada): number => (ocurre.includes(cual) ? 1 : 0);

function cristal(estado: Estado): readonly Solido[] {
  const luz = enciende(estado, 'orillas') * 0.6;
  return [
    // Sigue hacia atrás, por debajo de la línea de la fila, donde están las demás celdas.
    caja('cristal', 'cristal', [1, 0, FONDO / 2 - HONDO / 2], [33, SUELO, HONDO], 'silicio'),
    // Los átomos, en la cara cortada. Se repiten a la misma distancia de punta a punta.
    {
      id: 'atomos',
      pieza: 'cristal',
      forma: 'esfera',
      en: [-14.6, 0.35, FONDO / 2],
      mide: [0.42, 0.42, 0.42],
      material: 'estaño',
      copias: { cuantas: [29, 2, 1], paso: [1.114, 0.72, 0] },
    },
    caja('orilla/vaso', 'orillas', [-10.05, 1.7, 0], [10.9, SUELO - 1.65, FONDO + 0.1], 'estaño', { luz }),
    caja('orilla/cable', 'orillas', [10.45, 1.7, 0], [14.1, SUELO - 1.65, FONDO + 0.1], 'estaño', { luz }),
  ];
}

const ELECTRONES = 12;
/** Dónde está cada electrón: en su orilla, o repartidos por el camino hasta donde llega. */
function electron(i: number, camino: Camino): readonly [number, number] {
  const delVaso = i < ELECTRONES / 2;
  const lugar = delVaso ? i : i - ELECTRONES / 2;
  const enSuOrilla: readonly [number, number] = delVaso
    ? [PASO.desde - 1.2 - lugar * 1.5, 2.1 + (lugar % 2) * 0.55]
    : [PASO.hasta + 1.2 + lugar * 1.8, 2.1 + (lugar % 2) * 0.55];
  const alta = SUELO - 0.62;
  switch (camino) {
    case 'entero':
      return [PASO.desde + (LARGO * (i + 0.5)) / ELECTRONES, alta];
    case 'se-forma':
      return lugar < 2
        ? [delVaso ? PASO.desde + 0.5 + lugar * 0.9 : PASO.hasta - 0.5 - lugar * 0.9, alta]
        : enSuOrilla;
    case 'cortado':
      // Con la puerta corta de tensión, del lado del vaso ya no queda ninguno.
      return delVaso ? enSuOrilla : lugar < 4 ? [PASO.hasta - 0.6 - lugar * 1.1, alta] : enSuOrilla;
    case 'se-cuela-uno':
      return i === ELECTRONES / 2 ? [MEDIO, alta - 0.7] : enSuOrilla;
    case 'no-hay':
      return enSuOrilla;
  }
}

function canal(estado: Estado): readonly Solido[] {
  const { camino } = estado;
  const entero = camino === 'entero';
  const luz = enciende(estado, 'canal');
  return [
    // Sin camino es una lámina finísima dentro del cristal.
    caja(
      'canal',
      'canal',
      [MEDIO, entero ? SUELO - 0.5 : SUELO - 0.3, 0],
      [entero ? LARGO : LARGO - 1, entero ? 0.5 : 0.05, entero ? FONDO + 0.1 : FONDO - 1],
      'dato',
      { luz: entero ? 0.5 + luz / 2 : 0 },
    ),
    ...Array.from({ length: ELECTRONES }, (_, i): Solido => {
      const [x, y] = electron(i, camino);
      return {
        id: `electron/${String(i)}`,
        // El que no ha entrado en el camino es de su orilla.
        pieza: x > PASO.desde && x < PASO.hasta ? 'canal' : 'orillas',
        forma: 'esfera',
        en: [x, y, FONDO / 2 + 0.1],
        mide: [0.62, 0.62, 0.62],
        material: 'dato',
        luz: 1,
      };
    }),
  ];
}

const DICE = { 0: '0 V', 1.5: '1,5 V', mas: '> 1,5 V' } as const;

function puerta(estado: Estado): readonly Solido[] {
  const sube = estado.puerta !== 0;
  const luz = sube ? 0.5 + enciende(estado, 'puerta') / 2 : 0;
  return [
    caja('oxido', 'oxido', [MEDIO, SUELO, 0], [LARGO + 0.6, 0.55, FONDO + 0.1], 'vidrio'),
    caja('puerta', 'puerta', [MEDIO, SUELO + 0.55, 0], [LARGO - 0.2, 1.9, FONDO + 0.1], 'electrodo', {
      luz,
      impresos: [letra('puerta', 2.16)],
    }),
    // La línea de palabra sigue hacia atrás, y es la puerta de todas las demás celdas de la fila.
    caja('linea', 'linea-de-palabra', [MEDIO, SUELO + 0.55, -6.95], [2.6, 1.3, 7.8], 'electrodo', {
      luz: luz * 0.6,
    }),
  ];
}

function deposito(
  id: string,
  pieza: string,
  x: number,
  mide: readonly [number, number],
  voltaje: number,
): Solido {
  return {
    id,
    pieza,
    forma: 'vaso',
    en: [x, SUELO, 0],
    mide: [mide[0], ALTO, mide[1]],
    material: 'electrodo',
    tono: 0.3,
    pared: PARED,
    lleno: voltaje / LLENO,
    corta: 'siempre',
  };
}

/** Lo que marca cada sitio, delante de él. */
function medidas(estado: Estado): readonly Solido[] {
  const una = (
    id: string,
    pieza: string,
    x: number,
    renglones: readonly string[],
    ancho: number,
    luz: number,
  ): Solido =>
    enCuesta(
      tarjeta(
        id,
        pieza,
        [x, 0, 13.7],
        { renglones, cuerpo: CUERPO, ancho, fondo: 5.4, grosor: 0.35 },
        { luz },
      ),
      35,
    );
  return [
    una('marca/vaso', 'vaso', -12.6, ['vaso', voltios(estado.vaso)], 12.2, enciende(estado, 'vaso')),
    una('marca/puerta', 'puerta', 0.2, ['puerta', DICE[estado.puerta]], 12.4, enciende(estado, 'puerta')),
    una(
      'marca/cable',
      'linea-de-bit',
      13,
      ['cable', voltios(estado.cable)],
      12.2,
      enciende(estado, 'cable'),
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...cristal(estado),
  ...canal(estado),
  ...puerta(estado),
  // Por dentro, 2 × 2 y 10 × 4: la décima parte.
  deposito('vaso', 'vaso', EL_VASO, [2.4, 2.4], estado.vaso),
  deposito('cable', 'linea-de-bit', EL_CABLE, [10.4, estado.largo === true ? 8.4 : 4.4], estado.cable),
  caja('mitad', 'linea-de-bit', [2.6, alturaDe(0.5) - 0.06, 0.1], [28.6, 0.12, 0.12], 'cobre', {
    luz: enciende(estado, 'cable'),
  }),
  ...medidas(estado),
];

const MITAD = LLENO / 2;
/** A qué nivel se quedan los dos, si en el cable caben `veces` lo que en el vaso. */
const seIgualan = (vaso: number, veces: number): number => (vaso + veces * MITAD) / (1 + veces);
const DIEZ = 10;

export const REPOSO: Estado = {
  ocurre: ['canal', 'cable'],
  vaso: seIgualan(LLENO, DIEZ),
  cable: seIgualan(LLENO, DIEZ),
  puerta: 'mas',
  camino: 'entero',
};
/** La cámara no se mueve en ningún caso. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 30 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 5e-9,
  pose: POSE,
  corte: { grados: 90, pasaPor: [EL_VASO, 0, 0], recorrido: 4.2, parte: 0.5 },
  solidos: solidos(estado),
});

const CERRADO = { vaso: LLENO, cable: MITAD, puerta: 0, camino: 'no-hay' } as const satisfies Omit<
  Estado,
  'ocurre'
>;
const conCero = seIgualan(0, DIEZ);
const conVeinte = seIgualan(LLENO, 2 * DIEZ);

const PASOS = {
  abrir: [
    { ...CERRADO, ocurre: ['orillas'] },
    { ...CERRADO, ocurre: ['puerta'], puerta: 'mas', camino: 'se-forma' },
    // A medio camino: lo que ha perdido el vaso lo ha ganado el cable, 1 × 1,2 + 10 × 0,78 = 9.
    { ocurre: ['canal'], vaso: 1.2, cable: 0.78, puerta: 'mas', camino: 'entero' },
    REPOSO,
  ],
  'guardaba-un-cero': [
    { ...CERRADO, ocurre: ['vaso'], vaso: 0 },
    { ocurre: ['canal', 'cable'], vaso: conCero, cable: conCero, puerta: 'mas', camino: 'entero' },
  ],
  'cable-mas-largo': [
    { ...CERRADO, ocurre: ['cable'], largo: true },
    {
      ocurre: ['canal', 'cable'],
      vaso: conVeinte,
      cable: conVeinte,
      puerta: 'mas',
      camino: 'entero',
      largo: true,
    },
  ],
  'cerrado-gotea': [
    { ...CERRADO, ocurre: ['vaso'] },
    { ...CERRADO, ocurre: ['vaso', 'canal'], vaso: 1.2, camino: 'se-cuela-uno' },
  ],
  'puerta-corta': [
    { ocurre: ['puerta', 'vaso'], vaso: LLENO, cable: LLENO, puerta: 'mas', camino: 'entero' },
    { ocurre: ['puerta', 'vaso'], vaso: 0.8, cable: LLENO, puerta: 1.5, camino: 'cortado' },
  ],
} satisfies Record<string, readonly Estado[]>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
