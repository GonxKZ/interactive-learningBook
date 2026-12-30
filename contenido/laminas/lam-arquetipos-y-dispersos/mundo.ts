/**
 * Quién está en cada sitio, y cómo queda todo en cada paso. Los órdenes son los que escribe `ecs/mundo`. En las pruebas se
 * repite cada caso con el motor del laboratorio, y salen los mismos órdenes y los mismos bytes.
 */
import { pasosDe } from '#dominio/montaje/formas.ts';
import { BARRIL, FLECHA, TONEL } from './figuras.ts';

export type Componente = 'pos' | 'vel' | 'vida' | 'dib';
export const BYTES: Readonly<Record<Componente, number>> = { pos: 8, vel: 8, vida: 4, dib: 16 };
export type Letra = 'A' | 'B' | 'C' | 'D';
/** Lo que lleva cada tabla. */
export const COLUMNAS: Readonly<Record<Letra, readonly Componente[]>> = {
  A: ['pos', 'vel', 'vida', 'dib'],
  B: ['pos', 'vida', 'dib'],
  C: ['pos', 'vel', 'dib'],
  D: ['pos', 'dib'],
};

/** El número de una entidad, o nadie, que es un hueco. */
export type Quien = number | null;
/** Lo que se acaba de copiar de una entidad. */
export interface Copia {
  readonly quien: number;
  readonly datos: readonly Componente[];
}
export interface Estado {
  /** Quién hay en cada fila, de arriba abajo. La tabla que falta no se ha creado. */
  readonly tablas: Readonly<Partial<Record<Letra, readonly Quien[]>>>;
  /** Lo que pone en la casilla de cada entidad. A veces va un paso por detrás. */
  readonly sitio: readonly string[];
  /** De quién es cada valor, en el orden en que están. */
  readonly almacenes: Readonly<Record<Componente, readonly number[]>>;
  /** Lo que pone en la casilla de cada entidad en el almacén de las velocidades. */
  readonly lugar: readonly (number | null)[];
  /** La fila que se acaba de copiar. Sus dados enseñan cuántos bytes son. */
  readonly copia?: Copia;
  /** Los valores que se acaban de mover en los almacenes. */
  readonly tapan?: readonly Copia[];
  /** Las casillas que se miran o se corrigen. De cada una sale un hilo. */
  readonly casillas?: { readonly de: 'sitio' | 'lugar'; readonly quienes: readonly number[] };
  /** Las tablas que le valen a quien pregunta. */
  readonly valen?: readonly Letra[];
  /** Lo que se está recorriendo. Al mover, una tabla o un almacén. Al dibujar, todas las tablas o los dibujos. */
  readonly lee?: Letra | 'todas' | 'velocidades' | 'posiciones' | 'dibujos';
  /** El barril, cuando se da con él. */
  readonly hallado?: 'fila' | 'velocidad';
  /** La velocidad que se acaba de escribir y no viene de ningún sitio. */
  readonly nueva?: 'fila' | 'velocidad' | 'las-dos';
  /** Los puntos de vida, cuando se cuentan. */
  readonly vidas?: Readonly<Record<number, number>>;
  /** Los que siguen escritos en la fila 1 de la B después de irse quien estaba. */
  readonly sobran?: number;
  /** Quién acaba de perder los suyos. Si es nadie, se han quitado de los que sobran. */
  readonly golpe?: number | 'nadie';
}

/** Antes de la patada. */
const QUIETO: Estado = {
  tablas: { A: [1, 3], B: [BARRIL, TONEL], C: [FLECHA], D: [0] },
  sitio: ['D 0', 'A 0', 'B 0', 'A 1', 'B 1', 'C 0'],
  almacenes: {
    pos: [0, 1, 2, 3, 4, 5],
    vel: [1, 3, FLECHA],
    vida: [1, 2, 3, 4],
    dib: [0, 1, 2, 3, 4, 5],
  },
  lugar: [null, 0, null, 1, null, 2],
};
/** Con el barril rodando. */
const RODANDO: Estado = {
  tablas: { ...QUIETO.tablas, A: [1, 3, BARRIL], B: [TONEL] },
  sitio: QUIETO.sitio.with(BARRIL, 'A 2').with(TONEL, 'B 0'),
  almacenes: { ...QUIETO.almacenes, vel: [1, 3, FLECHA, BARRIL] },
  lugar: QUIETO.lugar.with(BARRIL, 3),
};
export const REPOSO: Estado = { ...RODANDO, nueva: 'las-dos' };

const SIN_VELOCIDAD = ['pos', 'vida', 'dib'] as const;
const conA = (estado: Estado, tablas: Estado['tablas']): Estado => ({
  ...estado,
  tablas: { ...estado.tablas, ...tablas },
});
const conAlmacenes = (estado: Estado, almacenes: Partial<Estado['almacenes']>): Estado => ({
  ...estado,
  almacenes: { ...estado.almacenes, ...almacenes },
});

const LA_PATADA = ((): readonly Estado[] => {
  const mudado = conA(QUIETO, { A: [1, 3, BARRIL], B: [null, TONEL] });
  const tapado = conA(mudado, { B: [TONEL] });
  const corregido: Estado = { ...RODANDO, almacenes: QUIETO.almacenes, lugar: QUIETO.lugar };
  return [
    QUIETO,
    { ...mudado, copia: { quien: BARRIL, datos: SIN_VELOCIDAD }, nueva: 'fila' },
    mudado,
    { ...tapado, copia: { quien: TONEL, datos: SIN_VELOCIDAD } },
    { ...corregido, casillas: { de: 'sitio', quienes: [BARRIL, TONEL] } },
    { ...RODANDO, lugar: QUIETO.lugar, nueva: 'velocidad' },
    { ...RODANDO, casillas: { de: 'lugar', quienes: [BARRIL] } },
    { ...RODANDO, lee: 'posiciones' },
  ];
})();

const AL_TONEL = ((): readonly Estado[] => {
  const mudado = conA(QUIETO, { A: [1, 3, TONEL], B: [BARRIL] });
  const corregido: Estado = { ...mudado, sitio: QUIETO.sitio.with(TONEL, 'A 2') };
  return [
    QUIETO,
    { ...mudado, copia: { quien: TONEL, datos: SIN_VELOCIDAD } },
    { ...corregido, casillas: { de: 'sitio', quienes: [TONEL] } },
    {
      ...conAlmacenes(corregido, { vel: [1, 3, FLECHA, TONEL] }),
      lugar: QUIETO.lugar.with(TONEL, 3),
      casillas: { de: 'lugar', quienes: [TONEL] },
    },
  ];
})();

const SE_PARA = ((): readonly Estado[] => {
  const mudado = conA(RODANDO, { A: [1, 3], B: [TONEL, BARRIL] });
  const corregido: Estado = { ...mudado, sitio: RODANDO.sitio.with(BARRIL, 'B 1') };
  return [
    RODANDO,
    { ...mudado, copia: { quien: BARRIL, datos: SIN_VELOCIDAD } },
    { ...corregido, casillas: { de: 'sitio', quienes: [BARRIL] } },
    {
      ...conAlmacenes(corregido, { vel: [1, 3, FLECHA] }),
      lugar: QUIETO.lugar,
      casillas: { de: 'lugar', quienes: [BARRIL] },
    },
  ];
})();

const SE_DUERME = ((): readonly Estado[] => {
  const mudado = conA(RODANDO, { A: [null, 3, BARRIL], B: [TONEL, 1] });
  const tapado = conA(mudado, { A: [BARRIL, 3] });
  const corregido: Estado = { ...tapado, sitio: RODANDO.sitio.with(1, 'B 1').with(BARRIL, 'A 0') };
  const sinLaSuya = conAlmacenes(corregido, { vel: [BARRIL, 3, FLECHA] });
  return [
    { ...mudado, copia: { quien: 1, datos: SIN_VELOCIDAD } },
    { ...tapado, copia: { quien: BARRIL, datos: COLUMNAS.A } },
    { ...corregido, casillas: { de: 'sitio', quienes: [1, BARRIL] } },
    { ...sinLaSuya, tapan: [{ quien: BARRIL, datos: ['vel'] }] },
    {
      ...sinLaSuya,
      lugar: RODANDO.lugar.with(1, null).with(BARRIL, 0),
      casillas: { de: 'lugar', quienes: [1, BARRIL] },
    },
  ];
})();

const SE_ROMPE = ((): readonly Estado[] => {
  const borrado = conA(QUIETO, { B: [null, TONEL] });
  const tapado = conA(borrado, { B: [TONEL] });
  const sinEl = conAlmacenes(tapado, {
    pos: [0, 1, FLECHA, 3, TONEL],
    vida: [1, TONEL, 3],
    dib: [0, 1, FLECHA, 3, TONEL],
  });
  const sitio = QUIETO.sitio.with(BARRIL, '–');
  const cuatro = [0, 1, FLECHA, 3];
  return [
    borrado,
    { ...tapado, copia: { quien: TONEL, datos: SIN_VELOCIDAD } },
    {
      ...sinEl,
      tapan: [
        { quien: FLECHA, datos: ['pos', 'dib'] },
        { quien: TONEL, datos: ['vida'] },
      ],
    },
    {
      ...sinEl,
      sitio: sitio.with(TONEL, 'B 0'),
      casillas: { de: 'sitio', quienes: [BARRIL, TONEL] },
    },
    {
      ...conA(conAlmacenes(sinEl, { pos: cuatro, vida: [1, 3], dib: cuatro }), { B: [] }),
      sitio: sitio.with(TONEL, '–'),
      tapan: [{ quien: 3, datos: ['vida'] }],
    },
  ];
})();

/** La mudanza de la patada, sin la línea que corrige la casilla de quien tapa el hueco. Los puntos son los de la prueba. */
const SIN_CORREGIR = ((): readonly Estado[] => {
  const vidas = { 1: 10, [BARRIL]: 5, 3: 10, [TONEL]: 7 };
  const rueda: Estado = { ...RODANDO, sitio: RODANDO.sitio.with(TONEL, 'B 1'), vidas, sobran: 7 };
  const vuelve: Estado = {
    ...QUIETO,
    tablas: { ...QUIETO.tablas, B: [TONEL, BARRIL] },
    sitio: QUIETO.sitio.with(BARRIL, 'B 1'),
    vidas,
  };
  return [
    { ...rueda, casillas: { de: 'sitio', quienes: [BARRIL, TONEL] } },
    { ...rueda, sobran: 4, golpe: 'nadie', casillas: { de: 'sitio', quienes: [TONEL] } },
    { ...vuelve, casillas: { de: 'sitio', quienes: [BARRIL, TONEL] } },
    {
      ...vuelve,
      vidas: { ...vidas, [BARRIL]: 2 },
      golpe: BARRIL,
      casillas: { de: 'sitio', quienes: [TONEL] },
    },
  ];
})();

/** Con un grupo, las que tienen posición y velocidad van delante en los dos almacenes, y en el mismo orden. */
const CON_UN_GRUPO = ((): readonly Estado[] => {
  const antes = conAlmacenes(QUIETO, { pos: [1, 3, FLECHA, 0, TONEL, BARRIL] });
  const conLaSuya = conAlmacenes(RODANDO, { pos: antes.almacenes.pos });
  return [
    { ...antes, lee: 'posiciones' },
    { ...conLaSuya, lee: 'posiciones', nueva: 'velocidad' },
    {
      ...conAlmacenes(conLaSuya, { pos: [1, 3, FLECHA, BARRIL, TONEL, 0] }),
      lee: 'posiciones',
      tapan: [
        { quien: BARRIL, datos: ['pos'] },
        { quien: 0, datos: ['pos'] },
      ],
    },
  ];
})();

const UNA_FLECHA = ((): readonly Estado[] => {
  const { A = [], B = [], D = [] } = QUIETO.tablas;
  const cinco = [0, 1, 2, 3, 4];
  const antes: Estado = {
    tablas: { A, B, D },
    sitio: QUIETO.sitio.slice(0, FLECHA),
    almacenes: { pos: cinco, vel: [1, 3], vida: QUIETO.almacenes.vida, dib: cinco },
    lugar: QUIETO.lugar.slice(0, FLECHA),
  };
  const conTabla = conA(antes, { C: [FLECHA] });
  return [
    antes,
    conTabla,
    { ...conTabla, sitio: QUIETO.sitio, casillas: { de: 'sitio', quienes: [FLECHA] } },
    { ...QUIETO, tapan: [{ quien: FLECHA, datos: ['pos', 'vel', 'dib'] }] },
  ];
})();

export const estadoDelPaso = pasosDe<Estado>({
  'la-patada': LA_PATADA,
  'la-patada-al-tonel': AL_TONEL,
  'se-para': SE_PARA,
  'se-duerme-un-duende': SE_DUERME,
  avanzar: [
    { ...RODANDO, valen: ['A', 'C'] },
    { ...RODANDO, valen: ['A', 'C'], lee: 'A' },
    { ...RODANDO, valen: ['A', 'C'], lee: 'C' },
    { ...RODANDO, lee: 'velocidades' },
    { ...RODANDO, lee: 'posiciones' },
  ],
  buscar: [
    { ...RODANDO, casillas: { de: 'sitio', quienes: [BARRIL] } },
    { ...RODANDO, casillas: { de: 'sitio', quienes: [BARRIL] }, hallado: 'fila' },
    { ...RODANDO, casillas: { de: 'lugar', quienes: [BARRIL] } },
    { ...RODANDO, casillas: { de: 'lugar', quienes: [BARRIL] }, hallado: 'velocidad' },
    { ...RODANDO, casillas: { de: 'lugar', quienes: [0] } },
  ],
  'una-flecha-nueva': UNA_FLECHA,
  'se-rompe-el-barril': SE_ROMPE,
  'sin-corregir': SIN_CORREGIR,
  dibujar: [
    { ...RODANDO, valen: ['A', 'B', 'C', 'D'], lee: 'todas' },
    { ...RODANDO, lee: 'dibujos' },
  ],
  'con-un-grupo': CON_UN_GRUPO,
});
