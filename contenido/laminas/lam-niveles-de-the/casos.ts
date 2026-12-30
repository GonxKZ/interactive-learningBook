/**
 * Qué pasa en cada paso de cada caso: qué suelos están puestos, quién tiene el procesador, en qué página está cada
 * segmento, qué letras esperan y qué dicen las consolas. Cómo se dibuja todo eso está en `montaje.ts`.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

/** Los niveles van del 0 al 5, y los aparatos, uno por nivel, del 0 al 3. */
export const NIVELES = 6;
export const APARATOS = 4;
/** Las letras que caben en cada bandeja del nivel 3. */
export const CABEN = 4;
/** Las páginas de la memoria, y las que pasan por delante de la cabeza en una vuelta del tambor. */
export const EN_LA_MEMORIA = 4;
export const POR_VUELTA = 12;

/** Los dos programas, el que lleva los segmentos, el que atiende el teclado, el de una lectora y el de una perforadora. */
export const PROCESOS = ['pr1', 'pr2', 'seg', 'tec', 'lec', 'per'] as const;
export type Proceso = (typeof PROCESOS)[number];
/** Los que tienen dibujada su consola en el nivel 2. */
export const CON_CONSOLA = ['per', 'lec', 'pr1'] as const satisfies readonly Proceso[];

export const SEGMENTOS = ['a', 'b', 'c', 'd', 'e'] as const;
export type Segmento = (typeof SEGMENTOS)[number];
export interface Pagina {
  readonly de: 'memoria' | 'tambor';
  /** Desde 1. */
  readonly cual: number;
}
const m = (cual: number): Pagina => ({ de: 'memoria', cual });
const t = (cual: number): Pagina => ({ de: 'tambor', cual });
/** Lo que se apunta de una página: la inicial de dónde está y su número. */
export const seApunta = ({ de, cual }: Pagina): string => `${de.charAt(0)}${String(cual)}`;

/** Por dónde va un aviso de un sitio a otro. */
export type Aviso =
  | 'libro'
  | 'consola-per'
  | 'consola-lec'
  | `apunte-${Segmento}`
  | 'tambor'
  | 'salida'
  | 'pr1-lee'
  | 'pr1-calcula'
  | 'pr2-calcula'
  | 'pr2-escribe';

export interface Estado {
  /** Cuántos suelos hay puestos, de abajo arriba. Los demás están en el aire, y se ve lo que tapan. */
  readonly suelos: number;
  /** Si las piezas se pueden separar unas de otras. */
  readonly seDesmonta?: boolean;
  readonly aviso?: Aviso;
  readonly luces?: readonly string[];
  /** El proceso que tiene el procesador, y los que esperan algo. Los demás podrían seguir. */
  readonly corre: Proceso;
  readonly esperan: readonly Proceso[];
  /** Los cuartos de hora que ha andado el reloj. */
  readonly cuartos?: number;
  /** En qué página está cada segmento. El que falta no se usa. */
  readonly donde: Readonly<Partial<Record<Segmento, Pagina>>>;
  /** El segmento al que no se le ha corregido la casilla, y la página que sigue poniendo en ella. */
  readonly sinCorregir?: readonly [Segmento, Pagina];
  /** El segmento al que le toca irse de la memoria. Se levanta. */
  readonly sale?: Segmento;
  /** La página que está llegando a la cabeza del tambor. Con más de una vuelta sigue contando. */
  readonly llega: number;
  /** El tambor no contesta. */
  readonly averiado?: boolean;
  /** Las páginas de la memoria que ocupan las frases si el intérprete está en el nivel 1. */
  readonly frasesFijas?: 0 | 1 | 2;
  /** A la primera perforadora se le ha acabado la cinta. */
  readonly sinCinta?: boolean;
  /** Lo que se lee en el papel de cada consola del nivel 2. */
  readonly dicen?: Readonly<Partial<Record<Proceso, string>>>;
  /** La letra que acaba de pulsar el operador. */
  readonly tecla?: string;
  /** Los renglones que hay en el papel de la consola de verdad. */
  readonly papel?: readonly string[];
  /** Las letras que esperan en cada bandeja del nivel 3. */
  readonly entran: string;
  readonly salen: string;
  /** El nivel encima del que están los procesos de prueba. */
  readonly prueban?: number;
}

const DE_SIEMPRE = ['seg', 'tec', 'lec', 'per'] as const;
const EN_SU_SITIO = { a: m(1), b: m(2), c: m(3), d: m(4), e: t(3) } as const;

/** Con todos los suelos puestos y sin que pase nada. De aquí salen todos los pasos. */
const EN_MARCHA: Estado = {
  suelos: NIVELES,
  corre: 'pr1',
  esperan: DE_SIEMPRE,
  donde: EN_SU_SITIO,
  llega: 1,
  entran: 'HO',
  salen: '19',
};
/** En el papel, la lámina se puede desmontar, y entonces queda a la vista lo que tapan los suelos. */
export const REPOSO: Estado = { ...EN_MARCHA, seDesmonta: true };

/** Las que se encienden cuando se habla de quién tiene el procesador. */
const elTurnoDe = (proceso: Proceso): readonly string[] => [`ficha-${proceso}`, 'procesador'];

/** La persona que atiende la máquina. */
const ELLA = ['cabeza-del-operador', 'cuerpo-del-operador'] as const;

/** Las frases, en el tambor. Es donde están casi siempre. */
const CON_FRASES_FUERA: Estado = { ...EN_MARCHA, donde: { ...EN_SU_SITIO, d: t(7) }, llega: 5 };
const SIN_C: Estado = { ...EN_MARCHA, donde: { ...EN_SU_SITIO, c: t(7) }, llega: 5 };
const E_POR_B = { ...EN_SU_SITIO, b: t(9), e: m(2) } as const;
/** Lo mismo, pero en la casilla de b sigue poniendo la página que tenía en la memoria. */
const B_SIN_CORREGIR: Estado = { ...EN_MARCHA, donde: E_POR_B, sinCorregir: ['b', m(2)], llega: 15 };
const SIN_CINTA: Estado = { ...EN_MARCHA, sinCinta: true, salen: '1968' };
/** Sin tambor, solo se usan los segmentos que caben en la memoria. */
const SIN_TAMBOR: Estado = { ...EN_MARCHA, averiado: true, donde: { a: m(1), b: m(2) } };

export const estadoDelPaso = pasosDe<Estado>({
  'lo-que-desaparece': [0, 1, 2, 3, 4, 5].map((suelos) => ({ ...EN_MARCHA, suelos })),
  'el-operador-teclea': [
    // La primera de «per», que es a quien le va a hablar.
    { ...CON_FRASES_FUERA, suelos: 2, tecla: 'p', luces: ['teclado', 'tecla'] },
    {
      ...CON_FRASES_FUERA,
      corre: 'tec',
      esperan: ['seg', 'lec', 'per'],
      luces: elTurnoDe('tec'),
    },
    {
      ...CON_FRASES_FUERA,
      corre: 'tec',
      esperan: ['seg', 'lec', 'per'],
      aviso: 'libro',
      luces: ['tapa-del-libro', 'hojas-del-libro'],
    },
    {
      ...CON_FRASES_FUERA,
      corre: 'seg',
      esperan: ['tec', 'lec', 'per'],
      aviso: 'apunte-d',
      luces: ['apunte-d'],
    },
    { ...CON_FRASES_FUERA, luces: elTurnoDe('pr1') },
    {
      ...EN_MARCHA,
      corre: 'per',
      esperan: ['seg', 'tec', 'lec'],
      aviso: 'consola-per',
      luces: ['consola-per', 'papel-per'],
      dicen: { per: 'sigue' },
    },
  ],
  'salta-el-reloj': [
    { ...EN_MARCHA, luces: elTurnoDe('pr1') },
    { ...EN_MARCHA, cuartos: 1, luces: ['esfera-del-reloj'] },
    { ...EN_MARCHA, cuartos: 1, corre: 'pr2', luces: elTurnoDe('pr2') },
    { ...EN_MARCHA, cuartos: 1, corre: 'pr2', aviso: 'pr2-calcula', luces: ['programa-pr2'] },
  ],
  'un-bucle-sin-fin': [
    { ...EN_MARCHA, aviso: 'pr1-calcula', luces: ['programa-pr1'] },
    { ...EN_MARCHA, cuartos: 12, luces: elTurnoDe('pr1') },
    { ...EN_MARCHA, cuartos: 13, corre: 'pr2', luces: ['esfera-del-reloj', ...elTurnoDe('pr2')] },
  ],
  'falta-un-segmento': [
    { ...SIN_C, aviso: 'pr1-calcula', luces: ['programa-pr1'] },
    {
      ...SIN_C,
      corre: 'seg',
      esperan: ['pr1', 'tec', 'lec', 'per'],
      aviso: 'apunte-c',
      luces: ['apunte-c'],
    },
    {
      ...SIN_C,
      suelos: 1,
      corre: 'seg',
      esperan: ['pr1', 'tec', 'lec', 'per'],
      aviso: 'tambor',
      luces: ['segmento-c'],
    },
    { ...SIN_C, corre: 'pr2', esperan: ['pr1', ...DE_SIEMPRE], luces: elTurnoDe('pr2') },
    {
      ...SIN_C,
      suelos: 1,
      corre: 'pr2',
      esperan: ['pr1', ...DE_SIEMPRE],
      llega: 7,
      aviso: 'tambor',
      luces: ['segmento-c', 'cabeza'],
    },
    {
      ...EN_MARCHA,
      corre: 'seg',
      esperan: ['tec', 'lec', 'per'],
      llega: 7,
      aviso: 'apunte-c',
      luces: ['apunte-c', 'segmento-c'],
    },
    { ...EN_MARCHA, llega: 7, aviso: 'pr1-calcula', luces: ['programa-pr1'] },
  ],
  'no-queda-sitio': [
    { ...EN_MARCHA, llega: 7, aviso: 'pr1-calcula', luces: ['programa-pr1'] },
    {
      ...EN_MARCHA,
      llega: 7,
      corre: 'seg',
      esperan: ['pr1', 'tec', 'lec', 'per'],
      aviso: 'apunte-e',
      luces: ['apunte-e'],
    },
    {
      ...EN_MARCHA,
      // Mientras se decide, está pasando la página de la que había venido b.
      llega: 8,
      corre: 'seg',
      esperan: ['pr1', 'tec', 'lec', 'per'],
      sale: 'b',
      luces: ['segmento-b'],
    },
    {
      ...EN_MARCHA,
      suelos: 1,
      corre: 'pr2',
      esperan: ['pr1', ...DE_SIEMPRE],
      donde: { ...EN_SU_SITIO, b: t(9) },
      llega: 9,
      aviso: 'tambor',
      luces: ['segmento-b', 'cabeza'],
    },
    {
      ...EN_MARCHA,
      suelos: 1,
      corre: 'pr2',
      esperan: ['pr1', ...DE_SIEMPRE],
      donde: { ...EN_SU_SITIO, b: t(9) },
      // La 3, en la vuelta siguiente.
      llega: 3 + POR_VUELTA,
      aviso: 'tambor',
      luces: ['segmento-e', 'cabeza'],
    },
    {
      ...EN_MARCHA,
      corre: 'seg',
      esperan: ['tec', 'lec', 'per'],
      donde: E_POR_B,
      llega: 15,
      luces: ['apunte-b', 'apunte-e', 'segmento-e'],
    },
    {
      ...EN_MARCHA,
      corre: 'pr2',
      donde: E_POR_B,
      llega: 15,
      aviso: 'pr2-calcula',
      luces: ['programa-pr2'],
    },
  ],
  'una-casilla-sin-corregir': [
    { ...B_SIN_CORREGIR, corre: 'seg', esperan: ['tec', 'lec', 'per'], luces: ['apunte-b', 'segmento-e'] },
    { ...B_SIN_CORREGIR, corre: 'pr2', aviso: 'pr2-calcula', luces: ['programa-pr2'] },
    { ...B_SIN_CORREGIR, corre: 'pr2', aviso: 'apunte-b', luces: ['apunte-b', 'segmento-e'] },
    { ...B_SIN_CORREGIR, corre: 'pr2', aviso: 'pr2-escribe', luces: ['programa-pr2'] },
  ],
  'el-interprete-baja': [
    { ...EN_MARCHA, dicen: { per: 'cinta' }, luces: ['tapa-del-libro', 'hojas-del-libro', 'segmento-d'] },
    {
      ...EN_MARCHA,
      donde: { ...EN_SU_SITIO, d: t(9), e: m(4) },
      luces: ['segmento-e', 'apunte-d', 'apunte-e'],
    },
    {
      ...EN_MARCHA,
      donde: { a: m(1), b: m(2), c: m(3), e: t(3) },
      frasesFijas: 1,
      luces: ['tapa-del-libro', 'hojas-del-libro'],
    },
    {
      ...EN_MARCHA,
      donde: { a: m(1), b: m(2), c: t(7), e: t(3) },
      frasesFijas: 2,
      luces: ['tapa-del-libro', 'hojas-del-libro'],
    },
  ],
  'se-acaba-la-cinta': [
    { ...SIN_CINTA, suelos: 3, luces: ['perforadora-0'] },
    {
      ...SIN_CINTA,
      corre: 'per',
      esperan: ['seg', 'tec', 'lec'],
      aviso: 'salida',
      luces: ['bandeja-per'],
    },
    {
      ...SIN_CINTA,
      corre: 'per',
      esperan: ['seg', 'tec', 'lec'],
      aviso: 'consola-per',
      luces: ['consola-per', 'papel-per'],
      dicen: { per: 'cinta' },
    },
    { ...SIN_CINTA, suelos: 2, papel: ['per: cinta'], luces: ['papel-de-la-consola'] },
    { ...SIN_CINTA, luces: ELLA },
    { ...EN_MARCHA, salen: '8', luces: ['flecha-per'] },
  ],
  'la-lectora-se-adelanta': [
    { ...EN_MARCHA, entran: 'HOL', luces: ['letra-lec-L'] },
    { ...EN_MARCHA, entran: 'HOLA', luces: ['letra-lec-A'] },
    { ...EN_MARCHA, entran: 'A', aviso: 'pr1-lee', luces: ['programa-pr1'] },
    { ...EN_MARCHA, entran: '', corre: 'pr2', esperan: ['pr1', ...DE_SIEMPRE], luces: ['bandeja-lec'] },
  ],
  'la-cinta-de-otro': [
    { ...EN_MARCHA, entran: '', luces: ELLA },
    { ...EN_MARCHA, entran: '3071', luces: ['bandeja-lec'] },
    { ...EN_MARCHA, entran: '', aviso: 'pr1-calcula', luces: ['programa-pr1'] },
  ],
  'dos-conversaciones': [
    {
      ...EN_MARCHA,
      corre: 'per',
      esperan: ['seg', 'tec', 'lec'],
      dicen: { per: 'cinta' },
      luces: ['consola-per', 'papel-per'],
    },
    {
      ...EN_MARCHA,
      corre: 'lec',
      esperan: ['seg', 'tec', 'per'],
      dicen: { per: 'cinta' },
      aviso: 'consola-lec',
      luces: ['consola-per', 'papel-per'],
    },
    {
      ...EN_MARCHA,
      corre: 'lec',
      esperan: ['seg', 'tec', 'per'],
      dicen: { lec: 'fallo' },
      aviso: 'consola-lec',
      luces: ['consola-lec', 'papel-lec'],
    },
    { ...EN_MARCHA, suelos: 2, papel: ['per: cinta', 'lec: fallo'], luces: ['papel-de-la-consola'] },
  ],
  'sin-turno-para-hablar': [
    {
      ...EN_MARCHA,
      dicen: { per: 'cinta', lec: 'fallo' },
      luces: ['consola-per', 'papel-per', 'consola-lec', 'papel-lec'],
    },
    { ...EN_MARCHA, suelos: 2, papel: ['cfianltlao'], luces: ['papel-de-la-consola'] },
  ],
  'se-estropea-el-tambor': [
    { ...SIN_TAMBOR, donde: EN_SU_SITIO, suelos: 1 },
    { ...SIN_TAMBOR, suelos: 2, luces: ['segmento-a', 'segmento-b'] },
    {
      ...SIN_TAMBOR,
      suelos: 4,
      corre: 'per',
      esperan: ['seg', 'tec', 'lec'],
      salen: '196',
      prueban: 3,
      aviso: 'salida',
      luces: ['bandeja-per'],
    },
  ],
  'probar-de-abajo-arriba': [
    { ...EN_MARCHA, suelos: 1, prueban: 0 },
    { ...EN_MARCHA, suelos: 2, prueban: 1 },
    { ...EN_MARCHA, suelos: 2, prueban: 1, cuartos: 2, luces: ['esfera-del-reloj'] },
    { ...EN_MARCHA, suelos: 3, prueban: 2 },
  ],
}) satisfies EstadoDelPaso<Estado>;
