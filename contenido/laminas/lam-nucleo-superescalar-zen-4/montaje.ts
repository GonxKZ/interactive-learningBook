/**
 * Un núcleo Zen 4 abierto sobre la mesa.
 *
 * Lo que guarda cosas está hecho de fichas, y hay las que dicen las guías: 320 entradas en el búfer, 224 registros
 * físicos, 512 líneas en cada caché de primer nivel y 768 en la de operaciones. En el segundo nivel de las TLB hay una
 * por conjunto, y en la L2, una por vía. Los 96 sitios de los planificadores de enteros son de LLVM, porque AMD no los
 * publica, y los 192 registros vectoriales los cuenta Agner Fog. Va lisa la cola de operaciones, de la que nadie dice
 * cuántas caben, y el predictor va sin escala.
 *
 * La instrucción que se sigue es una pastilla. Está donde está ella, aunque el paso hable de otra pieza.
 *
 * El programa entra por el fondo y baja renglón a renglón, de izquierda a derecha. En la columna de la derecha está lo
 * que toca la memoria.
 */
import { camaraDe } from '#dominio/montaje/camara.ts';
import { suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: keyof typeof NOMBRES;
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'una-suma', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(NOMBRES, recorrido),
  paso,
})) satisfies EstadoDelPaso<Estado>;

const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];

const SUELO = 0.6;
const BANDEJA = 0.3;
const ENCIMA = SUELO + BANDEJA;

/** Un hueco de la mesa: su centro y lo que mide. */
interface Sitio {
  readonly en: readonly [x: number, z: number];
  readonly mide: readonly [ancho: number, fondo: number];
}

/** Reparte un renglón de izquierda a derecha, desde `x`. */
function fila<const Anchos extends readonly number[]>(
  x: number,
  z: number,
  fondo: number,
  hueco: number,
  anchos: Anchos,
): { readonly [Lugar in keyof Anchos]: Sitio };
function fila(
  x: number,
  z: number,
  fondo: number,
  hueco: number,
  anchos: readonly number[],
): readonly Sitio[] {
  let desde = x;
  return anchos.map((ancho) => {
    const sitio: Sitio = { en: [desde + ancho / 2, z], mide: [ancho, fondo] };
    desde += ancho + hueco;
    return sitio;
  });
}

interface Pieza extends Sitio {
  readonly pieza: string;
  /** Cuánto sube al abrir el dibujo, y cuándo. */
  readonly sube: number;
  readonly turno: number;
}

const IZQUIERDA = -34;
const [PREDICTOR, TLB_DE_CODIGO] = fila(IZQUIERDA, -25, 7, 1.5, [30, 16.5]);
const [CODIGO, BYTES, DECODIFICADOR] = fila(IZQUIERDA, -16.5, 7, 1.5, [22, 8, 15]);
const [TRADUCIDAS, COLA, DESPACHO] = fila(IZQUIERDA, -8, 7, 1.5, [24, 9, 12]);
const [NOMBRADOS, BUFER, RETIRO] = fila(IZQUIERDA, 1, 8, 1.5, [9, 32.5, 3.5]);
const [EN_ESPERA, REGISTROS, BANDERAS] = fila(IZQUIERDA, 10, 7, 1.5, [22, 17, 6]);

const PIEZAS = {
  predictor: { pieza: 'predictor', ...PREDICTOR, sube: 3, turno: 0.04 },
  tlbDeCodigo: { pieza: 'itlb', ...TLB_DE_CODIGO, sube: 3.4, turno: 0.08 },
  instrucciones: { pieza: 'cache-de-instrucciones', ...CODIGO, sube: 3, turno: 0.12 },
  bytes: { pieza: 'cola-de-bytes', ...BYTES, sube: 3.4, turno: 0.15 },
  decodificador: { pieza: 'decodificador', ...DECODIFICADOR, sube: 3.8, turno: 0.18 },
  operaciones: { pieza: 'cache-de-operaciones', ...TRADUCIDAS, sube: 3, turno: 0.22 },
  cola: { pieza: 'cola-de-operaciones', ...COLA, sube: 3.4, turno: 0.25 },
  despacho: { pieza: 'despacho', ...DESPACHO, sube: 3.8, turno: 0.28 },
  renombrado: { pieza: 'renombrado', ...NOMBRADOS, sube: 3, turno: 0.35 },
  bufer: { pieza: 'bufer', ...BUFER, sube: 3.6, turno: 0.4 },
  retiro: { pieza: 'retiro', ...RETIRO, sube: 4.6, turno: 0.44 },
  planificadores: { pieza: 'planificadores', ...EN_ESPERA, sube: 3, turno: 0.5 },
  registros: { pieza: 'registros', ...REGISTROS, sube: 3.6, turno: 0.54 },
  banderas: { pieza: 'banderas', ...BANDERAS, sube: 4.2, turno: 0.57 },
  unidades: { pieza: 'unidades', en: [-10, 18.5], mide: [48, 7], sube: 2, turno: 0.6 },
  vectores: { pieza: 'coma-flotante', en: [-10, 27], mide: [48, 7], sube: 3, turno: 0.7 },
  memoria: { pieza: 'memoria', en: [25, 4.75], mide: [18, 32.5], sube: 3, turno: 0.78 },
  datos: { pieza: 'cache-de-datos', en: [25, 26.5], mide: [18, 8], sube: 4, turno: 0.9 },
  l2: { pieza: 'l2', en: [25, -20.75], mide: [18, 15.5], sube: 4, turno: 0.95 },
} as const satisfies Record<string, Pieza>;

/** Lo que hay dentro de una pieza sube con ella y un poco más, para que se vea que son dos cosas. */
const DESPEGA = 1.4;
const dentroDe = ({ sube, turno }: Pieza, pieza: string, sitio: Sitio, puesto: number): Pieza => ({
  pieza,
  ...sitio,
  sube: sube + DESPEGA,
  turno: turno + 0.02 + 0.003 * puesto,
});

/** `alto` es sobre qué se apoya: la mesa, o la bandeja de la pieza en la que está. */
const bandeja = (
  { pieza, en: [x, z], mide: [ancho, fondo], sube, turno }: Pieza,
  tono: number,
  alto = SUELO,
): Solido => ({
  id: `bandeja-${pieza}`,
  pieza,
  forma: 'caja',
  en: [x, alto, z],
  mide: [ancho, BANDEJA, fondo],
  material: 'silicio',
  tono,
  aparte: [0, sube, 0],
  turno,
});

interface Fichas {
  readonly cuantas: readonly [columnas: number, filas: number];
  readonly alto: number;
  readonly material: Solido['material'];
  readonly tono?: number;
  /** De qué pieza son, si no son de la misma que su bandeja. */
  readonly de?: string;
  /** Sobre qué se apoyan. */
  readonly base?: number;
}

/** Una bandeja llena de fichas iguales, repartidas por toda su superficie. */
function fichas(
  id: string,
  { pieza, en: [x, z], mide: [ancho, fondo], sube, turno }: Pieza,
  { cuantas: [columnas, filas], alto, material, tono = 0, de = pieza, base = ENCIMA }: Fichas,
): Solido {
  const margen = Math.min(0.8, ancho / 6, fondo / 6);
  const paso: V3 = [(ancho - margen) / columnas, 0, (fondo - margen) / filas];
  return {
    id,
    pieza: de,
    forma: 'caja',
    en: [x - (paso[0] * (columnas - 1)) / 2, base, z - (paso[2] * (filas - 1)) / 2],
    mide: [paso[0] * 0.72, alto, paso[2] * 0.72],
    material,
    tono,
    copias: { cuantas: [columnas, 1, filas], paso },
    aparte: [0, sube + 0.8, 0],
    turno: turno + 0.01,
  };
}

/** Una pieza de dentro que no tiene cantidad que enseñar: un bloque con algo escrito, o liso. */
const bloque = (
  { pieza, en: [x, z], mide: [ancho, fondo], sube, turno }: Pieza,
  tono: number,
  texto?: string,
): Solido => ({
  id: `bloque-${pieza}`,
  pieza,
  forma: 'caja',
  en: [x, ENCIMA, z],
  mide: [ancho, 0.8, fondo],
  material: 'silicio',
  tono,
  aparte: [0, sube, 0],
  turno,
  ...(texto !== undefined && { impresos: impreso(texto, 1.3) }),
});

// — La entrada ——————————————————————————————————————————————————————————————————————————————

const [SIGUIENTE, DESTINOS, RETORNOS, INDIRECTOS, CONDICIONAL, VENTANAS] = fila(
  IZQUIERDA + 0.5,
  -25,
  6,
  0.4,
  [3.6, 10, 2.6, 3.2, 4.2, 3.4],
);
const [DESTINOS_L1, DESTINOS_L2] = fila(DESTINOS.en[0] - 4.7, -25, 5.2, 0.4, [3.4, 5.6]);
const [CODIGO_L1, CODIGO_L2] = fila(TLB_DE_CODIGO.en[0] - 7.75, -25, 6, 0.5, [6, 9]);
const enElPredictor = (pieza: string, sitio: Sitio, puesto: number) =>
  dentroDe(PIEZAS.predictor, pieza, sitio, puesto);
const DESTINO = enElPredictor('btb', DESTINOS, 1);

const ENTRADA: readonly Solido[] = [
  bandeja(PIEZAS.predictor, 0.4),
  bloque(enElPredictor('siguiente-direccion', SIGUIENTE, 0), 0.7, '+64'),
  bandeja(DESTINO, 0.1, ENCIMA),
  fichas('destinos-cercanos', dentroDe(DESTINO, 'btb-l1', DESTINOS_L1, 1), {
    cuantas: [6, 8],
    alto: 0.4,
    material: 'cobre',
    base: ENCIMA + BANDEJA,
  }),
  fichas('destinos-lejanos', dentroDe(DESTINO, 'btb-l2', DESTINOS_L2, 2), {
    cuantas: [15, 16],
    alto: 0.25,
    material: 'cobre',
    tono: -0.3,
    base: ENCIMA + BANDEJA,
  }),
  fichas('retornos', enElPredictor('pila-de-retornos', RETORNOS, 3), {
    cuantas: [2, 16],
    alto: 0.5,
    material: 'papel',
  }),
  fichas('indirectos', enElPredictor('saltos-indirectos', INDIRECTOS, 4), {
    cuantas: [6, 12],
    alto: 0.25,
    material: 'cobre',
    tono: 0.3,
  }),
  fichas('historia', enElPredictor('direccion-condicional', CONDICIONAL, 5), {
    cuantas: [8, 12],
    alto: 0.25,
    material: 'carton',
  }),
  fichas('ventanas-abiertas', enElPredictor('ventanas', VENTANAS, 6), {
    cuantas: [6, 16],
    alto: 0.4,
    material: 'papel',
    tono: -0.2,
  }),
  bandeja(PIEZAS.tlbDeCodigo, 0.2),
  fichas('paginas-de-codigo', dentroDe(PIEZAS.tlbDeCodigo, 'itlb-l1', CODIGO_L1, 0), {
    cuantas: [8, 8],
    alto: 0.4,
    material: 'carton',
  }),
  fichas('conjuntos-de-codigo', dentroDe(PIEZAS.tlbDeCodigo, 'itlb-l2', CODIGO_L2, 1), {
    cuantas: [16, 4],
    alto: 0.4,
    material: 'carton',
    tono: -0.3,
  }),
  bandeja(PIEZAS.instrucciones, 0.1),
  fichas('lineas-de-instrucciones', PIEZAS.instrucciones, { cuantas: [64, 8], alto: 0.5, material: 'papel' }),
  bandeja(PIEZAS.bytes, 0.4),
  fichas('bytes-en-cola', PIEZAS.bytes, { cuantas: [2, 12], alto: 0.4, material: 'papel', tono: 0.2 }),
  bandeja(PIEZAS.decodificador, 0.4),
  fichas('ranuras', PIEZAS.decodificador, {
    cuantas: [4, 1],
    alto: 1,
    material: 'silicio',
    tono: 0.7,
    de: 'ranura',
  }),
  bandeja(PIEZAS.operaciones, 0.1),
  fichas('operaciones-guardadas', PIEZAS.operaciones, {
    cuantas: [64, 12],
    alto: 0.4,
    material: 'papel',
    tono: -0.2,
    de: 'entrada-de-operaciones',
  }),
  bandeja(PIEZAS.cola, 0.4),
  // Lisa: la guía no dice cuántas macro ops caben.
  {
    ...bloque(dentroDe(PIEZAS.cola, 'cola-de-operaciones', { en: COLA.en, mide: [7.6, 5.6] }, 0), 0.3),
    id: 'en-cola',
  },
  bandeja(PIEZAS.despacho, 0.4),
  fichas('carriles', PIEZAS.despacho, { cuantas: [6, 1], alto: 0.3, material: 'cobre' }),
];

// — Renombrado, búfer y registros ———————————————————————————————————————————————————————————

const CENTRO: readonly Solido[] = [
  bandeja(PIEZAS.renombrado, 0.4),
  fichas('nombres', PIEZAS.renombrado, { cuantas: [2, 8], alto: 0.4, material: 'papel', tono: 0.2 }),
  bandeja(PIEZAS.bufer, 0.1),
  bandeja(PIEZAS.retiro, 0.5),
  fichas('se-retiran', PIEZAS.retiro, { cuantas: [1, 8], alto: 0.3, material: 'cobre' }),
  bandeja(PIEZAS.planificadores, 0.4),
  fichas('en-espera', PIEZAS.planificadores, { cuantas: [24, 4], alto: 0.5, material: 'papel', tono: -0.1 }),
  bandeja(PIEZAS.registros, 0.1),
  fichas('registros-fisicos', PIEZAS.registros, {
    cuantas: [28, 8],
    alto: 0.4,
    material: 'carton',
    de: 'registro-fisico',
  }),
  bandeja(PIEZAS.banderas, 0.2),
  fichas('banderas-libres', PIEZAS.banderas, { cuantas: [9, 12], alto: 0.3, material: 'carton', tono: 0.3 }),
];

// — Las unidades de enteros —————————————————————————————————————————————————————————————————

const DELANTE = PIEZAS.unidades.en[1];
const [U0, U1, U2, U3, U4, U5, U6, U7] = fila(
  IZQUIERDA + 0.8,
  DELANTE,
  5.6,
  0.8,
  [5.1, 5.1, 5.1, 5.1, 5.1, 5.1, 5.1, 5.1],
);
const UNIDADES = [
  { id: 'alu-0', pieza: 'alu-0', sitio: U0, hace: ['+', 'jnz'], ademas: { pieza: 'divisor', texto: '÷' } },
  { id: 'alu-1', pieza: 'alu-1', sitio: U1, hace: ['+'], ademas: { pieza: 'multiplicador', texto: '×' } },
  { id: 'alu-2', pieza: 'alu-2-y-3', sitio: U2, hace: ['+'], ademas: null },
  { id: 'alu-3', pieza: 'alu-2-y-3', sitio: U3, hace: ['+'], ademas: null },
  { id: 'saltos', pieza: 'saltos', sitio: U4, hace: ['jnz'], ademas: null },
  { id: 'direccion-0', pieza: 'direcciones', sitio: U5, hace: ['[ ]'], ademas: null },
  { id: 'direccion-1', pieza: 'direcciones', sitio: U6, hace: ['[ ]'], ademas: null },
  { id: 'direccion-2', pieza: 'direcciones', sitio: U7, hace: ['[ ]'], ademas: null },
] as const;
/** El fondo de lo que solo tiene una de las cuatro ALU, que va detrás de lo que hacen todas. */
const ADEMAS = 2;

const TRABAJO: readonly Solido[] = [
  bandeja(PIEZAS.unidades, 0.1),
  ...UNIDADES.flatMap(({ id, pieza, sitio, hace, ademas }, lugar): readonly Solido[] => {
    const [x, z] = sitio.en;
    const [ancho, fondo] = sitio.mide;
    const quita = ademas === null ? 0 : ADEMAS;
    const comun = { forma: 'caja', material: 'silicio' } as const;
    const suya: Solido = {
      ...comun,
      id,
      pieza,
      en: [x, ENCIMA, z + quita / 2],
      mide: [ancho, 1.2, fondo - quita],
      tono: 0.6,
      aparte: [0, 3.4 + 0.25 * lugar, 0],
      turno: 0.62 + 0.005 * lugar,
      impresos: hace.map((texto, linea) => ({
        texto,
        en: [(linea - (hace.length - 1) / 2) * 2.2, 0],
        cuerpo: 1.4,
        letra: 'codigo',
      })),
    };
    if (ademas === null) return [suya];
    return [
      suya,
      {
        ...comun,
        id: ademas.pieza,
        pieza: ademas.pieza,
        en: [x, ENCIMA, z - (fondo - ADEMAS) / 2 - 0.1],
        mide: [ancho, 1.6, ADEMAS - 0.2],
        tono: 0.85,
        aparte: [0, 5 + 0.25 * lugar, 0],
        turno: 0.67 + 0.005 * lugar,
        impresos: impreso(ademas.texto, 1.4),
      },
    ];
  }),
];

// — Coma flotante y vectores ————————————————————————————————————————————————————————————————

const [V_NOMBRES, V_COLA, V_ESPERA, V_REGISTROS, V_TUBOS] = fila(
  IZQUIERDA + 0.5,
  PIEZAS.vectores.en[1],
  6,
  0.8,
  [6, 8.6, 10, 10, 9.2],
);
const enVectores = (pieza: string, sitio: Sitio, puesto: number) =>
  dentroDe(PIEZAS.vectores, pieza, sitio, puesto);
const TUBOS = enVectores('tubos-vectoriales', V_TUBOS, 4);
const PAREJAS = fila(V_TUBOS.en[0] - 4.4, V_TUBOS.en[1], 5.2, 0.4, [2.7, 2.7, 2.7]);
const parejaDe = (pieza: string, sitio: Sitio, puesto: number, tono: number): Solido =>
  fichas(`tubos-de-${pieza}`, dentroDe(TUBOS, pieza, sitio, puesto), {
    cuantas: [2, 1],
    alto: 1.2,
    material: 'silicio',
    tono,
    base: ENCIMA + BANDEJA,
  });

const VECTORES: readonly Solido[] = [
  bandeja(PIEZAS.vectores, 0.1),
  fichas('nombres-de-vectores', enVectores('renombrado-vectorial', V_NOMBRES, 0), {
    cuantas: [2, 8],
    alto: 0.4,
    material: 'papel',
    tono: 0.2,
  }),
  fichas('sin-planificar', enVectores('cola-sin-planificar', V_COLA, 1), {
    cuantas: [8, 8],
    alto: 0.4,
    material: 'papel',
    tono: -0.3,
  }),
  fichas('vectores-en-espera', enVectores('planificador-vectorial', V_ESPERA, 2), {
    cuantas: [16, 4],
    alto: 0.5,
    material: 'papel',
    tono: -0.1,
  }),
  fichas('registros-anchos', enVectores('registros-vectoriales', V_REGISTROS, 3), {
    cuantas: [16, 12],
    alto: 0.4,
    material: 'carton',
  }),
  bandeja(TUBOS, 0.4, ENCIMA),
  parejaDe('tubo-multiplicar', PAREJAS[0], 0, 0.8),
  parejaDe('tubo-sumar', PAREJAS[1], 1, 0.6),
  parejaDe('tubo-mover', PAREJAS[2], 2, 0.4),
];

// — Lo que toca la memoria ——————————————————————————————————————————————————————————————————

const COLUMNA = 16.5;
const [JUNTAS, PEDIDAS] = fila(COLUMNA, -9, 3.6, 0.5, [6, 10.5]);
const [ADIVINA, RECORRE] = fila(COLUMNA, -4.6, 4, 0.5, [6, 10.5]);
const [CAMINANTES, DIRECTORIOS] = fila(COLUMNA + 6.9, -4.6, 3.4, 0.4, [4.6, 4.7]);
const [DATOS_L1, DATOS_L2] = fila(COLUMNA + 0.4, 1.5, 6, 0.5, [6, 9.7]);
const enMemoria = (pieza: string, sitio: Sitio, puesto: number) =>
  dentroDe(PIEZAS.memoria, pieza, sitio, puesto);
const TLB_DE_DATOS = enMemoria('dtlb', { en: [25, 1.5], mide: [17, 7] }, 4);
const RECORREDOR = enMemoria('recorredor', RECORRE, 3);

const MEMORIA: readonly Solido[] = [
  bandeja(PIEZAS.memoria, 0.1),
  fichas('lineas-que-se-juntan', enMemoria('combinacion', JUNTAS, 0), {
    cuantas: [8, 1],
    alto: 0.5,
    material: 'papel',
    tono: 0.2,
  }),
  fichas('lineas-pedidas', enMemoria('fallos-en-curso', PEDIDAS, 1), {
    cuantas: [12, 2],
    alto: 0.5,
    material: 'papel',
    tono: -0.2,
  }),
  // Las tres clases de la L1 y las dos de la L2.
  fichas('precargas', enMemoria('precarga', ADIVINA, 2), {
    cuantas: [5, 1],
    alto: 0.7,
    material: 'silicio',
    tono: 0.7,
  }),
  bandeja(RECORREDOR, 0.3, ENCIMA),
  fichas(
    'caminantes',
    { ...RECORREDOR, ...CAMINANTES },
    {
      cuantas: [3, 2],
      alto: 0.7,
      material: 'silicio',
      tono: 0.7,
      base: ENCIMA + BANDEJA,
    },
  ),
  fichas('directorios', dentroDe(RECORREDOR, 'cache-de-directorios', DIRECTORIOS, 1), {
    cuantas: [8, 8],
    alto: 0.4,
    material: 'carton',
    base: ENCIMA + BANDEJA,
  }),
  bandeja(TLB_DE_DATOS, 0.3, ENCIMA),
  fichas('paginas-de-datos', dentroDe(TLB_DE_DATOS, 'dtlb-l1', DATOS_L1, 0), {
    cuantas: [8, 9],
    alto: 0.4,
    material: 'carton',
    base: ENCIMA + BANDEJA,
  }),
  fichas('conjuntos-de-datos', dentroDe(TLB_DE_DATOS, 'dtlb-l2', DATOS_L2, 1), {
    cuantas: [16, 8],
    alto: 0.4,
    material: 'carton',
    tono: -0.3,
    base: ENCIMA + BANDEJA,
  }),
  fichas('escrituras', enMemoria('cola-de-escrituras', { en: [25, 9], mide: [17, 5] }, 5), {
    cuantas: [16, 4],
    alto: 0.4,
    material: 'papel',
    tono: -0.4,
  }),
  fichas('lecturas', enMemoria('cola-de-lecturas', { en: [25, 16.4], mide: [17, 8] }, 6), {
    cuantas: [17, 8],
    alto: 0.4,
    material: 'papel',
  }),
  bandeja(PIEZAS.datos, 0.1),
  fichas('lineas-de-datos', PIEZAS.datos, { cuantas: [64, 8], alto: 0.5, material: 'papel', tono: 0.1 }),
  bandeja(PIEZAS.l2, 0.1),
  fichas('vias-de-la-l2', PIEZAS.l2, { cuantas: [1, 8], alto: 0.6, material: 'papel', tono: -0.1 }),
];

const QUIETOS: readonly Solido[] = [
  {
    id: 'dado',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [71, SUELO, 65],
    material: 'silicio',
    tono: -0.35,
    turno: 0,
  },
  {
    id: 'orden-del-programa',
    pieza: 'frente',
    forma: 'caja',
    en: [-10, SUELO, -30.4],
    mide: [48, 0.15, 1.4],
    material: 'cobre',
    aparte: [0, 1.5, 0],
    turno: 0.02,
  },
  ...ENTRADA,
  ...CENTRO,
  ...TRABAJO,
  ...VECTORES,
  ...MEMORIA,
];

const centro = (solido: Caja): readonly [x: number, z: number] => {
  const [[izquierda, derecha], [fondo, frente]] = [tramo(solido, 0), tramo(solido, 2)];
  return [(izquierda + derecha) / 2, (fondo + frente) / 2];
};

const A_LA_ENTRADA = [-28, -30.4] as const;

/** Dónde se posa la pastilla en cada pieza. En las que se dibujan con varias cosas, sobre la última. */
const PARADAS: ReadonlyMap<string, readonly [x: number, z: number]> = new Map([
  ...QUIETOS.flatMap((solido) =>
    solido.pieza === undefined || !('mide' in solido) ? [] : [[solido.pieza, centro(solido)] as const],
  ),
  ['frente', A_LA_ENTRADA],
  // De las dos ALU sencillas, la primera.
  ['alu-2-y-3', U2.en],
]);

const NOMBRES = {
  'una-suma': 'add rax, rsi',
  'una-lectura-que-falla': 'mov rax, [rdi]',
  'un-salto-mal-predicho': 'jnz',
  'un-bucle': 'add rax, rsi',
  'una-lectura-de-la-l2': 'mov rax, [rbx + 8]',
  'una-escritura': 'mov [rbx], rax',
} as const;

const pasosDe = (recorrido: Estado['recorrido']) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];

/** Los pasos en los que la instrucción ya no se mueve, aunque lo demás siga. */
const LECTURA = { falta: 2, adelantan: 3, terminan: 4, lleno: 5 } as const;
const SALTO = { entran: 1, resuelto: 2, tirado: 3 } as const;

/**
 * Dónde está la instrucción cuando no está en la pieza de la que habla el paso. Una lectura espera en su cola hasta
 * que se la busca en la caché, y allí hasta que llega el dato. Una vuelta del bucle espera, ya traducida, en la caché
 * de operaciones.
 */
const SE_QUEDA: Partial<Readonly<Record<Estado['recorrido'], Readonly<Record<number, string>>>>> = {
  'una-lectura-que-falla': { 3: 'cache-de-datos', 4: 'cache-de-datos', 5: 'cache-de-datos' },
  'un-salto-mal-predicho': { 3: 'saltos', 4: 'saltos' },
  'un-bucle': { 2: 'cache-de-operaciones', 3: 'cache-de-operaciones' },
  'una-lectura-de-la-l2': {
    2: 'cola-de-lecturas',
    3: 'cola-de-lecturas',
    5: 'cache-de-datos',
    6: 'cache-de-datos',
  },
  'una-escritura': { 1: 'cola-de-escrituras' },
};

/** En qué pieza está la instrucción que se sigue. A la entrada, mientras no empieza el recorrido. */
export function dondeEsta({ recorrido, paso }: Estado): string {
  if (paso === null) return 'frente';
  return SE_QUEDA[recorrido]?.[paso] ?? pasosDe(recorrido)[paso]?.pieza ?? 'frente';
}

type Caja = Extract<Solido, { mide: V3 }>;

/** Lo que ocupa a lo largo de un eje, de la primera copia a la última. */
function tramo({ en, mide, copias }: Caja, eje: 0 | 2): readonly [desde: number, hasta: number] {
  const desde = en[eje] - mide[eje] / 2;
  return [desde, desde + mide[eje] + ((copias?.cuantas[eje] ?? 1) - 1) * (copias?.paso[eje] ?? 0)];
}

const estaDebajo = (de: Caja, otra: Caja): boolean =>
  ([0, 2] as const).every((eje) => {
    const [[a, b], [c, d]] = [tramo(de, eje), tramo(otra, eje)];
    return a < d && c < b;
  });

const POSE: Pose = { mira: [0, 0, 1], distancia: 170, grados: -14, altura: 50 };
const [, ALTURA_DEL_OJO, FONDO_DEL_OJO] = camaraDe(POSE, { ancho: 1, alto: 1 }).ojo;
/** Se mira un poco desde la izquierda: también tapa lo que empieza algo más allá. */
const AL_SESGO = 2;

/**
 * A qué altura tiene que estar una ficha para que `otra` no la toque ni la tape: encima de ella si la tiene debajo, y
 * si la tiene delante, donde la línea que va al ojo le pasa por encima.
 */
function altoParaVerse(ficha: Caja, otra: Caja): number {
  const techo = otra.en[1] + otra.mide[1] + (otra.aparte?.[1] ?? 0);
  if (estaDebajo(ficha, otra)) return techo;
  const [[izquierda, derecha], [desde, hasta]] = [tramo(ficha, 0), tramo(otra, 0)];
  const lejos = tramo(otra, 2)[0] - ficha.en[2];
  if (lejos < 0 || desde > derecha + AL_SESGO || hasta < izquierda - AL_SESGO) return 0;
  const parte = lejos / (FONDO_DEL_OJO - ficha.en[2]);
  return (techo - ALTURA_DEL_OJO * parte) / (1 - parte);
}

/**
 * La levanta lo bastante para que se lea con el dibujo abierto, y a la vez que lo primero que se mueve. Si no, las
 * piezas la alcanzan y se queda dentro.
 */
function porEncima(ficha: Caja, quietos: readonly Solido[]): Solido {
  const estorban = quietos
    .filter((otra) => 'mide' in otra)
    .map((otra) => ({ otra, alto: altoParaVerse(ficha, otra) }))
    .filter(({ otra, alto }) => alto > ficha.en[1] || estaDebajo(ficha, otra));
  const turnos = estorban.flatMap(({ otra: { aparte, turno } }) =>
    aparte === undefined ? [] : [turno ?? 0],
  );
  return {
    ...ficha,
    aparte: [0, Math.max(ENCIMA, ...estorban.map(({ alto }) => alto)) + 1 - ficha.en[1], 0],
    turno: Math.min(0.5, ...turnos),
  };
}

/** Donde se posa la pastilla. En el búfer, sobre su propia entrada. */
function paradaDe(estado: Estado, pieza: string): readonly [x: number, z: number] {
  const { suya } = ocupacion(estado);
  const { en, copias } = CASILLAS;
  if (pieza !== PIEZAS.bufer.pieza || suya === null || copias === undefined)
    return PARADAS.get(pieza) ?? A_LA_ENTRADA;
  const [columna, fila] = casillaDe(suya);
  return [en[0] + columna * copias.paso[0], en[2] + fila * copias.paso[2]];
}

function pastilla(estado: Estado): Caja {
  const pieza = dondeEsta(estado);
  const [x, z] = paradaDe(estado, pieza);
  const texto = NOMBRES[estado.recorrido];
  return {
    id: 'instruccion',
    pieza,
    forma: 'caja',
    en: [x, ENCIMA + 2.4, z],
    mide: [texto.length * 0.88 + 1.4, 0.5, 2.4],
    material: 'dato',
    luz: 1,
    impresos: impreso(texto, 1.4),
  };
}

const otra = (texto: string, pieza: string, [x, z]: readonly [x: number, z: number]): Caja => ({
  id: `otra-${texto}`,
  pieza,
  forma: 'caja',
  en: [x, ENCIMA + 2.1, z],
  mide: [texto.length * 0.8 + 1.2, 0.4, 2.1],
  material: 'papel',
  tono: 0.3,
  impresos: impreso(texto, 1.25),
});

/**
 * Las que acompañan a la que se sigue. Mientras una lectura falla, las que no necesitan el dato salen de las colas, se
 * hacen y se quedan en el búfer sin poder retirarse. Detrás de una escritura, una lectura pide lo que ella lleva.
 */
function lasDemas({ recorrido, paso }: Estado): readonly Caja[] {
  const ahora = paso ?? 0;
  if (recorrido === 'una-escritura') {
    const texto = 'mov rcx, [rbx]';
    return ahora < 3
      ? [otra(texto, 'cola-de-lecturas', PARADAS.get('cola-de-lecturas') ?? A_LA_ENTRADA)]
      : [];
  }
  if (recorrido !== 'una-lectura-que-falla') return [];
  return (
    [
      { texto: 'imul', pieza: 'alu-1', sitio: U1 },
      { texto: 'add', pieza: 'alu-2-y-3', sitio: U2 },
      { texto: 'cmp', pieza: 'alu-2-y-3', sitio: U3 },
    ] as const
  ).map(({ texto, pieza, sitio }, lugar): Caja => {
    const { bufer, planificadores } = PIEZAS;
    if (ahora >= LECTURA.terminan)
      return otra(texto, bufer.pieza, [bufer.en[0] + 9 - 6 * lugar, bufer.en[1]]);
    if (ahora >= LECTURA.adelantan) return otra(texto, pieza, sitio.en);
    return otra(texto, planificadores.pieza, [planificadores.en[0] + 6 * (lugar - 1), planificadores.en[1]]);
  });
}

const ENTRADAS = { columnas: 40, filas: 8 } as const;
const CASILLAS = fichas('entradas', PIEZAS.bufer, {
  cuantas: [ENTRADAS.columnas, ENTRADAS.filas],
  alto: 0.6,
  material: 'papel',
});

/** El sitio de una entrada. La más antigua está a la derecha, junto al retiro. */
const casillaDe = (cual: number): readonly [columna: number, fila: number] => [
  ENTRADAS.columnas - 1 - Math.floor(cual / ENTRADAS.filas),
  cual % ENTRADAS.filas,
];

interface Ocupacion {
  /** Cuántas entradas hay ocupadas, contando desde la más antigua. */
  readonly hasta: number;
  /** El sitio de la instrucción que se sigue, si ya ha entrado. */
  readonly suya: number | null;
  /** Desde dónde sobran, porque son de la rama que no era. */
  readonly sobran?: number;
}

/**
 * Lo lleno que está el búfer. Las cantidades son un ejemplo, menos las 320 del final de la lectura. La más antigua
 * está a la derecha, junto al retiro, y cada columna son las ocho que pueden retirarse a la vez.
 */
function ocupacion({ recorrido, paso }: Estado): Ocupacion {
  const ahora = paso ?? -1;
  switch (recorrido) {
    case 'una-lectura-que-falla':
      return { hasta: [8, 24, 48, 120, 240, 320][ahora] ?? 0, suya: ahora < 0 ? null : 0 };
    case 'un-salto-mal-predicho':
      if (ahora < SALTO.entran) return { hasta: 40, suya: null };
      return ahora < SALTO.tirado ? { hasta: 110, suya: 40, sobran: 41 } : { hasta: 41, suya: 40 };
    case 'una-suma': {
      const pasos = pasosDe(recorrido);
      if (ahora < pasos.findIndex(({ pieza }) => pieza === 'bufer')) return { hasta: 160, suya: null };
      return ahora === pasos.length - 1 ? { hasta: 160, suya: 3 } : { hasta: 161, suya: 160 };
    }
    case 'un-bucle':
      // A seis por ciclo se llena más deprisa de lo que se llenaba a cuatro.
      return { hasta: [8, 12, 16, 20, 40, 64, 96][ahora] ?? 0, suya: null };
    case 'una-lectura-de-la-l2':
      return { hasta: [16, 24, 32, 40, 48, 64, 128, 136, 136][ahora] ?? 8, suya: ahora < 0 ? null : 0 };
    case 'una-escritura':
      return {
        hasta: [32, 40, 48, 48, 40][ahora] ?? 24,
        suya: [3, 3, 3, 0][ahora] ?? null,
      };
  }
}

/** Las 320 entradas, cada una con su luz. */
function entradas(estado: Estado): Solido {
  const { hasta, suya, sobran = hasta } = ocupacion(estado);
  const { columnas, filas } = ENTRADAS;
  const luces = new Uint8Array(columnas * filas);
  for (let cual = 0; cual < hasta; cual++) {
    const [columna, fila] = casillaDe(cual);
    luces[fila * columnas + columna] = cual === suya ? 255 : cual >= sobran ? 170 : 70;
  }
  const recorridos = lamina.recorridos.findIndex(({ id }) => id === estado.recorrido);
  return {
    ...CASILLAS,
    copias: {
      cuantas: [columnas, 1, filas],
      paso: CASILLAS.copias?.paso ?? [0, 0, 0],
      luces,
      edicion: 20 * recorridos + (estado.paso ?? -1) + 2,
    },
  };
}

const PADRES = new Map(lamina.piezas.map(({ id, padre }) => [id, padre]));

/** Entera en la pieza de la que se habla y en lo que lleva dentro, y un rastro en las que ya se han recorrido. */
function luces({ recorrido, paso }: Estado): (pieza: string) => number | undefined {
  const recorridas = paso === null ? [] : pasosDe(recorrido).slice(0, paso + 1);
  const suyas = new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.7 : 0.15]));
  return (pieza) => {
    for (let una: string | null = pieza; una !== null; una = PADRES.get(una) ?? null) {
      const luz = suyas.get(una);
      if (luz !== undefined) return luz;
    }
    return undefined;
  };
}

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  const quietos = [...QUIETOS.map(conLuz), entradas(estado)];
  return {
    metros: 0.01,
    pose: POSE,
    solidos: [
      ...quietos,
      ...lasDemas(estado).map((una) => conLuz(porEncima(una, quietos))),
      porEncima(pastilla(estado), quietos),
    ],
  };
}
