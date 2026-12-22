/**
 * Las capas entre `read` y los bytes, en sólidos: una pila de bandejas, con el proceso arriba y el disco abajo.
 *
 * Solo el disco tiene cuerpo, y es de aluminio. Lo demás son datos y código del núcleo, así que va en papel y cartón.
 * Las medidas son ilustración. Un pedido baja por la pila y vuelve con los bytes: es el mismo sólido en todos los
 * pasos, y lo que lleva encima es la única luz.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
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

export const AL_LLAMAR: EstadoDeLasCapas = {
  archivo: 'ext4',
  en: 'proceso/descriptor',
  conBytes: false,
  enMemoria: false,
};

/** Los pasos de un recorrido de la lámina. Si `llega` es un número, los bytes aparecen en ese paso. */
const pasosDe = (id: string, partida: EstadoDeLasCapas, llega: number): readonly EstadoDeLasCapas[] =>
  (lamina.recorridos.find((recorrido) => recorrido.id === id)?.pasos ?? []).map(({ pieza }, i) => ({
    ...partida,
    en: pieza,
    conBytes: i >= llega,
    enMemoria: partida.enMemoria || (i > llega && pieza === 'cache'),
  }));

/** Lo que se ve en cada paso de los tres recorridos. */
export const PASOS: Readonly<Record<string, readonly EstadoDeLasCapas[]>> = {
  'del-disco': pasosDe('del-disco', AL_LLAMAR, 6),
  'otra-vez': pasosDe('otra-vez', { ...AL_LLAMAR, enMemoria: true }, 3),
  'de-proc': pasosDe('de-proc', { ...AL_LLAMAR, archivo: 'proc' }, 3),
};

/* ---- La pila. Una unidad, un centímetro. Cada altura es la base de una capa ---- */

const ANCHO = 17;
const FONDO = 7.6;
const ALTURA = {
  aparato: 0,
  bloques: 1.8,
  cache: 2.1,
  paginas: 2.3,
  concretos: 2.6,
  tarjetas: 2.8,
  comun: 3.2,
  fichas: 3.4,
  proceso: 3.9,
  descriptores: 4.1,
} as const;

/** Una bandeja de cartón con su nombre en el borde de delante. */
const bandeja = (pieza: IdPieza, y: number, rotulo: string, [ancho, fondo] = [ANCHO, FONDO]): Solido => ({
  id: `bandeja-${pieza}`,
  pieza,
  forma: 'caja',
  en: [0, y, 0],
  mide: [ancho, 0.2, fondo],
  material: 'carton',
  impresos: [{ texto: rotulo, en: [0, fondo / 2 - 0.55], cuerpo: 0.65 }],
});

/** Una ficha de papel, con su nombre cerca del borde de atrás. */
function ficha(
  pieza: IdPieza,
  rotulo: string,
  en: V3,
  [ancho, fondo]: readonly [number, number],
  tono = 0,
): Solido {
  return {
    id: `ficha-${pieza}`,
    pieza,
    forma: 'caja',
    en,
    mide: [ancho, 0.25, fondo],
    material: 'papel',
    tono,
    impresos: [{ texto: rotulo, en: [0, -fondo / 2 + 0.55], cuerpo: 0.6 }],
  };
}

const CASILLA = { ancho: 1.15, paso: 1.35, cuantas: 8, abierta: 3 } as const;
const casillaX = (i: number): number => (i - (CASILLA.cuantas - 1) / 2) * CASILLA.paso;

/** En la tabla de funciones hay una fila por operación, y la de leer es la segunda. */
const FILAS = { cuantas: 5, paso: 0.85, leer: 1, x: 5.2, primera: -1.75 } as const;

const FIJOS: readonly Solido[] = [
  {
    id: 'caja-del-disco',
    pieza: 'aparato',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [ANCHO, 1, FONDO],
    material: 'aluminio',
  },
  {
    id: 'plato',
    pieza: 'aparato',
    forma: 'cilindro',
    en: [-2.5, 1, 0],
    mide: [6.8, 0.2, 6.8],
    material: 'aluminio',
    tono: 0.5,
  },
  {
    id: 'eje',
    pieza: 'aparato',
    forma: 'cilindro',
    en: [-2.5, 1.2, 0],
    mide: [1.5, 0.2, 1.5],
    material: 'aluminio',
    tono: -0.4,
  },
  bandeja('bloques', ALTURA.bloques, 'Capa de bloques'),
  bandeja('cache', ALTURA.cache, 'Caché de páginas'),
  bandeja('concretos', ALTURA.concretos, 'Sistemas de archivos'),
  bandeja('comun', ALTURA.comun, 'Capa común'),
  bandeja('proceso', ALTURA.proceso, 'Un proceso', [13, 3.8]),
  ficha('comun/abierto', 'Archivo abierto', [-5.6, ALTURA.fichas, -0.5], [4.6, 5.4]),
  ficha('comun/entrada', 'Entrada', [-0.3, ALTURA.fichas, 0.95], [4.6, 2.5]),
  ficha('comun/inodo', 'Inodo', [-0.3, ALTURA.fichas, -1.95], [4.6, 2.5]),
  ficha('comun/tabla', 'Funciones', [FILAS.x, ALTURA.fichas, -0.5], [4.8, 5.4]),
  {
    id: 'filas-de-la-tabla',
    pieza: 'comun/tabla',
    forma: 'caja',
    en: [FILAS.x, ALTURA.fichas + 0.25, FILAS.primera],
    mide: [4, 0.08, 0.65],
    material: 'papel',
    tono: -0.2,
    copias: { cuantas: [1, 1, FILAS.cuantas], paso: [1, 1, FILAS.paso], menos: [0, 0, FILAS.leer] },
  },
  {
    id: 'fila-de-leer',
    pieza: 'comun/tabla',
    forma: 'caja',
    en: [FILAS.x, ALTURA.fichas + 0.25, FILAS.primera + FILAS.leer * FILAS.paso],
    mide: [4, 0.2, 0.65],
    material: 'papel',
    tono: 0.3,
    impresos: [{ texto: 'read', en: [0, 0], cuerpo: 0.5, letra: 'codigo' }],
  },
  {
    id: 'hilo-del-abierto',
    pieza: 'comun/abierto',
    forma: 'hilo',
    en: [-4.1, ALTURA.fichas + 0.25, -1.5],
    hasta: [-1.7, ALTURA.fichas + 0.25, -1.5],
    radio: 0.06,
    arco: 0.12,
    material: 'cobre',
  },
  {
    id: 'hilo-de-la-entrada',
    pieza: 'comun/entrada',
    forma: 'hilo',
    en: [1.4, ALTURA.fichas + 0.25, 0.9],
    hasta: [1.4, ALTURA.fichas + 0.25, -1.3],
    radio: 0.06,
    arco: 0.12,
    material: 'cobre',
  },
  {
    id: 'casillas',
    pieza: 'proceso/descriptor',
    forma: 'caja',
    en: [casillaX(0), ALTURA.descriptores, -0.4],
    mide: [CASILLA.ancho, 0.12, CASILLA.ancho],
    material: 'papel',
    copias: { cuantas: [CASILLA.cuantas, 1, 1], paso: [CASILLA.paso, 1, 1], menos: [CASILLA.abierta, 0, 0] },
  },
  {
    id: 'casilla-3',
    pieza: 'proceso/descriptor',
    forma: 'caja',
    en: [casillaX(CASILLA.abierta), ALTURA.descriptores, -0.4],
    mide: [CASILLA.ancho, 0.3, CASILLA.ancho],
    material: 'papel',
    tono: 0.3,
    impresos: [{ texto: '3', en: [0, 0], cuerpo: 0.6, letra: 'codigo' }],
  },
];

const TARJETAS = [
  { archivo: 'ext4', x: -5.6 },
  { archivo: 'proc', x: 0 },
  { archivo: 'tmpfs', x: 5.6 },
] as const;

/* ---- La caché: doce páginas en dos filas ---- */

const PAGINA = { columnas: 6, filas: 2, pasoX: 2.6, pasoZ: 2.8 } as const;
/** Dónde cae el trozo de ext4 que se lee, y dónde tiene tmpfs los suyos, que no están en otra parte. */
export const PAGINA_DE_EXT4 = 2;
export const PAGINAS_DE_TMPFS: readonly number[] = [9, 10];

const paginaEn = (i: number): V3 => [
  ((i % PAGINA.columnas) - (PAGINA.columnas - 1) / 2) * PAGINA.pasoX,
  ALTURA.paginas,
  Math.floor(i / PAGINA.columnas) * PAGINA.pasoZ - 1.95,
];

function paginas({ enMemoria }: EstadoDeLasCapas): Solido {
  const luces = Uint8Array.from({ length: PAGINA.columnas * PAGINA.filas }, (_, i) =>
    PAGINAS_DE_TMPFS.includes(i) || (enMemoria && i === PAGINA_DE_EXT4) ? 255 : 0,
  );
  return {
    id: 'paginas',
    pieza: 'cache',
    forma: 'caja',
    en: paginaEn(0),
    mide: [2.2, 0.15, 2.4],
    material: 'papel',
    copias: {
      cuantas: [PAGINA.columnas, 1, PAGINA.filas],
      paso: [PAGINA.pasoX, 1, PAGINA.pasoZ],
      luces,
      edicion: enMemoria ? 1 : 0,
    },
  };
}

/* ---- El brazo del disco, que gira sobre una punta ---- */

const BRAZO = { eje: [5.5, 1.35, 2.6], largo: 6.5, aparcado: -70, leyendo: -25 } as const;

function brazo({ en }: EstadoDeLasCapas): Solido {
  const grados = en === 'aparato' ? BRAZO.leyendo : BRAZO.aparcado;
  const giro = (grados * Math.PI) / 180;
  const [x, y, z] = BRAZO.eje;
  return {
    id: 'brazo',
    pieza: 'aparato',
    forma: 'caja',
    en: [x - (Math.cos(giro) * BRAZO.largo) / 2, y, z + (Math.sin(giro) * BRAZO.largo) / 2],
    mide: [BRAZO.largo, 0.15, 0.6],
    material: 'aluminio',
    tono: -0.2,
    giro: [0, grados, 0],
  };
}

/* ---- El pedido ---- */

/** Dónde se posa el pedido en cada pieza por la que pasa. */
const PARADAS: Readonly<Record<IdPieza, V3>> = {
  'proceso/descriptor': [casillaX(CASILLA.abierta), ALTURA.descriptores + 0.3, -0.4],
  'comun/abierto': [-5.6, ALTURA.fichas + 0.25, 0.6],
  'comun/tabla': [FILAS.x + 1.4, ALTURA.fichas + 0.45, FILAS.primera + FILAS.leer * FILAS.paso],
  'concretos/ext4': [-5.6, ALTURA.tarjetas + 0.25, 0.6],
  'concretos/proc': [0, ALTURA.tarjetas + 0.25, 0.6],
  'concretos/tmpfs': [5.6, ALTURA.tarjetas + 0.25, 0.6],
  cache: [paginaEn(PAGINA_DE_EXT4)[0], ALTURA.paginas + 0.15, paginaEn(PAGINA_DE_EXT4)[2]],
  bloques: [0, ALTURA.bloques + 0.2, 0],
  // Donde queda la punta del brazo cuando lee.
  aparato: [-0.39, 1.5, -0.15],
};

export const paradaDe = (pieza: IdPieza): V3 => PARADAS[pieza] ?? [0, ALTURA.descriptores + 0.3, 0];

const pedido = ({ en, conBytes }: EstadoDeLasCapas): Solido => ({
  id: 'pedido',
  pieza: en,
  forma: 'caja',
  en: paradaDe(en),
  mide: [0.8, 0.4, 0.8],
  material: 'dato',
  luz: conBytes ? 1 : 0.15,
  minimo: 6,
});

/* ---- El despiece: una escalera de dos tramos ---- */

/**
 * Las capas de abajo arriba. Se apartan a la derecha y a la izquierda por turnos, y las de abajo se vienen hacia quien
 * mira. Así ninguna tapa a otra ni le da sombra, y la pila abierta cabe en el mismo cuadro que la cerrada.
 */
const PELDANOS = ['aparato', 'bloques', 'cache', 'concretos', 'comun', 'proceso'] as const;
const PELDANO = { lado: 8, sube: 2, atras: 2.4, ficha: 0.6 } as const;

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
  pose: { mira: [0, 5, 0], distancia: 64, grados: -12, altura: 34 },
  solidos: [
    ...FIJOS,
    brazo(estado),
    paginas(estado),
    ...TARJETAS.map(({ archivo, x }) =>
      ficha(
        `concretos/${archivo}`,
        archivo,
        [x, ALTURA.tarjetas, -0.5],
        [4.8, 5.4],
        archivo === estado.archivo ? 0.35 : -0.15,
      ),
    ),
    pedido(estado),
  ].map(apartar),
});
