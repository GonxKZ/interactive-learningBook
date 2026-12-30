/**
 * Lo que puede pasar en las dos máquinas, paso a paso.
 *
 * Los tamaños, los nombres y los resultados son los de los ejemplos de este capítulo y del siguiente, «Del botón de
 * encendido a main». Las direcciones del chip son las suyas. Las del ordenador están recortadas a cuatro cifras, y con eso
 * la primera es la página y las otras tres, el sitio dentro de ella.
 */
import type { Atril } from './mesas.ts';

/** Las páginas del programa que se dibujan, por la primera cifra de sus direcciones. En la 0 no hay nada nunca. */
export type Casilla = '0' | '4' | 'e' | 'f';
export type Pagina = Exclude<Casilla, '0'>;

/** Los sitios por los que pasa algo. */
export type Sitio =
  | Atril
  | `casilla-${Casilla}`
  | `pagina-${Pagina}`
  | 'monton-del-disco'
  | 'monton-de-la-flash'
  /** La función de la biblioteca que se está usando, que asoma de la torre. */
  | 'funcion'
  | 'dos-palabras'
  /** El pasillo que queda en cada mesa entre el programa y lo de fuera, por el que se llega a Linux. */
  | 'pasillo'
  | 'pasillo-del-chip'
  /** Entre el atril de la biblioteca y el del disco, para no pasar por encima de ninguno. */
  | 'junto-al-disco'
  /** Entre el programa y la MMU, para llegar a la primera casilla por debajo de los nombres. */
  | 'esquina-del-programa'
  /** Por detrás de Linux, y de una mesa a la otra. */
  | 'detras-de-linux'
  | 'cable'
  | 'sram-abajo'
  | 'sram-arriba'
  | 'quietas'
  | 'region'
  | 'detras-de-la-sram';

/** Por dónde ha pasado algo. Los bytes van encendidos, y lo que solo se pide o se llama, en blanco. */
export interface Rastro {
  readonly por: readonly Sitio[];
  readonly clase: 'dato' | 'peticion';
  /** La pieza que lo ha empezado, si se habla de ella y no de donde acaba. */
  readonly pieza?: string;
}

export const SRAM = 8192;
/** Lo que ocupan la caja de 256 partículas y `quietas`, y lo que baja la pila al llamar a `dibujar`. */
export const VARIABLES = 256 * 8 + 4;
export const PILA_DE_DIBUJAR = 64 * 96 + 2 * 4;
/** Dónde está `quietas` y dónde empieza la región sin permisos, contados desde el principio de la SRAM. */
export const QUIETAS = 0x800;
export const REGION = 0x820;

/** Algo que ocupa unos bytes seguidos de la SRAM. */
export interface Trozo {
  readonly id: 'variables' | 'tabla' | 'pila';
  readonly desde: number;
  readonly bytes: number;
  readonly pone: string;
}

const LAS_VARIABLES: Trozo = { id: 'variables', desde: 0, bytes: VARIABLES, pone: 'caja' };
const LA_TABLA: Trozo = { id: 'tabla', desde: 0, bytes: 4096, pone: 'tabla' };
const pila = (bytes: number, pone = ''): Trozo => ({ id: 'pila', desde: SRAM - bytes, bytes, pone });
const LA_PANTALLA = pila(PILA_DE_DIBUJAR, 'pantalla');

export interface EstadoDeLasDos {
  /** Dónde está el procesador: una luz encima de lo que ejecuta. */
  readonly va: Atril | 'dos-palabras' | null;
  /** Los atriles y las casillas que están haciendo algo. */
  readonly trabajan: readonly Sitio[];
  readonly rastros: readonly Rastro[];
  /** Lo que hace o lo que dice cada uno en este paso. */
  readonly dice: Readonly<Partial<Record<Atril, string>>>;

  /** Los atriles en los que no hay nadie: el programa sin empezar, o lo que no se ha escrito o no se ha grabado. */
  readonly vacios: readonly Atril[];
  /** Si el programa del ordenador espera su turno. */
  readonly espera: boolean;
  /** Las páginas que tiene puestas, y las que Linux acaba de poner. */
  readonly paginas: readonly Pagina[];
  readonly nuevas: readonly Pagina[];
  /** Lo que hay en su pila: poca cosa, la pantalla que prepara `dibujar` o todas las páginas que admite Linux. */
  readonly pila: 'poca' | 'pantalla' | 'toda';
  /** La función de la biblioteca que se está usando. */
  readonly funcion: 'printf' | 'memcpy' | 'exit' | null;
  readonly pantalla: string;
  /** En qué máquina se está leyendo o cambiando `quietas`, que en las dos va justo detrás de la caja. */
  readonly quietas: 'ordenador' | 'chip' | null;

  /** Si le llega corriente al chip, y cuántas veces se ha encendido: en cada una, la SRAM sale con otro ruido. */
  readonly corriente: boolean;
  readonly encendidos: number;
  readonly sram: readonly Trozo[];
  /** Si la pila ha pasado por encima de la última partícula y de `quietas`. */
  readonly pisada: boolean;
  /** Lo que hay grabado en la flash. */
  readonly grabado: 'programa' | 'tabla' | 'nada';
  readonly region: 'sin-poner' | 'puesta' | 'salta';
  /** Si la luz que hay en la pata 5 está encendida. */
  readonly pata: boolean;
  /** Si se habla del hueco donde el ordenador tiene a Linux. */
  readonly hueco: boolean;
}

export const REPOSO: EstadoDeLasDos = {
  va: null,
  trabajan: [],
  rastros: [],
  dice: {},
  vacios: [],
  espera: false,
  paginas: ['4', 'f'],
  nuevas: [],
  pila: 'poca',
  funcion: null,
  pantalla: '',
  quietas: null,
  corriente: true,
  encendidos: 1,
  sram: [LAS_VARIABLES, pila(8)],
  pisada: false,
  grabado: 'programa',
  region: 'sin-poner',
  pata: false,
  hueco: false,
};

/** De cada paso se escribe lo que cambia. Lo que se dice, se enciende o se mueve dura solo ese paso. */
const seguidos = (...cambios: readonly Partial<EstadoDeLasDos>[]): readonly EstadoDeLasDos[] =>
  cambios.reduce<readonly EstadoDeLasDos[]>(
    (pasos, cambio) => [
      ...pasos,
      {
        ...(pasos.at(-1) ?? REPOSO),
        trabajan: [],
        rastros: [],
        dice: {},
        nuevas: [],
        funcion: null,
        quietas: null,
        hueco: false,
        ...cambio,
      },
    ],
    [],
  );

/** Alguien llama, pide o avisa, y no se mueve ningún byte de los que importan. */
const pide = (...por: readonly Sitio[]): Rastro => ({ por, clase: 'peticion' });
/** Unos bytes que pasan de un sitio a otro. */
const lleva = (...por: readonly Sitio[]): Rastro => ({ por, clase: 'dato' });
/** El mismo rastro, contado como cosa de otra pieza y no de aquella en la que acaba. */
const de = (pieza: string, rastro: Rastro): Rastro => ({ ...rastro, pieza });

const PROGRAMA = 'ordenador/programa';
const LINUX = 'ordenador/linux';
const BIBLIOTECA = 'ordenador/biblioteca';
const MMU = 'ordenador/mmu';
const MAIN = 'chip/main';
const ARRANQUE = 'chip/arranque';
const PALABRAS = 'chip/dos-palabras';

/** El programa todavía no ha empezado, o ya ha acabado: ni páginas ni turno. */
const SIN_PROGRAMA = { vacios: ['programa'], paginas: [] } as const;

/** Cómo está todo en cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'en-el-ordenador': seguidos(
    { ...SIN_PROGRAMA, trabajan: ['disco'], dice: { disco: '15 960 bytes' } },
    { va: 'linux', trabajan: ['linux'], rastros: [lleva('monton-del-disco', 'linux')] },
    {
      trabajan: ['memoria', 'casilla-4', 'casilla-f'],
      paginas: ['4', 'f'],
      nuevas: ['4', 'f'],
      rastros: [lleva('linux', 'casilla-f', 'pagina-f')],
    },
    {
      va: 'cargador',
      trabajan: ['cargador'],
      rastros: [de('ordenador/cargador', pide('cargador', 'pasillo', 'linux'))],
      dice: { cargador: '29 llamadas' },
    },
    {
      trabajan: ['biblioteca'],
      funcion: 'printf',
      rastros: [de(BIBLIOTECA, lleva('cargador', 'junto-al-disco', 'funcion'))],
    },
    {
      va: 'programa',
      vacios: [],
      trabajan: ['programa'],
    },
  ),
  turnos: seguidos(
    { va: 'programa', trabajan: ['programa'] },
    { va: 'linux', trabajan: ['linux'], rastros: [pide('programa', 'linux')], dice: { linux: 'el reloj' } },
    { va: 'otro', espera: true, trabajan: ['otro'], dice: { programa: 'espera' } },
    { va: 'programa', espera: false, trabajan: ['programa'], rastros: [pide('linux', 'programa')] },
  ),
  'escribir-una-linea': seguidos(
    {
      va: 'programa',
      trabajan: ['programa'],
      funcion: 'printf',
      rastros: [de(PROGRAMA, pide('programa', 'junto-al-disco', 'funcion'))],
    },
    {
      va: 'biblioteca',
      trabajan: ['biblioteca'],
      funcion: 'printf',
      rastros: [de(BIBLIOTECA, pide('funcion', 'linux'))],
    },
    {
      va: 'linux',
      trabajan: ['linux'],
      pantalla: 'o..o...o.o',
      rastros: [de(LINUX, lleva('linux', 'pantalla'))],
      dice: { linux: '11 bytes' },
    },
  ),
  'leer-una-variable': seguidos(
    {
      va: 'programa',
      trabajan: ['programa'],
      rastros: [de(PROGRAMA, pide('programa', 'casilla-4'))],
      dice: { programa: '0x4840' },
    },
    { trabajan: ['mmu', 'casilla-4'], dice: { mmu: '4 por 9' } },
    {
      trabajan: ['memoria', 'casilla-4'],
      rastros: [lleva('casilla-4', 'pagina-4')],
      quietas: 'ordenador',
      dice: { memoria: '0x9840' },
    },
    { va: 'main', trabajan: ['main'], dice: { main: '0x20000800' } },
    {
      trabajan: ['sram'],
      quietas: 'chip',
      rastros: [lleva('main', 'quietas')],
      dice: { sram: '0x20000800' },
    },
  ),
  'la-pila-crece': seguidos(
    {
      va: 'programa',
      trabajan: ['programa', 'casilla-e'],
      dice: { programa: '0xE7F0' },
    },
    {
      va: 'linux',
      trabajan: ['mmu', 'casilla-e'],
      rastros: [de(MMU, pide('casilla-e', 'pasillo', 'linux'))],
      dice: { mmu: 'sin página' },
    },
    {
      trabajan: ['memoria', 'linux', 'casilla-e'],
      paginas: ['4', 'e', 'f'],
      nuevas: ['e'],
      rastros: [lleva('linux', 'pasillo', 'casilla-e', 'pagina-e')],
    },
    {
      va: 'programa',
      trabajan: ['programa', 'casilla-e'],
      pila: 'pantalla',
      rastros: [de(PROGRAMA, lleva('programa', 'casilla-e', 'pagina-e'))],
      dice: { programa: '0xE7F0' },
    },
  ),
  'la-pila-se-acaba': seguidos(
    { va: 'programa', trabajan: ['programa'], dice: { programa: '16 bytes más' } },
    {
      trabajan: ['memoria'],
      paginas: ['4', 'e', 'f'],
      pila: 'toda',
      dice: { memoria: '2048 páginas' },
    },
    { ...SIN_PROGRAMA, va: 'otro', trabajan: ['linux'], dice: { linux: 'SIGSEGV' } },
  ),
  'un-puntero-perdido': seguidos(
    {
      va: 'programa',
      trabajan: ['programa'],
      rastros: [de(PROGRAMA, pide('programa', 'esquina-del-programa', 'casilla-0'))],
      dice: { programa: '0x0004' },
    },
    {
      va: 'linux',
      trabajan: ['mmu', 'casilla-0'],
      rastros: [de(MMU, pide('casilla-0', 'pasillo', 'linux'))],
      dice: { mmu: 'sin página' },
    },
    {
      espera: true,
      trabajan: ['linux'],
      rastros: [de(LINUX, pide('linux', 'programa'))],
      dice: { linux: 'SIGSEGV' },
    },
    { ...SIN_PROGRAMA, va: 'otro', trabajan: ['memoria'], dice: { memoria: 'libre' } },
  ),
  'un-puntero-que-cae-cerca': seguidos(
    {
      va: 'programa',
      trabajan: ['programa', 'casilla-4'],
      rastros: [de(PROGRAMA, lleva('programa', 'casilla-4', 'pagina-4'))],
      quietas: 'ordenador',
      dice: { programa: 'caja[256]' },
    },
    { trabajan: ['memoria'], quietas: 'ordenador', dice: { memoria: 'quietas = 5' } },
    {
      va: 'main',
      trabajan: ['sram'],
      quietas: 'chip',
      rastros: [lleva('main', 'quietas')],
      dice: { sram: 'quietas = 5' },
    },
  ),
  'sin-la-biblioteca': seguidos(
    {
      vacios: ['programa'],
      va: 'cargador',
      trabajan: ['cargador'],
      rastros: [pide('monton-del-disco', 'junto-al-disco', 'cargador')],
      dice: { cargador: 'libc.so.6' },
    },
    { vacios: ['programa', 'biblioteca'], trabajan: ['biblioteca'], dice: { biblioteca: 'no está' } },
    {
      paginas: [],
      va: 'otro',
      pantalla: 'error',
      trabajan: ['cargador'],
      dice: { cargador: 'sale con 127' },
    },
  ),
  'copiar-una-caja': seguidos(
    {
      va: 'programa',
      trabajan: ['programa'],
      funcion: 'memcpy',
      rastros: [de(PROGRAMA, pide('programa', 'junto-al-disco', 'funcion'))],
      dice: { programa: '256 bytes' },
    },
    { va: 'biblioteca', trabajan: ['biblioteca'], funcion: 'memcpy' },
    {
      va: 'main',
      trabajan: ['main'],
      rastros: [de(MAIN, pide('main', 'ayudas'))],
      dice: { main: '256 bytes' },
    },
    { va: 'ayudas', trabajan: ['ayudas'], dice: { ayudas: '34 bytes' } },
  ),
  'el-programa-acaba': seguidos(
    {
      va: 'programa',
      trabajan: ['programa'],
      funcion: 'exit',
      rastros: [de(PROGRAMA, pide('programa', 'junto-al-disco', 'funcion'))],
      dice: { programa: 'return 0' },
    },
    {
      va: 'biblioteca',
      trabajan: ['biblioteca'],
      funcion: 'exit',
      rastros: [de(BIBLIOTECA, pide('funcion', 'linux'))],
    },
    { ...SIN_PROGRAMA, va: 'otro', trabajan: ['linux'], dice: { linux: 'exit_group' } },
    { trabajan: ['disco'], dice: { disco: '15 960 bytes' } },
  ),
  'grabar-el-programa': seguidos(
    {
      grabado: 'nada',
      vacios: ['ayudas', 'arranque', 'main'],
      sram: [],
      corriente: false,
      trabajan: ['disco'],
      dice: { disco: '212 bytes' },
    },
    {
      grabado: 'programa',
      vacios: [],
      trabajan: ['flash'],
      rastros: [lleva('monton-del-disco', 'detras-de-linux', 'cable', 'monton-de-la-flash')],
      dice: { flash: '0x08000000' },
    },
    { corriente: true, va: 'dos-palabras', trabajan: ['dos-palabras'] },
  ),
  'en-el-chip': seguidos(
    { sram: [], trabajan: ['flash'] },
    {
      va: 'dos-palabras',
      trabajan: ['dos-palabras'],
      rastros: [
        de(PALABRAS, pide('dos-palabras', 'pasillo-del-chip', 'sram-arriba')),
        de(PALABRAS, pide('dos-palabras', 'arranque')),
      ],
    },
    {
      va: 'arranque',
      trabajan: ['arranque'],
      sram: [LAS_VARIABLES],
      rastros: [
        de(ARRANQUE, lleva('monton-de-la-flash', 'arranque')),
        de(ARRANQUE, lleva('arranque', 'sram-abajo')),
      ],
    },
    { trabajan: ['sram'], dice: { sram: 'resto: ruido' } },
    { va: 'main', trabajan: ['main'], sram: [LAS_VARIABLES, pila(8)] },
  ),
  'sin-el-arranque': seguidos(
    {
      sram: [],
      va: 'dos-palabras',
      trabajan: ['dos-palabras'],
      rastros: [de(PALABRAS, pide('dos-palabras', 'arranque'))],
      dice: { arranque: 'main()' },
    },
    { va: 'main', trabajan: ['sram'], dice: { sram: 'todo ruido' } },
    { trabajan: ['main'], dice: { main: '0 vueltas' } },
  ),
  'una-tabla-en-las-dos': seguidos(
    { sram: [], grabado: 'tabla', trabajan: ['flash'], dice: { flash: '4096 bytes' } },
    {
      va: 'arranque',
      trabajan: ['arranque'],
      sram: [LA_TABLA],
      rastros: [
        de(ARRANQUE, lleva('monton-de-la-flash', 'arranque')),
        de(ARRANQUE, lleva('arranque', 'sram-abajo')),
      ],
    },
    { trabajan: ['sram'], dice: { sram: 'otros 4096' } },
    {
      va: 'main',
      sram: [],
      trabajan: ['flash'],
      rastros: [de('chip/flash', lleva('monton-de-la-flash', 'pasillo-del-chip', 'main'))],
      dice: { flash: 'const' },
    },
  ),
  'la-pila-no-cabe': seguidos(
    {
      va: 'main',
      trabajan: ['main'],
      sram: [LAS_VARIABLES, LA_PANTALLA],
      rastros: [de(MAIN, pide('main', 'sram-arriba'))],
      dice: { main: 'dibujar()' },
    },
    { trabajan: ['sram'], pisada: true, dice: { sram: 'faltan 12' } },
    { trabajan: ['sram'], rastros: [lleva('main', 'quietas')], dice: { sram: 'borra la 255' } },
    { trabajan: ['main'], sram: [LAS_VARIABLES, pila(8)], dice: { main: 'quietas = 1' } },
  ),
  'con-la-mpu': seguidos(
    {
      va: 'main',
      region: 'puesta',
      trabajan: ['mpu'],
      rastros: [de('chip/mpu', pide('main', 'region'))],
      dice: { mpu: '32 bytes' },
    },
    { trabajan: ['main'], sram: [LAS_VARIABLES, LA_PANTALLA], dice: { main: 'dibujar()' } },
    {
      region: 'salta',
      pisada: true,
      trabajan: ['mpu'],
      rastros: [de('chip/mpu', lleva('main', 'region'))],
      dice: { mpu: '0x20000820' },
    },
    { region: 'puesta', trabajan: ['sram'], dice: { sram: 'sin la 255' } },
  ),
  'una-direccion-sin-memoria': seguidos(
    {
      va: 'main',
      trabajan: ['main'],
      rastros: [de(MAIN, pide('main', 'detras-de-la-sram'))],
      dice: { main: '0x20002000' },
    },
    { trabajan: ['sram'], dice: { sram: 'acaba antes' } },
    { trabajan: ['main'], dice: { main: 'fallo' } },
  ),
  'encender-una-luz': seguidos(
    {
      va: 'main',
      trabajan: ['main'],
      rastros: [de(MAIN, lleva('main', 'perifericos'))],
      dice: { main: 'bit 5 a 1' },
    },
    { pata: true, trabajan: ['perifericos'], dice: { perifericos: 'pata 5' } },
    { hueco: true },
  ),
  'faltan-las-ayudas': seguidos(
    {
      grabado: 'nada',
      vacios: ['ayudas'],
      sram: [],
      corriente: false,
      trabajan: ['main'],
      rastros: [de(MAIN, pide('main', 'ayudas'))],
      dice: { main: '256 bytes' },
    },
    { trabajan: ['ayudas'], dice: { ayudas: 'no está' } },
    { trabajan: ['flash'], dice: { flash: 'vacía' } },
  ),
  'se-va-la-corriente': seguidos(
    { corriente: false, sram: [], trabajan: ['sram'], dice: { sram: 'apagada' } },
    { trabajan: ['flash'], dice: { flash: 'sigue todo' } },
    { corriente: true, encendidos: 2, trabajan: ['sram'], dice: { sram: 'ruido' } },
    {
      va: 'dos-palabras',
      trabajan: ['dos-palabras'],
      rastros: [de(PALABRAS, pide('dos-palabras', 'arranque'))],
    },
  ),
  'main-vuelve': seguidos(
    { va: 'main', trabajan: ['main'], dice: { main: 'return 0' } },
    { trabajan: ['main'], hueco: true, dice: { main: '0xFFFFFFFF' } },
    { trabajan: ['main'], dice: { main: 'for (;;)' } },
  ),
} as const satisfies Readonly<Record<string, readonly EstadoDeLasDos[]>>;
