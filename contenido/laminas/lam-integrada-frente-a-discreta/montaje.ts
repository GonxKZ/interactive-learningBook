/**
 * De izquierda a derecha, por donde pasa un dato: la memoria del ordenador, el chip que lleva la CPU y una GPU, el cable y la
 * tarjeta con su memoria. Lo ancho que es cada paso está a escala. Todos se hacen con las mismas rayas, y por una raya
 * pasan tantos bytes como por un carril del cable: ocho en el cable, cincuenta y cinco en la memoria de todos y ciento
 * cincuenta y ocho en la de la tarjeta.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Pieza = 'chip/cpu' | 'chip/integrada' | 'memoria' | 'cable' | 'tarjeta/memoria' | 'tarjeta/gpu';

export interface Estado {
  /** Dónde se ha escrito ya, además de donde esté pasando algo. */
  readonly enLaMemoria: boolean;
  readonly enLaTarjeta: boolean;
  /** Lo que se usa en el paso. */
  readonly usa: Pieza | null;
}

export const REPOSO: Estado = { enLaMemoria: true, enLaTarjeta: true, usa: null };
const NADA: Estado = { enLaMemoria: false, enLaTarjeta: false, usa: null };

export const estadoDelPaso = pasosDe<Estado>({
  integrada: [
    { ...NADA, usa: 'chip/cpu' },
    { ...NADA, enLaMemoria: true, usa: 'memoria' },
    { ...NADA, enLaMemoria: true, usa: 'chip/integrada' },
  ],
  discreta: [
    { ...NADA, usa: 'chip/cpu' },
    { ...NADA, enLaMemoria: true, usa: 'memoria' },
    { ...NADA, enLaMemoria: true, usa: 'cable' },
    { ...REPOSO, usa: 'tarjeta/memoria' },
    { ...REPOSO, usa: 'tarjeta/gpu' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo que se usa en el paso, encendido a medias: lo que más brilla es el dato. */
const luzDe = ({ usa }: Estado, pieza: Pieza, cuanta = 0.3): number => (usa === pieza ? cuanta : 0);

/** Los GB/s que pasan por cada sitio, como mucho. */
const CAUDAL = { memoria: 89.6, cable: 13, tarjeta: 256 } as const;
const CARRILES = 8;
/** Lo que hay de una raya a la siguiente. */
const RAYA = 0.057;
const rayasDe = (caudal: number): number => Math.round((caudal * CARRILES) / CAUDAL.cable);

/** Un paso, con las rayas que le tocan. */
function paso(
  id: string,
  pieza: Pieza,
  [desde, hasta]: readonly [number, number],
  [y, z]: readonly [number, number],
  caudal: number,
  mas: Mas,
): readonly Solido[] {
  const [rayas, largo, medio] = [rayasDe(caudal), hasta - desde, (desde + hasta) / 2];
  const ancho = rayas * RAYA;
  return [
    caja(`${id}/fondo`, pieza, [medio, y, z], [largo, 0.1, ancho + 0.12], 'plastico', mas),
    {
      ...caja(
        `${id}/rayas`,
        pieza,
        [medio, y + 0.1, z - ((rayas - 1) * RAYA) / 2],
        [largo, 0.05, 0.034],
        'cobre',
        mas,
      ),
      copias: { cuantas: [1, 1, rayas], paso: [1, 1, RAYA] },
    },
  ];
}

const SUELO = 0.4;
/** Un dato: un bloque de cuatro por tres. */
const dato = (id: string, pieza: Pieza, en: V3, esta: boolean, nace: V3, luz: number): readonly Solido[] =>
  esta
    ? [
        {
          ...caja(id, pieza, [en[0] - 0.42, en[1], en[2] - 0.28], [0.24, 0.3, 0.24], 'papel', {
            luz,
            turno: 0.3,
          }),
          copias: { cuantas: [4, 1, 3], paso: [0.28, 1, 0.28] },
        },
      ]
    : [caja(id, pieza, nace, [0.02, 0.02, 0.02], 'papel')];

/** Un chip con su nombre encima. */
const chip = (
  id: string,
  pieza: Pieza,
  en: V3,
  mide: V3,
  dice: string,
  cuerpo: number,
  luz: number,
  material: Material = 'silicio',
): Solido =>
  caja(id, pieza, en, mide, material, { luz, impresos: [letra(dice, cuerpo, [0, 0], { tinta: 'claro' })] });

function ordenador(estado: Estado): readonly Solido[] {
  const { usa } = estado;
  const leen = usa === 'chip/integrada' || usa === 'cable';
  const memoria = { luz: usa === 'memoria' || leen ? 0.45 : 0 };
  return [
    caja('placa', null, [-8.1, 0, 0], [12.6, SUELO, 11.6], 'laca'),
    // Dos módulos con sus chips.
    ...[-12.9, -11.3].map((x) =>
      caja(`modulo/${String(x)}`, 'memoria', [x, SUELO, 0], [1.3, 0.25, 9.6], 'laca', { tono: -0.4 }),
    ),
    {
      ...caja('modulos/chips', 'memoria', [-12.9, SUELO + 0.25, -3.6], [1, 0.3, 1.9], 'resina', {
        luz: luzDe(estado, 'memoria', 0.35),
      }),
      copias: { cuantas: [2, 1, 4], paso: [1.6, 1, 2.4] },
    },
    ...paso('bus', 'memoria', [-10.6, -8.1], [SUELO, 0], CAUDAL.memoria, memoria),
    // El procesador. La barra de la izquierda reparte lo que llega entre los dos.
    caja('chip', 'chip', [-5.1, SUELO, 0], [6, 0.35, 9.6], 'ceramica'),
    caja('chip/reparte', 'chip', [-7.55, SUELO + 0.35, 0], [0.6, 0.3, 8.6], 'cobre', { luz: leen ? 0.4 : 0 }),
    chip(
      'chip/cpu',
      'chip/cpu',
      [-4.7, SUELO + 0.35, -2.3],
      [4.6, 0.55, 3.8],
      'CPU',
      1.5,
      luzDe(estado, 'chip/cpu'),
    ),
    chip(
      'chip/gpu',
      'chip/integrada',
      [-4.7, SUELO + 0.35, 2.3],
      [4.6, 0.55, 3.8],
      '780M',
      1.3,
      luzDe(estado, 'chip/integrada'),
    ),
    ...cartela(
      'memoria/dice',
      'memoria',
      [-10.6, 0, 7],
      { renglones: ['RAM', '89,6 GB/s'], cuerpo: 0.95, ancho: 6.6 },
      { luz: luzDe(estado, 'memoria') },
    ),
    ...dato('dato/cpu', 'chip/cpu', [-6.2, SUELO + 0.9, -1], usa === 'chip/cpu', [-6.2, SUELO + 0.7, -1], 1),
    ...dato(
      'dato/memoria',
      'memoria',
      [-12.9, SUELO + 0.55, 1.2],
      estado.enLaMemoria,
      [-10, SUELO + 0.15, 0],
      usa === null ? 0.5 : 1,
    ),
    ...dato(
      'dato/integrada',
      'chip/integrada',
      [-6.2, SUELO + 0.9, 1.1],
      usa === 'chip/integrada',
      [-9, SUELO + 0.15, 0.4],
      1,
    ),
  ];
}

function tarjeta(estado: Estado): readonly Solido[] {
  const { usa } = estado;
  const X = 10.3;
  const suya = { luz: usa === 'tarjeta/gpu' || usa === 'tarjeta/memoria' ? 0.45 : 0 };
  return [
    ...paso('cable', 'cable', [-2.1, 4.3], [SUELO + 0.05, 0], CAUDAL.cable, {
      luz: luzDe(estado, 'cable', 0.9),
    }),
    // Las dos puntas en las que se enchufa.
    ...[-2, 4.2].map((x) =>
      caja(`punta/${String(x)}`, 'cable', [x, SUELO - 0.05, 0], [0.5, 0.4, 0.9], 'oro'),
    ),
    ...cartela(
      'cable/dice',
      'cable',
      [1.15, 0, 1.9],
      { renglones: ['13 GB/s'], cuerpo: 0.95 },
      { luz: luzDe(estado, 'cable') },
    ),
    ...dato('dato/cable', 'cable', [1.1, SUELO + 0.2, 0], usa === 'cable', [-2, SUELO + 0.15, 0], 1),
    caja('tarjeta', 'tarjeta', [X, 0, 0], [12.4, SUELO, 11.6], 'laca', { tono: -0.3 }),
    {
      ...caja('tarjeta/chips', 'tarjeta/memoria', [5.9, SUELO, -3.45], [1.9, 0.55, 1.9], 'resina', {
        luz: luzDe(estado, 'tarjeta/memoria', 0.35),
      }),
      copias: { cuantas: [1, 1, 4], paso: [1, 1, 2.3] },
    },
    ...paso('tarjeta/bus', 'tarjeta/memoria', [7, 10.2], [SUELO, 0], CAUDAL.tarjeta, suya),
    caja('tarjeta/base', 'tarjeta/gpu', [13.2, SUELO, 0], [5.8, 0.35, 9.6], 'ceramica', {
      luz: luzDe(estado, 'tarjeta/gpu', 0.3),
    }),
    chip(
      'tarjeta/gpu',
      'tarjeta/gpu',
      [13.2, SUELO + 0.35, 0],
      [4.9, 0.55, 6.6],
      'RTX 4070',
      0.88,
      luzDe(estado, 'tarjeta/gpu'),
    ),
    ...cartela(
      'tarjeta/dice',
      'tarjeta/memoria',
      [7.8, 0, 7],
      { renglones: ['su memoria', '256 GB/s'], cuerpo: 0.95, ancho: 7.2 },
      { luz: luzDe(estado, 'tarjeta/memoria') },
    ),
    ...dato(
      'dato/tarjeta',
      'tarjeta/memoria',
      [5.9, SUELO + 0.55, 1.15],
      estado.enLaTarjeta,
      [4.2, SUELO + 0.2, 0],
      usa === null ? 0.5 : 1,
    ),
    ...dato(
      'dato/gpu',
      'tarjeta/gpu',
      [11.6, SUELO + 0.9, 2.2],
      usa === 'tarjeta/gpu',
      [10, SUELO + 0.2, 1],
      1,
    ),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...ordenador(estado), ...tarjeta(estado)], { grados: -7, altura: 47 });
