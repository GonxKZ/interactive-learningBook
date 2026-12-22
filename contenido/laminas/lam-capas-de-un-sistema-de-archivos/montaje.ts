/**
 * Las capas entre `read` y los bytes, en sólidos: una pila de bandejas, con el proceso arriba y el disco abajo.
 *
 * Solo el disco tiene cuerpo, y es de aluminio. Lo demás son datos y código del núcleo, así que va en papel y cartón.
 * Las medidas son ilustración. Cada bandeja asoma por delante de la de encima con su letrero, y en ese borde se posa el
 * pedido: se le ve bajar y volver también con la pila cerrada. Baja vacío, de papel, y vuelve encendido con los bytes.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface EstadoDeLasCapas {
  /** De qué sistema de archivos es lo que se lee. */
  readonly archivo: 'ext4' | 'proc' | 'tmpfs';
  /** La pieza por la que va el pedido. */
  readonly en: IdPieza;
  /** Si el pedido lleva ya los bytes, o si todavía los está buscando. */
  readonly conBytes: boolean;
  /** Si el trozo del archivo de ext4 está ya en una página de la memoria. */
  readonly enMemoria: boolean;
}

export const REPOSO: EstadoDeLasCapas = {
  archivo: 'ext4',
  en: 'proceso/descriptor',
  conBytes: false,
  enMemoria: false,
};

/** Los pasos de un recorrido de la lámina. Los bytes aparecen en el paso `llega`, y lo de ext4 se queda en la memoria. */
const pasosDe = (id: string, partida: EstadoDeLasCapas, llega: number): readonly EstadoDeLasCapas[] =>
  (lamina.recorridos.find((recorrido) => recorrido.id === id)?.pasos ?? []).map(({ pieza }, i) => ({
    ...partida,
    en: pieza,
    conBytes: i >= llega,
    enMemoria: partida.enMemoria || (partida.archivo === 'ext4' && i > llega),
  }));

/** Lo que se ve en cada paso de los tres recorridos. */
export const PASOS = {
  'del-disco': pasosDe('del-disco', REPOSO, 6),
  'otra-vez': pasosDe('otra-vez', { ...REPOSO, enMemoria: true }, 3),
  'de-proc': pasosDe('de-proc', { ...REPOSO, archivo: 'proc' }, 3),
} satisfies Readonly<Record<string, readonly EstadoDeLasCapas[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<EstadoDeLasCapas>(
    PASOS[suRecorrido(PASOS, recorrido)],
    paso,
  )) satisfies EstadoDelPaso<EstadoDeLasCapas>;

/* ---- La pila. Una unidad, un centímetro ---- */

const ANCHO = 17;
const FONDO = 7.6;
/** Lo que asoma cada capa por delante de la de encima: su letrero y, detrás, el sitio del pedido. */
const BORDE = { asoma: 2, letrero: 0.55, pedido: 1.45 } as const;

/** Las capas de abajo arriba. */
const PELDANOS = ['aparato', 'bloques', 'cache', 'concretos', 'comun', 'proceso'] as const;
type Capa = (typeof PELDANOS)[number];

/** La altura a la que empieza cada capa, y dónde queda su canto de delante. */
const ALTURA: Readonly<Record<Capa, number>> = {
  aparato: 0,
  bloques: 2.1,
  cache: 3.2,
  concretos: 4.3,
  comun: 5.4,
  proceso: 6.5,
};
const frenteDe = (capa: Capa): number =>
  FONDO / 2 + (PELDANOS.length / 2 - 0.5 - PELDANOS.indexOf(capa)) * BORDE.asoma;

/** Un punto encima de la bandeja de una capa, contado desde su canto de delante. */
const sobre = (capa: Capa, x: number, haciaAtras: number, alto = 0): V3 => [
  x,
  ALTURA[capa] + (capa === 'aparato' ? 1 : 0.2) + alto,
  frenteDe(capa) - haciaAtras,
];

/** Una bandeja de cartón con su nombre en el borde de delante. */
const bandeja = (pieza: Capa, rotulo: string, fondo = FONDO): Solido => ({
  id: `bandeja-${pieza}`,
  pieza,
  forma: 'caja',
  en: [0, ALTURA[pieza], frenteDe(pieza) - fondo / 2],
  mide: [ANCHO, 0.2, fondo],
  material: 'carton',
  impresos: [{ texto: rotulo, en: [0, fondo / 2 - BORDE.letrero], cuerpo: 0.8 }],
});

interface Ficha {
  readonly pieza: IdPieza;
  readonly capa: Capa;
  /** Un renglón por elemento. */
  readonly rotulo: readonly string[];
  readonly x: number;
  readonly mide: readonly [ancho: number, fondo: number];
  /** Cuánto queda por detrás del sitio del pedido. */
  readonly detras?: number;
  /** Cuánto se retira el rótulo del centro. */
  readonly sube?: number;
  readonly tono?: number;
}

const RENGLON = 1.15;

/** Una ficha de papel, con su nombre en medio. */
const ficha = ({ pieza, capa, rotulo, x, mide, detras = 0, sube = 0, tono = 0 }: Ficha): Solido => ({
  id: `ficha-${pieza}`,
  pieza,
  forma: 'caja',
  en: sobre(capa, x, BORDE.asoma + detras + mide[1] / 2),
  mide: [mide[0], 0.25, mide[1]],
  material: 'papel',
  tono,
  impresos: rotulo.map((texto, i) => ({
    texto,
    en: [0, (i - (rotulo.length - 1) / 2) * RENGLON - sube],
    cuerpo: 0.95,
  })),
});

const FICHA = { ancho: 5, fondo: 5.4, paso: 5.6 } as const;

const CASILLA = { ancho: 1.3, paso: 1.7, cuantas: 8, abierta: 3, detras: 3 } as const;
const casillaX = (i: number): number => (i - (CASILLA.cuantas - 1) / 2) * CASILLA.paso;

/** En la tabla de funciones hay una fila por operación, y la de leer es la segunda. */
const FILAS = { cuantas: 5, paso: 0.78, leer: 1, primera: BORDE.asoma + 0.5 + 4 * 0.78 } as const;

/** El plato, y el brazo que gira sobre una punta. El centro del plato y el eje se cuentan desde el canto de delante. */
const PLATO = { x: -2.5, detras: 4.2, radio: 3.3 } as const;
const BRAZO = { x: 5.5, detras: 1.3, largo: 7.1, aparcado: -62, leyendo: -1.2 } as const;

const FIJOS: readonly Solido[] = [
  {
    id: 'caja-del-disco',
    pieza: 'aparato',
    forma: 'caja',
    en: [0, 0, frenteDe('aparato') - FONDO / 2],
    mide: [ANCHO, 1, FONDO],
    material: 'aluminio',
  },
  {
    id: 'plato',
    pieza: 'aparato',
    forma: 'cilindro',
    en: sobre('aparato', PLATO.x, PLATO.detras),
    mide: [2 * PLATO.radio, 0.2, 2 * PLATO.radio],
    material: 'aluminio',
    tono: 0.5,
  },
  {
    id: 'eje',
    pieza: 'aparato',
    forma: 'cilindro',
    en: sobre('aparato', PLATO.x, PLATO.detras, 0.2),
    mide: [1.5, 0.2, 1.5],
    material: 'aluminio',
    tono: -0.4,
  },
  bandeja('bloques', 'Capa de bloques'),
  bandeja('cache', 'Caché de páginas'),
  bandeja('concretos', 'Sistemas de archivos'),
  bandeja('comun', 'Capa común'),
  bandeja('proceso', 'Un proceso', 4.4),
  ficha({
    pieza: 'comun/abierto',
    capa: 'comun',
    rotulo: ['Archivo', 'abierto'],
    x: -FICHA.paso,
    mide: [FICHA.ancho, FICHA.fondo],
    sube: 0.3,
  }),
  ficha({
    pieza: 'comun/entrada',
    capa: 'comun',
    rotulo: ['Entrada'],
    x: 0,
    mide: [FICHA.ancho, 2.6],
    sube: 0.45,
  }),
  ficha({
    pieza: 'comun/inodo',
    capa: 'comun',
    rotulo: ['Inodo'],
    x: 0,
    mide: [FICHA.ancho, 2.6],
    detras: 2.8,
  }),
  ficha({
    pieza: 'comun/tabla',
    capa: 'comun',
    rotulo: ['Funciones'],
    x: FICHA.paso,
    mide: [FICHA.ancho, FICHA.fondo],
    sube: 1.95,
  }),
  {
    id: 'filas-de-la-tabla',
    pieza: 'comun/tabla',
    forma: 'caja',
    en: sobre('comun', FICHA.paso, FILAS.primera, 0.25),
    mide: [4.2, 0.08, 0.6],
    material: 'papel',
    tono: -0.2,
    copias: { cuantas: [1, 1, FILAS.cuantas], paso: [1, 1, FILAS.paso], menos: [0, 0, FILAS.leer] },
  },
  {
    id: 'fila-de-leer',
    pieza: 'comun/tabla',
    forma: 'caja',
    en: sobre('comun', FICHA.paso, FILAS.primera - FILAS.leer * FILAS.paso, 0.25),
    mide: [4.2, 0.08, 0.6],
    material: 'papel',
    tono: 0.3,
    impresos: [{ texto: 'read', en: [0, 0], cuerpo: 0.55, letra: 'codigo' }],
  },
  {
    id: 'hilo-del-abierto',
    pieza: 'comun/abierto',
    forma: 'hilo',
    en: sobre('comun', -3.6, 6, 0.25),
    hasta: sobre('comun', -2, 6, 0.25),
    radio: 0.07,
    arco: 0.12,
    material: 'cobre',
  },
  {
    id: 'hilo-de-la-entrada',
    pieza: 'comun/entrada',
    forma: 'hilo',
    en: sobre('comun', 1.9, 3.6, 0.25),
    hasta: sobre('comun', 1.9, 5.6, 0.25),
    radio: 0.07,
    arco: 0.12,
    material: 'cobre',
  },
  {
    id: 'casillas',
    pieza: 'proceso/descriptor',
    forma: 'caja',
    en: sobre('proceso', casillaX(0), CASILLA.detras),
    mide: [CASILLA.ancho, 0.12, CASILLA.ancho],
    material: 'papel',
    copias: { cuantas: [CASILLA.cuantas, 1, 1], paso: [CASILLA.paso, 1, 1], menos: [CASILLA.abierta, 0, 0] },
  },
  {
    id: 'casilla-3',
    pieza: 'proceso/descriptor',
    forma: 'caja',
    en: sobre('proceso', casillaX(CASILLA.abierta), CASILLA.detras),
    mide: [CASILLA.ancho, 0.3, CASILLA.ancho],
    material: 'papel',
    tono: 0.3,
    impresos: [{ texto: '3', en: [0, 0], cuerpo: 0.8, letra: 'codigo' }],
  },
];

const TARJETAS = [
  { archivo: 'ext4', x: -FICHA.paso },
  { archivo: 'proc', x: 0 },
  { archivo: 'tmpfs', x: FICHA.paso },
] as const;

/* ---- La caché: doce páginas en dos filas ---- */

const PAGINA = { columnas: 6, filas: 2, pasoX: 2.6, pasoZ: 2.7 } as const;
/** Dónde cae el trozo de ext4 que se lee, en la fila de delante, y dónde tiene tmpfs los suyos. */
export const PAGINA_DE_EXT4 = 8;
export const PAGINAS_DE_TMPFS: readonly number[] = [3, 4];

/** Menos que el pedido, para que se distingan cuando se posa delante. */
const ENCENDIDA = 130;

const paginaEn = (i: number): V3 =>
  sobre(
    'cache',
    ((i % PAGINA.columnas) - (PAGINA.columnas - 1) / 2) * PAGINA.pasoX,
    BORDE.asoma + 1.3 + (PAGINA.filas - 1 - Math.floor(i / PAGINA.columnas)) * PAGINA.pasoZ,
  );

/** Se enciende lo que hay guardado del archivo que se lee. Lo de `/proc` no pasa por aquí. */
function paginas({ archivo, enMemoria }: EstadoDeLasCapas): Solido {
  const suyas =
    archivo === 'tmpfs' ? PAGINAS_DE_TMPFS : enMemoria && archivo === 'ext4' ? [PAGINA_DE_EXT4] : [];
  return {
    id: 'paginas',
    pieza: 'cache',
    forma: 'caja',
    en: paginaEn(0),
    mide: [2.2, 0.15, 2.3],
    material: 'papel',
    copias: {
      cuantas: [PAGINA.columnas, 1, PAGINA.filas],
      paso: [PAGINA.pasoX, 1, PAGINA.pasoZ],
      luces: Uint8Array.from({ length: PAGINA.columnas * PAGINA.filas }, (_, i) =>
        suyas.includes(i) ? ENCENDIDA : 0,
      ),
      edicion: archivo === 'tmpfs' ? 2 : enMemoria ? 1 : 0,
    },
  };
}

/* ---- El brazo del disco ---- */

const RADIAN = Math.PI / 180;

/** Dónde queda la punta del brazo, y su centro si `parte` es la mitad. */
const brazoEn = (grados: number, parte: number, alto: number): V3 =>
  sobre(
    'aparato',
    BRAZO.x - Math.cos(grados * RADIAN) * BRAZO.largo * parte,
    BRAZO.detras - Math.sin(grados * RADIAN) * BRAZO.largo * parte,
    alto,
  );

function brazo({ en }: EstadoDeLasCapas): Solido {
  const grados = en === 'aparato' ? BRAZO.leyendo : BRAZO.aparcado;
  return {
    id: 'brazo',
    pieza: 'aparato',
    forma: 'caja',
    en: brazoEn(grados, 0.5, 0.35),
    mide: [BRAZO.largo, 0.15, 0.6],
    material: 'aluminio',
    tono: -0.2,
    giro: [0, grados, 0],
  };
}

/* ---- El pedido ---- */

/** Dónde se posa el pedido en cada pieza por la que pasa: en el borde de su capa, delante de ella. */
const PARADAS: Readonly<Record<IdPieza, V3>> = {
  'proceso/descriptor': sobre('proceso', casillaX(CASILLA.abierta), BORDE.pedido),
  'comun/abierto': sobre('comun', -FICHA.paso, BORDE.pedido),
  'comun/tabla': sobre('comun', FICHA.paso, BORDE.pedido),
  'concretos/ext4': sobre('concretos', -FICHA.paso, BORDE.pedido),
  'concretos/proc': sobre('concretos', 0, BORDE.pedido),
  'concretos/tmpfs': sobre('concretos', FICHA.paso, BORDE.pedido),
  cache: sobre('cache', paginaEn(PAGINA_DE_EXT4)[0], BORDE.pedido),
  bloques: sobre('bloques', 0, BORDE.pedido),
  aparato: brazoEn(BRAZO.leyendo, 1, 0.5),
};

export const paradaDe = (pieza: IdPieza): V3 => PARADAS[pieza] ?? sobre('proceso', 0, BORDE.pedido);

const pedido = ({ en, conBytes }: EstadoDeLasCapas): Solido => ({
  id: 'pedido',
  pieza: en,
  forma: 'caja',
  en: paradaDe(en),
  mide: [0.95, 0.5, 0.95],
  material: conBytes ? 'dato' : 'papel',
  tono: conBytes ? 0 : -0.5,
  luz: conBytes ? 1 : 0,
});

/* ---- El despiece: una escalera de dos tramos ---- */

/**
 * Las capas se apartan a la derecha y a la izquierda por turnos, y se separan un poco más de lo que ya estaban. Así
 * ninguna tapa a otra, y la pila abierta cabe en el mismo cuadro que la cerrada.
 */
const PELDANO = { lado: 8.7, sube: 1.2, atras: 0.8, ficha: 0.4 } as const;

function apartar(solido: Solido): Solido {
  const [capa = '', dentro] = (solido.pieza ?? '').split('/');
  const puesto = PELDANOS.findIndex((una) => una === capa);
  if (puesto < 0) return solido;
  const ultimo = PELDANOS.length - 1;
  return {
    ...solido,
    aparte: [
      puesto % 2 === 0 ? PELDANO.lado : -PELDANO.lado,
      // Las fichas se despegan además de su bandeja.
      puesto * PELDANO.sube + (dentro === undefined ? 0 : PELDANO.ficha),
      (ultimo / 2 - puesto) * PELDANO.atras,
    ],
    turno: 1 - puesto / ultimo,
  };
}

export const montaje = (estado: EstadoDeLasCapas): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, 4.8, 0], distancia: 71, grados: -13, altura: 36 },
  solidos: [
    ...FIJOS,
    brazo(estado),
    paginas(estado),
    ...TARJETAS.map(({ archivo, x }) =>
      ficha({
        pieza: `concretos/${archivo}`,
        capa: 'concretos',
        rotulo: [archivo],
        x,
        mide: [FICHA.ancho, FICHA.fondo],
        sube: -0.5,
        tono: archivo === estado.archivo ? 0.35 : -0.15,
      }),
    ),
    pedido(estado),
  ].map(apartar),
});
