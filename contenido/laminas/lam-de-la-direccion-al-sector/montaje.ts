/**
 * Delante, los treinta y dos carriles. Detrás, los sectores que tocan, uno al lado de otro, cada uno con sus ocho números
 * y en oro los que alguien ha pedido. Luego, las treinta y dos líneas de un trozo de la L1, con cuatro huecos cada una. Y
 * al fondo, de dónde ha venido todo, con dos montones: lo que ha viajado y lo que se usa. Un piso son 128 bytes.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, flecha, medidaDe, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Pieza = 'warp' | 'sectores' | 'l1/linea' | 'dram';
export interface Estado {
  /** Cuántos números hay de un carril al siguiente. */
  readonly paso: 1 | 2 | 8 | 32;
  readonly enciende: Pieza | null;
}

export const REPOSO: Estado = { paso: 1, enciende: null };

const contar = (paso: Estado['paso']): readonly Estado[] =>
  (['warp', 'sectores', 'l1/linea', 'dram'] as const).map((enciende) => ({ paso, enciende }));

export const estadoDelPaso = pasosDe<Estado>({
  seguidos: contar(1),
  'uno-de-cada-dos': contar(2),
  'uno-de-cada-ocho': contar(8),
  'uno-de-cada-treinta-y-dos': contar(32),
}) satisfies EstadoDelPaso<Estado>;

const CARRILES = 32;
/** En un sector caben ocho números, y en una línea, cuatro sectores. */
const [EN_UN_SECTOR, EN_UNA_LINEA, BYTES] = [8, 4, 4];
const ANCHO = 0.8;
/** Dónde queda cada fila, de delante atrás. */
const [LETREROS, FILA_CARRILES, FILA_SECTORES, FILA_L1, FONDO] = [8.3, 6.2, 3.2, -0.9, -6.4];
/** Un número: lo que mide y lo que hay de uno a otro. */
const NUMERO = 0.27;

const luzDe = ({ enciende }: Estado, pieza: Pieza, cuanta = 0.6): number => (enciende === pieza ? cuanta : 0);
const xDe = (carril: number): number => (carril - (CARRILES - 1) / 2) * ANCHO;

/** Los sectores que tocan los carriles, por orden, con lo que se usa de cada uno. */
function sectoresDe({ paso }: Estado) {
  const suyos = Array.from({ length: CARRILES }, (_, carril) => Math.floor((carril * paso) / EN_UN_SECTOR));
  return [...new Set(suyos)].map((numero) => {
    const carriles = suyos.flatMap((suyo, carril) => (suyo === numero ? [carril] : []));
    const medio = carriles.reduce((suma, carril) => suma + xDe(carril), 0) / carriles.length;
    return {
      numero,
      carriles,
      x: medio,
      linea: Math.floor(numero / EN_UNA_LINEA),
      hueco: numero % EN_UNA_LINEA,
    };
  });
}

const EN_FILA = 16;
/** El hueco de una línea de la L1. */
const huecoDe = (linea: number, hueco: number, y: number): V3 => [
  ((linea % EN_FILA) - (EN_FILA - 1) / 2) * 1.62 + (hueco - 1.5) * 0.37,
  y,
  FILA_L1 + (Math.floor(linea / EN_FILA) - 0.5) * 1.5,
];

/** Un sector con sus ocho números: la base y, encima, en oro, los que se han pedido. */
function sector(id: string, pieza: Pieza, en: V3, usa: number, escala: number, mas: Mas): readonly Solido[] {
  const [x, y, z] = en;
  const cada = EN_UN_SECTOR / usa;
  const numero = NUMERO * escala;
  return [
    caja(id, pieza, en, [0.68 * escala, 0.22 * escala, EN_UN_SECTOR * numero + 0.06], 'papel', mas),
    {
      ...caja(
        `${id}/usa`,
        pieza,
        [x, y + 0.22 * escala, z + (0.5 - EN_UN_SECTOR / 2) * numero],
        [0.56 * escala, 0.12 * escala, 0.21 * escala],
        'oro',
        { ...mas, luz: (mas.luz ?? 0) * 0.4 },
      ),
      copias: { cuantas: [1, 1, usa], paso: [1, 1, cada * numero] },
    },
  ];
}

function carriles(estado: Estado): readonly Solido[] {
  const { paso, enciende } = estado;
  const deByte = (carril: number): string => String(carril * paso * BYTES);
  return [
    {
      ...caja('carril', 'warp', [xDe(0), 0, FILA_CARRILES], [0.66, 0.35, 1.1], 'papel', {
        luz: luzDe(estado, 'warp', 0.5),
      }),
      copias: { cuantas: [CARRILES, 1, 1], paso: [ANCHO, 1, 1] },
    },
    ...sectoresDe(estado).flatMap(({ carriles: suyos, x }) =>
      suyos.flatMap((carril) =>
        flecha(
          `pide/${String(carril)}`,
          'warp',
          [xDe(carril), 0.4, FILA_CARRILES - 0.4],
          [
            x,
            enciende === 'l1/linea' || enciende === 'dram' ? 0.12 : 0.45,
            FILA_SECTORES + (((carril * paso) % EN_UN_SECTOR) - (EN_UN_SECTOR - 1) / 2) * NUMERO,
          ],
          { arco: 0.8, radio: 0.04, tendida: enciende !== 'warp' },
          { luz: enciende === 'sectores' ? 0.8 : 0 },
        ),
      ),
    ),
    ...cartela(
      'dice/direcciones',
      'warp',
      [-6.6, 0, LETREROS],
      {
        renglones: [`bytes ${[0, 1, 2].map(deByte).join(', ')} … ${deByte(CARRILES - 1)}`],
        cuerpo: 0.95,
        ancho: 16,
      },
      { luz: luzDe(estado, 'warp') },
    ),
    ...cartela(
      'dice/sectores',
      'sectores',
      [7.6, 0, LETREROS],
      {
        renglones: [enciende === 'warp' ? '…' : `${String(sectoresDe(estado).length)} sectores`],
        cuerpo: 0.95,
        ancho: 11.4,
      },
      { luz: luzDe(estado, 'sectores') },
    ),
  ];
}

/** Los sectores en su fila, donde se apuntan, o ya metidos en su línea. */
function sectores(estado: Estado): readonly Solido[] {
  const { enciende } = estado;
  const guardados = enciende === 'l1/linea' || enciende === 'dram';
  return [
    caja('apuntados', 'sectores', [0, 0, FILA_SECTORES], [CARRILES * ANCHO + 0.3, 0.1, 2.5], 'carton', {
      luz: luzDe(estado, 'sectores', 0.15),
    }),
    ...(enciende === 'warp'
      ? []
      : sectoresDe(estado).flatMap(({ numero, carriles: suyos, x, linea, hueco }) =>
          sector(
            `sector/${String(numero)}`,
            guardados ? 'l1/linea' : 'sectores',
            guardados ? huecoDe(linea, hueco, 0.45) : [x, 0.1, FILA_SECTORES],
            suyos.length,
            guardados ? 0.5 : 1,
            {
              luz: enciende === 'sectores' || enciende === 'l1/linea' ? 0.5 : 0,
              turno: 0.3 * (x / 26 + 0.5),
            },
          ),
        )),
  ];
}

function cache(estado: Estado): readonly Solido[] {
  const usadas = new Set(sectoresDe(estado).map(({ linea }) => linea));
  return [
    caja('l1', 'l1', [0, 0, FILA_L1], [26.4, 0.3, 3.2], 'laca'),
    ...Array.from({ length: CARRILES }, (_, linea): readonly Solido[] => {
      const [x, , z] = huecoDe(linea, 1.5, 0);
      const suya = usadas.has(linea);
      const pieza = suya ? 'l1/linea' : 'l1';
      return [
        caja(`linea/${String(linea)}`, pieza, [x, 0.3, z], [1.54, 0.1, 1.28], 'ceramica', {
          luz: suya ? luzDe(estado, 'l1/linea', 0.25) : 0,
        }),
        {
          ...caja(
            `linea/${String(linea)}/huecos`,
            pieza,
            [x - 1.5 * 0.37, 0.4, z],
            [0.33, 0.03, 1.14],
            'resina',
          ),
          copias: { cuantas: [EN_UNA_LINEA, 1, 1], paso: [0.37, 1, 1] },
        },
      ];
    }).flat(),
  ];
}

const varios = (
  id: string,
  pieza: string,
  en: V3,
  mide: V3,
  cuantos: number,
  paso: number,
  material: Material,
): Solido => ({
  ...caja(id, pieza, en, mide, material),
  copias: { cuantas: [cuantos, 1, 1], paso: [paso, 1, 1] },
});

const [ANCHO_DE_LA_CUENTA] = medidaDe({ renglones: ['viajan 1024'], cuerpo: 1.15 });

/** Los cuatro sectores de una línea, uno al lado de otro. */
const piso4 = (id: string, [x, y, z]: V3, material: Material, mas: Mas): Solido => ({
  ...caja(id, 'dram', [x - 1.5 * 0.86, y, z], [0.78, 0.34, 2.2], material, mas),
  copias: { cuantas: [EN_UNA_LINEA, 1, 1], paso: [0.86, 1, 1] },
});

function memorias(estado: Estado): readonly Solido[] {
  const { enciende } = estado;
  const viajan = sectoresDe(estado).length / EN_UNA_LINEA;
  const [MONTON, VIAJA, USA] = [2.7, FONDO - 1.6, FONDO + 1.4];
  const enCuenta = enciende === 'dram';
  const contado = enCuenta || enciende === null;
  const nombre = (id: string, pieza: string, dice: string, x: number, z: number): readonly Solido[] =>
    cartela(id, pieza, [x, 0, z], { renglones: [dice], cuerpo: 1.15 });
  return [
    caja('l2', 'l2', [-5.6, 0, -4], [9.4, 0.35, 1.5], 'laca', { tono: -0.3 }),
    varios('l2/lineas', 'l2', [-9.65, 0.35, -4], [1, 0.08, 1.1], 8, 1.157, 'ceramica'),
    varios('dram/chips', 'dram', [-8.6, 0.2, FONDO - 0.6], [2.4, 0.5, 1.9], 3, 3, 'resina'),
    caja('dram', 'dram', [-5.6, 0, FONDO - 0.6], [9.4, 0.2, 2.6], 'plastico', {
      luz: luzDe(estado, 'dram', 0.2),
    }),
    ...nombre('l1/dice', 'l1', 'L1', -14.9, FILA_L1),
    ...nombre('l2/dice', 'l2', 'L2', -11.9, -4),
    ...nombre('dram/dice', 'dram', 'DRAM', -12.5, FONDO - 0.6),
    // Los dos montones, uno detrás de otro. En cada piso, los cuatro sectores de una línea.
    ...[VIAJA, USA].map((z, i) =>
      caja(`monton/${String(i)}`, 'dram', [MONTON, 0, z], [4.2, 0.15, 2.7], 'carton'),
    ),
    ...Array.from({ length: contado ? viajan : 0 }, (_, piso) =>
      piso4(`viaja/${String(piso)}`, [MONTON, 0.15 + piso * 0.4, VIAJA], 'papel', {
        luz: enCuenta ? 0.6 : 0,
        turno: 0.1 * piso,
      }),
    ),
    piso4('usa', [MONTON, 0.15, USA], 'oro', { luz: enCuenta ? 0.4 : 0 }),
    ...cartela(
      'dice/bytes',
      'dram',
      [MONTON + 6.9, 0, USA],
      {
        renglones: [`viajan ${contado ? String(viajan * 128) : '…'}`, 'se usan 128'],
        cuerpo: 1.15,
        // Lo que mide con el número más largo, para que no cambie al contar.
        ancho: ANCHO_DE_LA_CUENTA,
      },
      { luz: luzDe(estado, 'dram') },
    ),
  ];
}

export const montaje = (estado: Estado): Montaje =>
  conCamara([...carriles(estado), ...sectores(estado), ...cache(estado), ...memorias(estado)], {
    grados: -6,
    altura: 46,
  });
