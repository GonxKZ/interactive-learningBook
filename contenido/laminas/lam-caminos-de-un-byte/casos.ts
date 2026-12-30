/**
 * Lo que puede pasar en la placa, paso a paso.
 *
 * Los tiempos y los caudales son los del capítulo, medidos en el ordenador del libro, y los de la memoria lejana, los de
 * AMD que recoge Drepper. Lo demás es una cuenta que se puede rehacer: un paquete de 512 bytes son ocho líneas de 64, y
 * hay ocho fichas.
 */

/** Los sitios de la placa por los que se pasa, y a cuáles se puede ir desde cada uno. */
const UNIDOS = {
  // Dentro del procesador. Lo que piden los núcleos va por la caché compartida.
  nucleo: ['caches', 'hueco'],
  hueco: ['nucleo', 'arriba'],
  caches: ['nucleo', 'arriba'],
  'caches-al-lado': ['nucleo', 'arriba'],
  'otro-nucleo': ['arriba'],
  arriba: ['compartida', 'caches', 'caches-al-lado', 'hueco', 'otro-nucleo', 'izquierda', 'esquina'],
  compartida: ['arriba', 'abajo'],
  abajo: ['compartida', 'controlador', 'izquierda', 'derecha'],
  izquierda: ['arriba', 'abajo', 'conexion'],
  controlador: ['abajo', 'bufer', 'pagina'],
  bufer: ['controlador'],
  pagina: ['controlador'],
  // Lo que piden o mandan los dispositivos va por debajo del arco.
  derecha: ['abajo', 'arriba', 'iommu'],
  iommu: ['derecha', 'delante-de-la-iommu'],
  'delante-de-la-iommu': ['iommu', 'salida', 'enlace'],
  salida: ['delante-de-la-iommu', 'enlace-de-red'],
  // Lo que escribe un núcleo en un registro sale por los lados. El arco no mira las direcciones de los núcleos.
  esquina: ['por-fuera', 'por-detras'],
  'por-fuera': ['salida'],
  'por-detras': ['enlace'],
  // Las tarjetas.
  // A los registros se va por la orilla de la tarjeta, y así no se pasa por encima del motor.
  'enlace-de-red': ['salida', 'dma-de-red', 'orilla-de-red'],
  'orilla-de-red': ['enlace-de-red', 'registros'],
  registros: ['orilla-de-red'],
  'dma-de-red': ['enlace-de-red', 'tarjeta-de-red'],
  'tarjeta-de-red': ['dma-de-red', 'fuera'],
  fuera: ['tarjeta-de-red'],
  enlace: ['delante-de-la-iommu', 'dma-de-gpu'],
  'dma-de-gpu': ['enlace', 'memoria-de-gpu'],
  'memoria-de-gpu': ['dma-de-gpu', 'calculo-de-gpu'],
  'calculo-de-gpu': ['memoria-de-gpu'],
  // El otro lado.
  conexion: ['izquierda', 'otro-procesador'],
  'otro-procesador': ['conexion', 'memoria-lejana'],
  'memoria-lejana': ['otro-procesador'],
} as const;

export type Sitio = keyof typeof UNIDOS;

const VECINOS: Readonly<Record<Sitio, readonly Sitio[]>> = UNIDOS;

/** Por dónde se va de un sitio a otro, con los dos: el camino que pasa por menos sitios. */
export function camino(desde: Sitio, hasta: Sitio): readonly Sitio[] {
  const vistos = new Set<Sitio>([desde]);
  let puntas: readonly (readonly [Sitio, ...Sitio[]])[] = [[desde]];
  while (puntas.length > 0) {
    const llega = puntas.find(([ultimo]) => ultimo === hasta);
    if (llega !== undefined) return llega.toReversed();
    puntas = puntas.flatMap((punta) =>
      VECINOS[punta[0]].flatMap((vecino): readonly (readonly [Sitio, ...Sitio[]])[] => {
        if (vistos.has(vecino)) return [];
        vistos.add(vecino);
        return [[vecino, ...punta]];
      }),
    );
  }
  throw new RangeError(`No hay camino de «${desde}» a «${hasta}»`);
}

/** Lo que va por un camino: bytes, bytes que ya no valen, o solo lo que alguien pide o avisa. */
export type Clase = 'dato' | 'vieja' | 'peticion';

/** Una línea de 64 bytes, o lo que lleve encima el letrero. El mismo `id` en dos pasos es la misma, que se ha movido. */
export interface Linea {
  readonly id: string;
  readonly en: Sitio;
  readonly pone: string;
  readonly clase: Clase;
  /** De dónde viene, si acaba de aparecer. Si ya estaba, viene de donde estuviera. */
  readonly viene?: Sitio;
  /** La pieza de la que se habla, si no es aquella en la que está la línea. */
  readonly pieza?: string;
}

/** El rastro de lo que se acaba de mover, sitio a sitio. */
export interface Rastro {
  readonly id: string;
  readonly por: readonly Sitio[];
  readonly clase: Clase;
  /** La pieza que lo ha empezado, si se habla de ella y no de donde acaba. */
  readonly pieza?: string;
}

/** Las piezas que llevan un letrero al lado, con lo que hacen o lo que cuesta. */
export type ConLetrero =
  | 'nucleo'
  | 'bufer-de-escritura'
  | 'controlador-de-memoria'
  | 'memoria'
  | 'otro-procesador'
  | 'memoria-lejana'
  | 'enlace'
  | 'carril'
  | 'registros-de-red'
  | 'tarjeta-de-red'
  | 'anillo'
  | 'bufer'
  | 'gpu';

export type Trabajador = 'nucleo' | 'dma-de-red' | 'dma-de-gpu' | 'calculo-de-gpu';

/** De qué se habla en un paso. Se leen solo los nombres de las piezas que toman parte en él. */
export type Tema = 'todo' | 'nucleo' | 'copia' | 'lejos' | 'alli' | 'red' | 'motor' | 'grafica';

export interface EstadoDeCaminos {
  readonly tema: Tema;
  readonly lineas: readonly Linea[];
  readonly rastros: readonly Rastro[];
  /** Las ocho líneas del búfer, una letra por cada una: `-`, vacía; `v`, con lo de antes, y `n`, con lo que cuenta. */
  readonly bufer: string;
  /** Las ocho fichas: `l`, lista para la tarjeta; `u`, usada, con su paquete, y `-`, sin marcar. */
  readonly fichas: string;
  /** Adónde lleva la primera ficha, si se está hablando de ella. */
  readonly ficha: 'bufer' | 'pagina' | null;
  /** Lo que pone en la página que hay al lado del búfer. */
  readonly pagina: string;
  /** Si le ha caído encima algo que no era para ella. */
  readonly pisada: boolean;
  /** Los bytes que hay en el hueco de escritura que se está usando, de 0 a 64. */
  readonly hueco: number;
  readonly aviso: 'tarjeta' | 'nucleo';
  /** Lo que se ve de la tabla del IOMMU. */
  readonly tabla: 'entera' | 'sin-la-7' | 'guardada' | 'nadie-la-mira';
  /** Los carriles de la gráfica que están llevando algo. */
  readonly carriles: 0 | 4 | 8;
  /** En qué procesador corre el hilo del que se habla. */
  readonly hilo: 'aqui' | 'alli' | null;
  readonly trabajan: readonly Trabajador[];
  readonly dice: Readonly<Partial<Record<ConLetrero, string>>>;
}

const VACIO = '--------';
const VIEJO = 'vvvvvvvv';
const NUEVO = 'nnnnnnnn';
/** De un búfer con lo de siempre se está usando una línea. */
const UNA = 'vvvvvnvv';

export const REPOSO: EstadoDeCaminos = {
  tema: 'todo',
  lineas: [],
  rastros: [],
  bufer: NUEVO,
  fichas: 'llllllll',
  ficha: null,
  pagina: 'otra página',
  pisada: false,
  hueco: 0,
  aviso: 'tarjeta',
  tabla: 'entera',
  carriles: 0,
  hilo: null,
  trabajan: [],
  dice: {},
};

/** Un paso: lo que cambia respecto al anterior, y lo que se pide o se manda sin que se mueva ninguna línea. */
type Cambio = Partial<Omit<EstadoDeCaminos, 'rastros'>> & {
  readonly va?: Omit<Rastro, 'id'>;
};

/** De cada paso se escribe solo lo que cambia, letrero a letrero. El rastro de lo que se mueve sale solo. */
const seguidos = (...cambios: readonly Cambio[]): readonly EstadoDeCaminos[] =>
  cambios.reduce<readonly EstadoDeCaminos[]>((pasos, { va, ...cambio }) => {
    const antes = pasos.at(-1) ?? { ...REPOSO, tabla: 'guardada' };
    const lineas = cambio.lineas ?? antes.lineas;
    const movidas = lineas.flatMap(({ id, en, clase, viene }): readonly Rastro[] => {
      const desde = viene ?? antes.lineas.find((otra) => otra.id === id)?.en ?? en;
      return desde === en || cambio.lineas === undefined ? [] : [{ id, por: camino(desde, en), clase }];
    });
    const rastros = [...movidas, ...(va === undefined ? [] : [{ id: 'va', ...va }])];
    return [...pasos, { ...antes, ...cambio, rastros, dice: { ...antes.dice, ...cambio.dice } }];
  }, []);

const linea = (en: Sitio, pone = '64 B', mas: Partial<Linea> = {}): Linea => ({
  id: 'linea',
  en,
  pone,
  clase: 'dato',
  ...mas,
});
const vieja = (en: Sitio, pone: string, mas: Partial<Linea> = {}): Linea =>
  linea(en, pone, { id: 'vieja', clase: 'vieja', ...mas });
const pide = (en: Sitio, mas: Partial<Linea> = {}): Linea =>
  linea(en, 'pide', { id: 'peticion', clase: 'peticion', ...mas });
const origen = (en: Sitio, mas: Partial<Linea> = {}): Linea => linea(en, 'origen', { id: 'origen', ...mas });
const destino = (en: Sitio, mas: Partial<Linea> = {}): Linea =>
  linea(en, 'destino', { id: 'destino', ...mas });

/** Algo que va de un sitio a otro sin letrero: lo que alguien pide, manda o avisa. */
const va = (
  desde: Sitio,
  hasta: Sitio,
  mas: Partial<Pick<Rastro, 'clase' | 'pieza'>> = {},
): Pick<Cambio, 'va'> => ({ va: { por: camino(desde, hasta), clase: 'peticion', ...mas } });
const BYTES = { clase: 'dato' } as const;
const DEL_NUCLEO = { pieza: 'nucleo' } as const;
const DEL_AVISO = { pieza: 'aviso' } as const;
const DEL_MOTOR = { pieza: 'dma-de-gpu' } as const;

/** Sin el letrero de los viajes. */
const SIN_CUENTA = { 'controlador-de-memoria': '', memoria: '' } as const;
/** Los viajes que van, junto a la pieza de la que se habla. */
const viajes = (
  cuantos: number,
  donde: 'controlador-de-memoria' | 'memoria' = 'controlador-de-memoria',
): EstadoDeCaminos['dice'] => ({
  ...SIN_CUENTA,
  [donde]: cuantos === 1 ? '1 viaje' : `${String(cuantos)} viajes`,
});

const LEE = { trabajan: ['nucleo'] } as const;
/** Un paso que se mira de cerca, con los nombres de lo que queda fuera de la vista sin poner. */
const DE_CERCA = { tema: 'nucleo' } as const;
const OTRA_COSA = { trabajan: ['nucleo'], dice: { nucleo: 'en otra cosa' } } as const;
const DE_COPIA = { tema: 'copia', bufer: UNA, pagina: 'destino' } as const;
const DE_LEJOS = { tema: 'lejos', bufer: VIEJO, pagina: '' } as const;
const DE_RED = { tema: 'red', pagina: '' } as const;
const DE_GRAFICA = { tema: 'grafica', bufer: UNA, pagina: '' } as const;
/** Un búfer que se ha devuelto, y su página ya es de otro programa. */
const DEVUELTO = {
  ...DE_RED,
  bufer: VACIO,
  fichas: 'l-------',
  ficha: 'pagina',
  pagina: '49, de otro',
} as const;

/** Cómo está todo en cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'copiar-con-el-nucleo': seguidos(
    {
      ...DE_COPIA,
      ...LEE,
      pagina: '',
      lineas: [origen('bufer')],
      ...va('nucleo', 'bufer', DEL_NUCLEO),
      dice: { nucleo: 'lee 32 B' },
    },
    { lineas: [origen('controlador')], dice: { nucleo: '', ...viajes(1) } },
    { ...DE_CERCA, lineas: [origen('caches')], dice: { nucleo: 'lee 32 B' } },
    {
      tema: 'copia',
      lineas: [origen('caches'), destino('pagina')],
      ...va('nucleo', 'pagina', DEL_NUCLEO),
      dice: { nucleo: 'escribe 32 B', ...SIN_CUENTA },
    },
    { lineas: [origen('caches'), destino('controlador')], dice: { nucleo: '', ...viajes(2) } },
    {
      ...DE_CERCA,
      lineas: [origen('caches'), destino('caches-al-lado')],
      dice: { nucleo: 'escribe 32 B', ...SIN_CUENTA },
    },
    {
      tema: 'copia',
      pagina: 'destino',
      trabajan: [],
      lineas: [destino('pagina')],
      dice: { ...viajes(3, 'memoria'), nucleo: '' },
    },
  ),
  'copiar-sin-cache': seguidos(
    {
      ...DE_COPIA,
      ...LEE,
      ...DE_CERCA,
      lineas: [origen('caches', { viene: 'bufer' })],
      dice: { nucleo: 'lee 32 B', ...viajes(1) },
    },
    { hueco: 32, dice: { nucleo: 'escribe 32 B', 'bufer-de-escritura': '32 de 64 B' } },
    { hueco: 64, dice: { 'bufer-de-escritura': '64 de 64 B' } },
    {
      tema: 'copia',
      hueco: 0,
      pagina: '',
      lineas: [origen('caches'), destino('controlador', { viene: 'hueco' })],
      dice: { nucleo: '', 'bufer-de-escritura': '' },
    },
    {
      trabajan: [],
      pagina: 'destino',
      lineas: [origen('caches'), destino('pagina')],
      dice: viajes(2, 'memoria'),
    },
    {
      ...LEE,
      ...DE_CERCA,
      lineas: [origen('caches'), destino('caches-al-lado')],
      dice: { nucleo: 'lee la copia', ...viajes(3) },
    },
  ),
  'hueco-a-medias': seguidos(
    {
      ...DE_COPIA,
      ...LEE,
      pagina: 'lo de antes',
      hueco: 40,
      dice: { nucleo: 'escribe 40 B', 'bufer-de-escritura': '40 de 64 B' },
    },
    { trabajan: [], dice: { nucleo: '' } },
    { ...LEE, ...DE_CERCA, dice: { nucleo: 'sfence' } },
    {
      tema: 'copia',
      hueco: 0,
      pagina: 'destino',
      lineas: [linea('pagina', '40 B', { viene: 'hueco' })],
      dice: { 'bufer-de-escritura': '' },
    },
  ),
  'de-un-nucleo-a-otro': seguidos(
    { ...DE_CERCA, bufer: VIEJO, pagina: '', lineas: [linea('otro-nucleo', 'nuevo')] },
    {
      ...LEE,
      lineas: [linea('otro-nucleo', 'nuevo'), pide('arriba', { viene: 'nucleo' })],
      dice: { nucleo: 'lee' },
    },
    { lineas: [linea('compartida', 'nuevo')] },
    { lineas: [linea('caches', 'nuevo')], dice: { nucleo: '24 ns' } },
  ),
  'esperar-turno': seguidos(
    {
      ...DE_RED,
      ...LEE,
      ...DE_CERCA,
      bufer: UNA,
      lineas: [pide('arriba', { viene: 'nucleo' })],
      dice: { nucleo: 'lee' },
    },
    {
      tema: 'red',
      trabajan: ['nucleo', 'dma-de-red'],
      lineas: [pide('arriba', { pieza: 'salida-pcie' }), linea('salida', 'paquete', { viene: 'dma-de-red' })],
      dice: { nucleo: '' },
    },
    { tema: 'copia', lineas: [pide('arriba'), linea('controlador', 'paquete')], dice: { nucleo: 'espera' } },
    {
      ...DE_CERCA,
      lineas: [linea('caches', 'lo pedido', { id: 'suya', viene: 'bufer' })],
      dice: { nucleo: 'sigue' },
    },
  ),
  'leer-lejos': seguidos(
    { ...DE_LEJOS, ...LEE, ...DE_CERCA, lineas: [pide('nucleo')], dice: { nucleo: 'lee' } },
    { tema: 'lejos', lineas: [pide('izquierda')] },
    { tema: 'alli', lineas: [pide('conexion')] },
    { lineas: [pide('otro-procesador')], dice: { nucleo: '' } },
    {
      lineas: [linea('memoria-lejana')],
      ...va('otro-procesador', 'memoria-lejana', { pieza: 'otro-procesador' }),
    },
    { ...DE_CERCA, lineas: [linea('nucleo')], dice: { nucleo: 'costó 109' } },
  ),
  'el-hilo-se-muda': seguidos(
    {
      ...DE_LEJOS,
      ...LEE,
      bufer: UNA,
      hilo: 'aqui',
      lineas: [linea('bufer', 'lo suyo', { id: 'suyo' })],
      ...va('caches', 'bufer', DEL_NUCLEO),
      dice: { nucleo: 'cuesta 100' },
    },
    { tema: 'alli', trabajan: [], hilo: 'alli', dice: { nucleo: '' } },
    {
      lineas: [linea('bufer', 'lo suyo', { id: 'suyo' }), linea('conexion', '64 B', { viene: 'bufer' })],
      dice: { 'otro-procesador': 'cuesta 109' },
    },
    {
      lineas: [linea('bufer', 'lo suyo', { id: 'suyo' }), linea('memoria-lejana', 'lo nuevo')],
      ...va('otro-procesador', 'memoria-lejana'),
      dice: { 'otro-procesador': '', 'memoria-lejana': 'cuesta 100' },
    },
  ),
  'a-que-ritmo-va': seguidos(
    { ...DE_GRAFICA, dice: { enlace: '2,5 GT/s' } },
    { carriles: 8, lineas: [linea('enlace')], dice: { enlace: '16 GT/s' } },
    { lineas: [], dice: { enlace: '', carril: '15,75 GB/s' } },
    { carriles: 4, dice: { carril: '', enlace: '7,88 GB/s' } },
  ),
  'recibir-un-paquete': seguidos(
    { ...DE_RED, ...LEE, fichas: VACIO, bufer: VACIO, dice: { bufer: 'vacío' } },
    { fichas: 'l-------', ficha: 'bufer', dice: { anillo: '1 lista' } },
    { ...va('nucleo', 'registros'), dice: { bufer: '', 'registros-de-red': 'ficha 1' } },
    {
      ...OTRA_COSA,
      lineas: [linea('dma-de-red', 'a la 7', { viene: 'fuera' })],
      trabajan: ['nucleo', 'dma-de-red'],
    },
    {
      tabla: 'entera',
      lineas: [linea('iommu', 'a la 49')],
      dice: { nucleo: '', anillo: '', 'registros-de-red': '' },
    },
    { tabla: 'guardada', bufer: NUEVO, lineas: [linea('bufer', 'la 8.ª')], dice: { bufer: '8 de 8' } },
    {
      ...LEE,
      aviso: 'nucleo',
      fichas: 'u-------',
      lineas: [],
      ...va('tarjeta-de-red', 'nucleo', DEL_AVISO),
    },
    { aviso: 'tarjeta', lineas: [linea('nucleo', '64 B', { viene: 'bufer' })], dice: { nucleo: 'lee' } },
  ),
  'mandar-un-paquete': seguidos(
    {
      ...DE_RED,
      ...LEE,
      fichas: VACIO,
      bufer: NUEVO,
      ...va('nucleo', 'bufer', BYTES),
      dice: { bufer: 'por mandar' },
    },
    { fichas: 'l-------', ficha: 'bufer', dice: { anillo: '1 lista' } },
    { ...va('nucleo', 'registros'), dice: { bufer: '', 'registros-de-red': 'ficha 1' } },
    {
      trabajan: ['nucleo', 'dma-de-red'],
      ...va('bufer', 'dma-de-red', BYTES),
      dice: { anillo: '', 'registros-de-red': '' },
    },
    {
      trabajan: ['nucleo'],
      lineas: [linea('fuera', '512 B', { viene: 'dma-de-red' })],
      dice: { nucleo: '' },
    },
    {
      ...LEE,
      aviso: 'nucleo',
      fichas: 'u-------',
      lineas: [],
      ...va('tarjeta-de-red', 'nucleo', DEL_AVISO),
    },
  ),
  'leer-antes': seguidos(
    { ...DE_RED, fichas: 'l-------', ficha: 'bufer', bufer: VIEJO, dice: { bufer: 'lo de antes' } },
    {
      bufer: 'nnnvvvvv',
      trabajan: ['dma-de-red'],
      ...va('dma-de-red', 'bufer', BYTES),
      dice: { bufer: '3 de 8' },
    },
    {
      trabajan: ['nucleo', 'dma-de-red'],
      lineas: [vieja('nucleo', 'mezcla', { viene: 'bufer' })],
      dice: { nucleo: 'lee 3 y 5', bufer: '' },
    },
    {
      bufer: NUEVO,
      trabajan: ['dma-de-red'],
      lineas: [],
      ...va('dma-de-red', 'bufer', BYTES),
      dice: { nucleo: '', bufer: '8 de 8' },
    },
    {
      aviso: 'nucleo',
      fichas: 'u-------',
      trabajan: [],
      ...va('tarjeta-de-red', 'nucleo', DEL_AVISO),
    },
  ),
  'sin-fichas': seguidos(
    { ...DE_RED, bufer: VACIO, dice: { anillo: '8 listas' } },
    {
      ...OTRA_COSA,
      fichas: 'uuuuuuuu',
      bufer: NUEVO,
      lineas: [linea('bufer', 'el 8.º', { id: 'octavo', viene: 'fuera' })],
      dice: { ...OTRA_COSA.dice, anillo: '' },
    },
    {
      lineas: [linea('tarjeta-de-red', 'el 9.º', { id: 'noveno', viene: 'fuera' })],
      dice: { anillo: '0 listas' },
    },
    {
      lineas: [vieja('fuera', 'el 9.º', { id: 'noveno' })],
      dice: { nucleo: '', 'tarjeta-de-red': '1 perdido' },
    },
    {
      fichas: 'llluuuuu',
      bufer: VACIO,
      lineas: [],
      ...va('bufer', 'nucleo', BYTES),
      dice: { nucleo: 'lee tres', 'tarjeta-de-red': '', anillo: '' },
    },
    {
      fichas: 'ulluuuuu',
      bufer: NUEVO,
      trabajan: ['dma-de-red'],
      lineas: [linea('dma-de-red', 'el 10.º', { id: 'decimo', viene: 'fuera' })],
      ...va('dma-de-red', 'bufer', { ...BYTES, pieza: 'dma-de-red' }),
      dice: { nucleo: '', anillo: '2 listas' },
    },
  ),
  'un-aviso-para-ocho': seguidos(
    {
      ...DE_RED,
      ...LEE,
      aviso: 'nucleo',
      fichas: 'ulllllll',
      ...va('tarjeta-de-red', 'nucleo', DEL_AVISO),
    },
    {
      aviso: 'tarjeta',
      fichas: 'llllllll',
      bufer: VACIO,
      ...va('nucleo', 'registros', DEL_AVISO),
      dice: { 'registros-de-red': 'sin avisos' },
    },
    {
      fichas: 'uuuuuuuu',
      bufer: NUEVO,
      ...va('dma-de-red', 'bufer', { ...BYTES, pieza: 'anillo' }),
      dice: { 'registros-de-red': '', anillo: '8 usadas' },
    },
    {
      ...DE_CERCA,
      fichas: 'llllllll',
      bufer: VACIO,
      ...va('bufer', 'nucleo', BYTES),
      dice: { nucleo: 'lee los ocho', anillo: '' },
    },
  ),
  'la-marca-se-adelanta': seguidos(
    {
      ...DEVUELTO,
      ...LEE,
      fichas: VACIO,
      pagina: 'es de otro',
      dice: { anillo: 'sin marca' },
    },
    { fichas: 'l-------', dice: { anillo: 'con marca' } },
    {
      trabajan: ['dma-de-red'],
      lineas: [linea('dma-de-red', 'paquete', { viene: 'fuera' })],
      dice: { anillo: '' },
    },
    { trabajan: [], lineas: [linea('pagina', 'paquete')], pisada: true },
    {
      ...LEE,
      lineas: [],
      pisada: false,
      ficha: 'bufer',
      dice: { anillo: 'con marca' },
    },
  ),
  'dato-solo-en-la-cache': seguidos(
    {
      ...DE_RED,
      ...LEE,
      ...DE_CERCA,
      bufer: VIEJO,
      lineas: [linea('caches', '36', { viene: 'nucleo' }), vieja('bufer', '0')],
      dice: { nucleo: 'suma 36' },
    },
    {
      tema: 'red',
      trabajan: ['dma-de-red'],
      lineas: [linea('caches', '36'), vieja('dma-de-red', '0')],
      dice: { nucleo: '' },
    },
    {
      ...LEE,
      ...DE_CERCA,
      bufer: UNA,
      lineas: [linea('bufer', '36')],
      dice: { bufer: 'al día' },
    },
    { tema: 'red', trabajan: ['dma-de-red'], lineas: [linea('dma-de-red', '36')], dice: { bufer: '' } },
  ),
  'copia-vieja': seguidos(
    {
      ...DE_RED,
      ...DE_CERCA,
      bufer: VIEJO,
      lineas: [vieja('caches', 'viejo', { viene: 'bufer' })],
      dice: { bufer: 'lo de antes' },
    },
    {
      tema: 'red',
      bufer: NUEVO,
      trabajan: ['dma-de-red'],
      lineas: [
        vieja('caches', 'viejo', { pieza: 'bufer' }),
        linea('bufer', 'nuevo', { viene: 'dma-de-red' }),
      ],
      dice: { bufer: 'lo nuevo' },
    },
    {
      ...LEE,
      ...DE_CERCA,
      lineas: [vieja('nucleo', 'viejo'), linea('bufer', 'nuevo')],
      dice: { nucleo: 'lee lo viejo' },
    },
    { trabajan: [], lineas: [linea('bufer', 'nuevo')], dice: { nucleo: '' } },
    { ...LEE, lineas: [linea('nucleo', 'nuevo')], dice: { nucleo: 'lee lo nuevo' } },
  ),
  'linea-compartida': seguidos(
    {
      ...DE_RED,
      ...DE_CERCA,
      bufer: VIEJO,
      lineas: [vieja('bufer', 'cuenta: 4')],
      dice: { bufer: '48 y 16 bytes' },
    },
    {
      ...LEE,
      lineas: [linea('caches', 'cuenta: 5', { viene: 'bufer' })],
      dice: { nucleo: 'suma uno', bufer: '' },
    },
    {
      tema: 'red',
      trabajan: ['dma-de-red'],
      bufer: UNA,
      lineas: [
        linea('caches', 'cuenta: 5', { pieza: 'bufer' }),
        linea('bufer', 'paquete', { id: 'paquete', viene: 'dma-de-red' }),
      ],
      dice: { nucleo: '' },
    },
    {
      ...DE_CERCA,
      trabajan: [],
      bufer: VIEJO,
      lineas: [linea('bufer', 'cuenta: 5')],
      dice: { bufer: '48 perdidos' },
    },
  ),
  'no-le-llega': seguidos(
    {
      ...DE_RED,
      bufer: VACIO,
      fichas: VACIO,
      tabla: 'nadie-la-mira',
      dice: { bufer: 'sobre los 4 GiB' },
    },
    {
      trabajan: ['dma-de-red'],
      pagina: 'más abajo',
      fichas: 'l-------',
      ficha: 'pagina',
      lineas: [linea('pagina', 'paquete', { viene: 'dma-de-red' })],
      dice: { bufer: '' },
    },
    { ...LEE, ...DE_CERCA, pagina: '', lineas: [linea('nucleo', '64 B')], dice: { nucleo: 'copia' } },
    {
      tema: 'red',
      trabajan: [],
      bufer: NUEVO,
      lineas: [linea('bufer', 'copiado')],
      dice: { nucleo: '', bufer: '8 de 8' },
    },
    {
      ...DE_CERCA,
      tabla: 'guardada',
      ficha: 'bufer',
      bufer: VACIO,
      trabajan: ['dma-de-red'],
      lineas: [linea('iommu', 'más arriba', { id: 'traducida', viene: 'dma-de-red' })],
      dice: { bufer: '' },
    },
  ),
  'direccion-equivocada': seguidos(
    { ...DEVUELTO, tabla: 'sin-la-7', dice: { anillo: '1 lista' } },
    { trabajan: ['dma-de-red'], lineas: [linea('dma-de-red', 'a la 7', { viene: 'fuera' })] },
    { tema: 'motor', lineas: [linea('delante-de-la-iommu', 'a la 7')], dice: { anillo: '' } },
    { ...DE_CERCA, tabla: 'guardada', trabajan: [], lineas: [], dice: { nucleo: 'fallo apuntado' } },
  ),
  'sin-iommu': seguidos(
    { ...DEVUELTO, tabla: 'nadie-la-mira' },
    { trabajan: ['dma-de-red'], lineas: [linea('dma-de-red', 'a la 49', { viene: 'fuera' })] },
    { trabajan: [], pisada: true, lineas: [linea('pagina', 'paquete')] },
    {
      ...LEE,
      ...DE_CERCA,
      pagina: '',
      lineas: [vieja('nucleo', 'basura', { viene: 'pagina' })],
      dice: { nucleo: 'lee basura' },
    },
  ),
  'llevar-a-la-gpu': seguidos(
    { ...DE_GRAFICA, pagina: 'otra página', lineas: [linea('bufer')], dice: { bufer: 'sin fijar' } },
    { ...LEE, pagina: '', lineas: [linea('nucleo')], dice: { nucleo: 'copia' } },
    { pagina: 'fijada', lineas: [linea('pagina')], dice: { bufer: '' } },
    {
      pagina: '',
      trabajan: ['dma-de-gpu'],
      ...va('dma-de-gpu', 'pagina', DEL_MOTOR),
      dice: { nucleo: '' },
    },
    { carriles: 8, lineas: [linea('enlace')], dice: { enlace: '5,3 GB/s' } },
    {
      carriles: 0,
      trabajan: [],
      lineas: [linea('memoria-de-gpu')],
      dice: { gpu: '102 ms', nucleo: 'trabajó 92' },
    },
    { trabajan: ['calculo-de-gpu'], lineas: [linea('calculo-de-gpu')], dice: { nucleo: '', enlace: '' } },
  ),
  'desde-memoria-fijada': seguidos(
    { ...DE_GRAFICA, lineas: [linea('bufer')], dice: { bufer: 'fijado' } },
    { ...LEE, lineas: [], ...va('nucleo', 'dma-de-gpu', DEL_NUCLEO), dice: { nucleo: '0,11 ms' } },
    {
      ...OTRA_COSA,
      trabajan: ['nucleo', 'dma-de-gpu'],
      lineas: [linea('bufer')],
      ...va('dma-de-gpu', 'bufer', DEL_MOTOR),
    },
    { carriles: 8, lineas: [linea('enlace')], dice: { nucleo: '', enlace: '13,3 GB/s' } },
    {
      ...OTRA_COSA,
      carriles: 0,
      lineas: [linea('memoria-de-gpu')],
      dice: { ...OTRA_COSA.dice, enlace: '', gpu: '40 ms' },
    },
  ),
  solapar: seguidos(
    {
      ...DE_GRAFICA,
      bufer: 'nnnvvvvv',
      carriles: 8,
      trabajan: ['dma-de-gpu'],
      lineas: [linea('dma-de-gpu', 'lote 1', { id: 'uno', viene: 'bufer' })],
      dice: { gpu: 'turno 1' },
    },
    {
      trabajan: ['dma-de-gpu', 'calculo-de-gpu'],
      lineas: [
        linea('calculo-de-gpu', 'lote 1', { id: 'uno' }),
        linea('dma-de-gpu', 'lote 2', { id: 'dos', viene: 'bufer' }),
      ],
      dice: { gpu: 'turno 2' },
    },
    {
      lineas: [
        linea('calculo-de-gpu', 'lote 2', { id: 'dos' }),
        linea('dma-de-gpu', 'lote 3', { id: 'tres', viene: 'bufer' }),
      ],
      dice: { gpu: 'turno 3' },
    },
    {
      carriles: 0,
      trabajan: ['calculo-de-gpu'],
      lineas: [linea('calculo-de-gpu', 'lote 3', { id: 'tres' })],
      dice: { gpu: 'turno 4' },
    },
  ),
} as const satisfies Readonly<Record<string, readonly EstadoDeCaminos[]>>;
