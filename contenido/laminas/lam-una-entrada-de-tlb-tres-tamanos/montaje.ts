/**
 * Una dirección que se traduce, y a la vista los tres sitios en los que se puede parar.
 *
 * La dirección es una tira de papel de 48 bits y las tablas son hojas con sus 512 entradas. La TLB y la memoria
 * física son de silicio. Los tres marcos tienen dentro los marcos de 4 KiB que hay de verdad: 1, 512 y 262 144.
 * Al cambiar el tamaño de la página, el desplazamiento se alarga, las tablas que sobran se guardan dentro del
 * tablero y el hilo que sale de la última que se lee va a otro marco.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly pagina: '4k' | '2m' | '1g';
  /**
   * Hasta dónde ha llegado la traducción: 0 con la dirección cortada, una más por cada tabla leída, otra al llegar al
   * marco y la última al guardarla en la TLB. En medio, tras la última lectura, los bits que ya no eligen fila se unen
   * al desplazamiento. Si falta, está hecha.
   */
  readonly avance?: number;
}

export const REPOSO: Estado = { pagina: '4k' };

const escrito = (texto: string, cuerpo: number, z = 0): readonly Impreso[] => [
  { texto, en: [0, z], cuerpo, letra: 'codigo' },
];

/**
 * Lo que va cogido por un hilo se levanta a la vez y lo mismo: las entradas, los hilos y los marcos. Las hojas se
 * quedan a medio camino y los tableros, abajo.
 */
const ENLAZADO = { aparte: [0, 2.6, 0], turno: 0.5 } satisfies Pick<Solido, 'aparte' | 'turno'>;
const HOJA = { aparte: [0, 1, 0], turno: 0.5 } satisfies Pick<Solido, 'aparte' | 'turno'>;

const BIT = 0.6;
const BITS = 48;
const TIRA: V3 = [0, 0, 15];
const IZQUIERDA = -(BITS * BIT) / 2;

const DESPLAZAMIENTO = { '4k': 12, '2m': 21, '1g': 30 };

const CARTON: Solido = {
  id: 'tira',
  pieza: 'direccion',
  forma: 'caja',
  en: TIRA,
  mide: [BITS * BIT + 1, 0.15, 3.4],
  material: 'carton',
  turno: 0,
};

const TROZOS = [
  { id: 'indice-raiz', desde: 0, valor: '255' },
  { id: 'indice-segunda', desde: 9, valor: '501' },
  { id: 'indice-directorio', desde: 18, valor: '241' },
  { id: 'indice-ultima', desde: 27, valor: '449' },
] as const;

/** Lo que mide el desplazamiento se sabe al leer la última entrada. Hasta entonces solo son suyos los 12 de siempre. */
const paginaVista = ({ pagina, avance }: Estado): Estado['pagina'] =>
  avance === undefined || avance > LEIDAS[pagina] ? pagina : '4k';

/** El momento en que el desplazamiento se ha alargado y los bits nuevos se posan en su sitio, todavía con su número. */
const seEstanUniendo = ({ pagina, avance }: Estado): boolean =>
  avance !== undefined && avance > LEIDAS[pagina] && avance < LEIDAS[pagina] + 1;

/**
 * Los cuatro índices. Los que ya no eligen fila se posan encima del desplazamiento y, en cuanto forman un solo número
 * con él, quedan debajo.
 */
const indices = (estado: Estado): readonly Solido[] =>
  TROZOS.map(({ id, desde, valor }) => {
    const seUsa = desde < BITS - DESPLAZAMIENTO[paginaVista(estado)];
    const sePosa = !seUsa && seEstanUniendo(estado);
    return {
      id,
      pieza: `direccion/${id}`,
      forma: 'caja',
      en: [IZQUIERDA + (desde + 4.5) * BIT, sePosa ? 0.5 : 0.15, TIRA[2]],
      mide: [9 * BIT - 0.1, 0.2, 2.4],
      material: 'papel',
      tono: seUsa || sePosa ? 0.3 : -0.4,
      // Al posarse toma el color del desplazamiento, que es de quien son ya sus bits.
      luz: sePosa ? 0.4 : 0,
      aparte: [0, sePosa ? 3 : 1 + desde / 18, 0],
      turno: 0.05,
      impresos: seUsa || sePosa ? escrito(valor, 1.1) : [],
    };
  });

function desplazamiento(estado: Estado): Solido {
  const pagina = paginaVista(estado);
  const bits = DESPLAZAMIENTO[pagina];
  // Mientras se unen, sigue diciendo solo los doce bits que ya tenía, encima de ellos.
  const antes = seEstanUniendo(estado);
  const impreso = antes ? '4k' : pagina;
  const alFinal = antes ? ((bits - DESPLAZAMIENTO['4k']) / 2) * BIT : 0;
  return {
    id: 'desplazamiento',
    pieza: 'direccion/desplazamiento',
    forma: 'caja',
    en: [IZQUIERDA + (BITS - bits / 2) * BIT, 0.35, TIRA[2]],
    mide: [bits * BIT, 0.15, 2.4],
    material: 'papel',
    luz: 0.4,
    aparte: [0, 3, 0],
    turno: 0.1,
    impresos: [
      {
        texto: { '4k': '0xa48', '2m': '0x1c1a48', '1g': '0x1e3c1a48' }[impreso],
        en: [alFinal, 0],
        cuerpo: 1.1,
        letra: 'codigo',
      },
    ],
  };
}

const COLUMNAS = 16;
const FILAS = 32;
const ENTRADA: V3 = [0.4, 0.05, 0.2];
const PASO_X = 0.46;
const PASO_Z = 0.25;

interface Tabla {
  readonly id: 'raiz' | 'segunda' | 'directorio' | 'ultima';
  readonly pieza: string;
  readonly x: number;
  readonly entrada: number;
  /** Cuánto cubre una de sus entradas, para el rótulo impreso. */
  readonly cubre: string;
}

const TABLAS: readonly Tabla[] = [
  { id: 'raiz', pieza: 'tablas/raiz', x: -15, entrada: 255, cubre: '512 GiB' },
  { id: 'segunda', pieza: 'tablas/segunda', x: -5, entrada: 501, cubre: '1 GiB' },
  { id: 'directorio', pieza: 'tablas/directorio', x: 5, entrada: 241, cubre: '2 MiB' },
  { id: 'ultima', pieza: 'tablas/ultima', x: 15, entrada: 449, cubre: '4 KiB' },
];
const MESA = 0.6;
/** Dentro del tablero, sin asomar por ningún lado. */
const GUARDADA = 0.05;
const Z_TABLAS = 4;
const LEIDAS = { '4k': 4, '2m': 3, '1g': 2 };
/** Lo que se enciende cuando la traducción llega a ese punto. */
const yaVaPor = ({ avance }: Estado, punto: number): 0 | 1 =>
  avance === undefined || avance >= punto ? 1 : 0;

const enTabla = (x: number, y: number, entrada: number): V3 => [
  x + ((entrada % COLUMNAS) - (COLUMNAS - 1) / 2) * PASO_X,
  y,
  Z_TABLAS + (Math.floor(entrada / COLUMNAS) - (FILAS - 1) / 2) * PASO_Z,
];

/** Una tabla guardada no se levanta: lo que no se lee se queda dentro del tablero. */
function tabla(
  { id, pieza, x, entrada, cubre }: Tabla,
  enLaMesa: boolean,
  leida = enLaMesa,
): readonly Solido[] {
  const y = enLaMesa ? MESA : GUARDADA;
  return [
    {
      id: `${id}-hoja`,
      pieza,
      forma: 'caja',
      en: [x, y, Z_TABLAS + 0.5],
      mide: [8.2, 0.12, 9.8],
      material: 'papel',
      tono: enLaMesa ? 0.2 : -0.3,
      ...(enLaMesa ? HOJA : {}),
      impresos: escrito(cubre, 0.7, 4.5),
    },
    {
      id: `${id}-entradas`,
      pieza,
      forma: 'caja',
      en: enTabla(x, y + 0.12, 0),
      mide: ENTRADA,
      material: 'papel',
      tono: -0.2,
      copias: {
        cuantas: [COLUMNAS, 1, FILAS],
        paso: [PASO_X, 0, PASO_Z],
        menos: [entrada % COLUMNAS, 0, Math.floor(entrada / COLUMNAS)],
      },
      ...(enLaMesa ? ENLAZADO : {}),
    },
    {
      id: `${id}-elegida`,
      pieza: id === 'directorio' ? 'tablas/directorio/entrada' : pieza,
      forma: 'caja',
      en: enTabla(x, y + 0.12, entrada),
      mide: [ENTRADA[0], 0.35, ENTRADA[2]],
      material: 'papel',
      luz: leida ? 1 : 0,
      ...(enLaMesa ? ENLAZADO : {}),
    },
  ];
}

const POR_TABLA = TABLAS.map((una) => ({
  puesta: tabla(una, true),
  porLeer: tabla(una, true, false),
  guardada: tabla(una, false),
}));

const TABLERO: Solido = {
  id: 'tablero',
  pieza: 'tablas',
  forma: 'caja',
  en: [0, 0, Z_TABLAS + 0.5],
  mide: [39, MESA, 11],
  material: 'carton',
  tono: -0.2,
  turno: 0.15,
};

/** La entrada 241 ampliada, tumbada entre las tablas y la memoria. Si no se lee, se guarda con el directorio. */
const CAMPOS = [
  { id: 'marco', ancho: 6.2, x: -1.7, rotulo: 'marco' },
  { id: 'bit-ps', ancho: 0.8, x: 1.9, rotulo: 'PS' },
  { id: 'accedida-y-sucia', ancho: 1.2, x: 3, rotulo: 'A D' },
  { id: 'permisos', ancho: 1.4, x: 4.4, rotulo: 'rwx' },
] as const;
const AMPLIADA = { x: 5, z: -2.75 };

const entradaAmpliada = (estado: Estado): readonly Solido[] => {
  const { pagina } = estado;
  const seLee = pagina !== '1g';
  const [y, z] = seLee ? [0, AMPLIADA.z] : [GUARDADA, Z_TABLAS];
  return [
    {
      id: 'entrada-ampliada',
      pieza: 'tablas/directorio/entrada',
      forma: 'caja',
      en: [AMPLIADA.x, y, z],
      mide: [10.6, 0.15, 2.4],
      material: 'carton',
      turno: 0.55,
    },
    ...CAMPOS.map(({ id, ancho, x, rotulo }, orden): Solido => ({
      id: `campo-${id}`,
      pieza: `tablas/directorio/entrada/${id}`,
      forma: 'caja',
      en: [AMPLIADA.x + x, y + 0.15, z],
      mide: [ancho, 0.2, 1.7],
      material: 'papel',
      tono: 0.3 - orden * 0.15,
      luz: id === 'bit-ps' && pagina === '2m' ? yaVaPor(estado, LEIDAS[pagina]) : 0,
      ...(seLee ? { aparte: [x * 0.3, 1, 0] satisfies V3, turno: 0.6 + orden * 0.02 } : {}),
      impresos: seLee
        ? escrito(
            id === 'bit-ps' ? `PS ${pagina === '2m' ? '1' : '0'}` : rotulo,
            id === 'bit-ps' ? 0.35 : 0.6,
          )
        : [],
    })),
  ];
};

const TLB: V3 = [-16, 0, -6];
const FICHAS = [
  { id: 'entrada-4k', x: -2.4, rotulo: '4 KiB', pagina: '4k' },
  { id: 'entrada-2m', x: 0, rotulo: '2 MiB', pagina: '2m' },
  { id: 'entrada-1g', x: 2.4, rotulo: '1 GiB', pagina: '1g' },
] as const;

const tlb = (estado: Estado): readonly Solido[] => [
  {
    id: 'tlb-peine',
    pieza: 'tlb',
    forma: 'caja',
    en: TLB,
    mide: [8.4, 0.7, 4],
    material: 'silicio',
    turno: 0.7,
  },
  ...FICHAS.map(({ id, x, rotulo, pagina: suya }): Solido => ({
    id: `tlb-${id}`,
    pieza: `tlb/${id}`,
    forma: 'caja',
    en: [TLB[0] + x, 0.7, TLB[2]],
    mide: [2, 0.25, 3],
    material: 'papel',
    luz: suya === estado.pagina ? yaVaPor(estado, LEIDAS[suya] + 2) : 0,
    aparte: [0, 2.2, 0],
    turno: 0.75,
    impresos: escrito(rotulo, 0.6),
  })),
];

/** Dónde empieza cada marco en la memoria. No están a escala entre sí, y la lámina lo dice. */
const MARCOS = { '4k': -5.4, '2m': 1, '1g': 12 };
const Z_MEMORIA = -11;
const SUELO = 0.4;

const MEMORIA: readonly Solido[] = [
  {
    id: 'memoria-placa',
    pieza: 'memoria',
    forma: 'caja',
    en: [6, 0, Z_MEMORIA],
    mide: [26, SUELO, 12.4],
    material: 'silicio',
    tono: -0.4,
    turno: 0.8,
  },
  {
    id: 'marco-4k',
    pieza: 'memoria/marco-4k',
    forma: 'caja',
    en: [MARCOS['4k'], SUELO, Z_MEMORIA],
    mide: [0.3, 0.3, 0.3],
    material: 'silicio',
    tono: 0.4,
    ...ENLAZADO,
  },
  {
    id: 'marcos-2m',
    pieza: 'memoria/marco-2m',
    forma: 'caja',
    en: [MARCOS['2m'] - 7.5 * 0.2, SUELO, Z_MEMORIA - 15.5 * 0.2],
    mide: [0.17, 0.3, 0.17],
    material: 'silicio',
    tono: 0.4,
    copias: { cuantas: [16, 1, 32], paso: [0.2, 0, 0.2] },
    ...ENLAZADO,
  },
  {
    id: 'marcos-1g',
    pieza: 'memoria/marco-1g',
    forma: 'caja',
    en: [MARCOS['1g'] - 255.5 * 0.022, SUELO, Z_MEMORIA - 255.5 * 0.022],
    mide: [0.019, 0.3, 0.019],
    material: 'silicio',
    tono: 0.4,
    copias: { cuantas: [512, 1, 512], paso: [0.022, 0, 0.022] },
    ...ENLAZADO,
  },
];

/** De la última entrada que se lee al marco donde está el dato. */
function alMarco(estado: Estado): Solido {
  const { pagina } = estado;
  const ultima = TABLAS[LEIDAS[pagina] - 1];
  const desde: V3 = ultima === undefined ? [0, MESA, 0] : enTabla(ultima.x, MESA + 0.47, ultima.entrada);
  return {
    id: 'al-marco',
    pieza: ultima?.pieza ?? 'tablas',
    forma: 'hilo',
    en: desde,
    hasta: [MARCOS[pagina], SUELO + 0.3, Z_MEMORIA + (pagina === '4k' ? 0 : 3)],
    radio: 0.07,
    arco: 3,
    material: 'dato',
    luz: yaVaPor(estado, LEIDAS[pagina] + 1),
    ...ENLAZADO,
  };
}

/** De la entrada elegida de cada tabla a la primera de la siguiente, que es la dirección que guarda. */
const entreTablas = ({ pagina, avance }: Estado): readonly Solido[] =>
  TABLAS.slice(1, LEIDAS[pagina]).flatMap((hacia, orden) => {
    const desde = TABLAS[orden];
    if (desde === undefined) return [];
    return [
      {
        id: `hacia-${hacia.id}`,
        pieza: desde.pieza,
        forma: 'hilo' as const,
        en: enTabla(desde.x, MESA + 0.47, desde.entrada),
        hasta: enTabla(hacia.x, MESA + 0.12 + ENTRADA[1], 0),
        radio: 0.06,
        arco: 1.4,
        material: 'papel' as const,
        tono: -0.5,
        // Encendido mientras se va por él.
        luz: avance === orden + 2 ? 1 : 0,
        ...ENLAZADO,
      },
    ];
  });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [-0.5, 2, 3.5], distancia: 75, grados: -14, altura: 48 },
  solidos: [
    CARTON,
    ...indices(estado),
    desplazamiento(estado),
    TABLERO,
    ...POR_TABLA.flatMap(({ puesta, porLeer, guardada }, orden) => {
      if (orden >= LEIDAS[estado.pagina]) return guardada;
      return yaVaPor(estado, orden + 1) === 1 ? puesta : porLeer;
    }),
    ...entradaAmpliada(estado),
    ...tlb(estado),
    ...MEMORIA,
    ...entreTablas(estado),
    alMarco(estado),
  ],
});

/** Cada recorrido de la lámina es una traducción con un tamaño de página, y en cada paso ha llegado un poco más allá. */
const TRADUCCIONES = {
  'con-paginas-de-4-kib': { pagina: '4k', avance: [0, 1, 2, 3, 4, 5, 6] },
  'con-una-pagina-de-2-mib': { pagina: '2m', avance: [1, 2, 3, 3.5, 4, 5] },
} as const;

export const estadoDelPaso = ((recorrido, paso) => {
  const { pagina, avance } = TRADUCCIONES[suRecorrido(TRADUCCIONES, recorrido)];
  return { pagina, avance: suPaso<number>(avance, paso) };
}) satisfies EstadoDelPaso<Estado>;
