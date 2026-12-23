/**
 * El programa `cuenta` puesto encima de una mesa.
 *
 * En el centro, la memoria tumbada: las direcciones bajas a la izquierda y las altas a la derecha, así que las pilas
 * crecen hacia la izquierda. Delante, dos procesadores de silicio con los registros de A y de B. Detrás, lo que
 * guarda el núcleo, de cartón y de papel porque son apuntes. Los números que hay en los registros viajan del contador
 * al procesador y vuelven, y cuando A deja el procesador son sus registros los que se mudan a su ficha.
 *
 * Una unidad es un centímetro de papel.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: string;
  /** Paso del recorrido en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'una-suma-perdida', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  ),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

const impreso = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): readonly Impreso[] => [
  { texto, en, cuerpo, letra: 'codigo' },
];

const MESA = 0.4;
const DELANTE = 13;
const DETRAS = -13;

/** Una pila es una bandeja vacía con unas fichas de pie en el extremo de arriba, una por cada llamada a medias. */
function pila(
  quien: string,
  x: number,
  ancho: number,
  llamadas: number,
  aparte: V3,
  turno: number,
): readonly Solido[] {
  const pieza = `memoria/pila-${quien}`;
  return [
    {
      id: `bandeja-${quien}`,
      pieza,
      forma: 'vaso',
      en: [x, MESA, 0],
      mide: [ancho, 0.9, 7],
      pared: 0.15,
      material: 'carton',
      tono: 0.2,
      aparte,
      turno,
    },
    {
      id: `llamadas-${quien}`,
      pieza,
      forma: 'caja',
      en: [x + ancho / 2 - 0.6 - (llamadas - 1) * 0.8, MESA + 0.15, 0],
      mide: [0.25, 2.4, 5.8],
      material: 'papel',
      copias: { cuantas: [llamadas, 1, 1], paso: [0.8, 0, 0] },
      aparte: [aparte[0], aparte[1] + 1.4, aparte[2]],
      turno: turno + 0.03,
    },
  ];
}

const CONTADOR: V3 = [-13.6, MESA + 0.7, 0];

const MEMORIA: readonly Solido[] = [
  {
    id: 'mesa',
    pieza: 'memoria',
    forma: 'caja',
    en: [0, 0, 0],
    mide: [44, MESA, 9],
    material: 'carton',
    turno: 0,
  },
  {
    id: 'instrucciones',
    pieza: 'memoria/instrucciones',
    forma: 'caja',
    en: [-18.8, MESA, 0],
    mide: [5, 0.3, 7],
    material: 'papel',
    aparte: [0, 2, 0],
    turno: 0.05,
    impresos: [...impreso('main', 0.9, [0, -2]), ...impreso('suma', 0.9, [0, 1])],
  },
  ...pila('b', -6, 9, 2, [0, 2, 0], 0.15),
  {
    id: 'guarda',
    pieza: 'memoria/guarda-a',
    forma: 'caja',
    en: [-0.8, MESA, 0],
    mide: [0.5, 3.4, 7.4],
    material: 'laca',
    aparte: [0, 5, 0],
    turno: 0.25,
  },
  ...pila('a', 4.4, 9, 2, [0, 2, 0], 0.2),
  {
    id: 'propio',
    pieza: 'memoria/propio-a',
    forma: 'caja',
    en: [10, MESA, 0],
    mide: [1.6, 1.4, 7],
    material: 'papel',
    tono: -0.4,
    aparte: [0, 5, 0],
    turno: 0.3,
  },
  ...pila('main', 16.8, 9, 3, [0, 2, 0], 0.35),
];

const PROCESADOR_1: V3 = [6, 0, DELANTE];
const PROCESADOR_2: V3 = [-8, 0, DELANTE];
const SILICIO = 0.6;

const PROCESADORES: readonly Solido[] = [
  {
    id: 'chip-1',
    pieza: 'procesador-1',
    forma: 'caja',
    en: PROCESADOR_1,
    mide: [12, SILICIO, 6],
    material: 'silicio',
    aparte: [0, 0, 3],
    turno: 0.4,
  },
  {
    id: 'chip-2',
    pieza: 'procesador-2',
    forma: 'caja',
    en: PROCESADOR_2,
    mide: [12, SILICIO, 6],
    material: 'silicio',
    tono: -0.2,
    aparte: [0, 0, 3],
    turno: 0.5,
  },
];

const CARPETAS = [
  { pieza: 'numero', texto: 'PID' },
  { pieza: 'tablas', texto: 'tablas' },
  { pieza: 'descriptores', texto: '0 1 2' },
  { pieza: 'manejadores', texto: 'señales' },
  { pieza: 'carpeta', texto: '/home' },
] as const;
const sitioDeLaCarpeta = (lugar: number): number => -17.4 + lugar * 4.2;

const COMUN: readonly Solido[] = [
  {
    id: 'comun',
    pieza: 'comun',
    forma: 'caja',
    en: [-9, 0, DETRAS],
    mide: [22, MESA, 7],
    material: 'carton',
    tono: -0.2,
    aparte: [0, 0, -3],
    turno: 0.6,
  },
  ...CARPETAS.map(({ pieza, texto }, lugar): Solido => ({
    id: `comun-${pieza}`,
    pieza: `comun/${pieza}`,
    forma: 'caja',
    en: [sitioDeLaCarpeta(lugar), MESA, DETRAS],
    mide: [3.6, 0.5, 5],
    material: 'papel',
    tono: lugar % 2 === 0 ? 0.2 : -0.1,
    aparte: [0, 2 + lugar * 0.8, -3],
    turno: 0.65 + lugar * 0.03,
    impresos: impreso(texto, 0.8),
  })),
  {
    id: 'hilo-de-las-tablas',
    pieza: 'comun/tablas',
    forma: 'hilo',
    en: [sitioDeLaCarpeta(1), MESA + 0.5, DETRAS + 2],
    hasta: [sitioDeLaCarpeta(1), MESA, -4.4],
    radio: 0.08,
    arco: 1.6,
    material: 'papel',
    aparte: [0, 2.8, -3],
    turno: 0.68,
  },
];

const FICHAS = [
  { quien: 'a', x: 7 },
  { quien: 'b', x: 12.6 },
  { quien: 'main', x: 18.2 },
] as const;
const SITIO_DE_LA_FICHA = { a: 7, main: 18.2 } as const;

const DE_CADA_HILO: readonly Solido[] = [
  {
    id: 'fichas',
    pieza: 'fichas',
    forma: 'caja',
    en: [12.6, 0, DETRAS],
    mide: [18, MESA, 7],
    material: 'carton',
    tono: -0.2,
    aparte: [0, 0, -3],
    turno: 0.82,
  },
  ...FICHAS.flatMap(({ quien, x }, lugar): readonly Solido[] => [
    {
      id: `ficha-${quien}`,
      pieza: `fichas/${quien}`,
      forma: 'caja',
      en: [x, MESA, DETRAS],
      mide: [5, 0.4, 5.6],
      material: 'papel',
      aparte: [0, 2, -3],
      turno: 0.85 + lugar * 0.03,
      impresos: impreso(quien === 'main' ? 'main' : quien.toUpperCase(), 0.9, [0, 2]),
    },
    {
      // Las tres llevan a lo común: es lo que las hace hilos de un proceso y no tres procesos.
      id: `hilo-de-la-ficha-${quien}`,
      pieza: 'fichas',
      forma: 'hilo',
      en: [x, MESA + 0.4, DETRAS - 1.5],
      hasta: [1.6, MESA, DETRAS - 1 + lugar],
      radio: 0.08,
      arco: 2 + lugar * 1.4,
      material: 'papel',
      tono: -0.3,
      aparte: [0, 2, -3],
      turno: 0.85 + lugar * 0.03,
    },
  ]),
];

const QUIETOS: readonly Solido[] = [...MEMORIA, ...PROCESADORES, ...COMUN, ...DE_CADA_HILO];

/** Lo que hay en cada sitio en cada paso de «Cómo se pierde una suma». `null`, si aún no se ha leído. */
const SUMA_PERDIDA = [
  { contador: 41, a: null, b: null },
  { contador: 41, a: 41, b: null },
  { contador: 41, a: 41, b: 41 },
  { contador: 42, a: 42, b: 41 },
  { contador: 42, a: 42, b: 42 },
  { contador: 42, a: 42, b: 42 },
] as const;
const EN_REPOSO = { contador: 41, a: 41, b: 41 } as const;

const valores = ({ recorrido, paso }: Estado): (typeof SUMA_PERDIDA)[number] | typeof EN_REPOSO =>
  (recorrido === 'una-suma-perdida' && paso !== null ? SUMA_PERDIDA[paso] : undefined) ?? EN_REPOSO;

const EAX_DE_A: V3 = [PROCESADOR_1[0] - 3.8, SILICIO, DELANTE];
const EAX_DE_B: V3 = [PROCESADOR_2[0] - 2.4, SILICIO, DELANTE];

/** Un registro, con lo que lleva escrito. */
const registro = (id: string, pieza: string, en: V3, texto: string, aparte: V3, turno: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: [3.2, 0.7, 2.6],
  material: 'silicio',
  tono: 0.5,
  aparte,
  turno,
  impresos: impreso(texto, 0.8),
});

/** El número que ha leído un hilo. Está encima del contador hasta que lo lee, y desde entonces en su registro. */
const leido = (id: string, pieza: string, registroEn: V3, valor: number | null, lado: number): Solido => ({
  id,
  pieza: valor === null ? 'memoria/contador' : pieza,
  forma: 'caja',
  en:
    valor === null
      ? [CONTADOR[0] + lado, CONTADOR[1], CONTADOR[2] + 1]
      : [registroEn[0], registroEn[1] + 0.7, registroEn[2] + 0.8],
  mide: [0.6, 0.35, 0.6],
  material: 'dato',
});

function loQueCambia(estado: Estado): readonly Solido[] {
  const { contador, a, b } = valores(estado);
  // En «Lo que se movería», A guarda los suyos en el primer paso y `main` carga los suyos en el segundo.
  const mudanza = estado.recorrido === 'si-a-deja-el-procesador' ? estado.paso : null;
  const aHaSalido = mudanza !== null;
  const mainHaEntrado = mudanza !== null && mudanza >= 1;
  const alto = MESA + 0.4;
  const deA = (lugar: number): V3 =>
    aHaSalido
      ? [SITIO_DE_LA_FICHA.a, alto + lugar * 0.75, DETRAS - 0.6]
      : [EAX_DE_A[0] + lugar * 3.8, SILICIO, DELANTE];
  const deMain: V3 = mainHaEntrado
    ? [PROCESADOR_1[0], SILICIO, DELANTE]
    : [SITIO_DE_LA_FICHA.main, alto, DETRAS - 0.6];
  const cimaDeA: V3 = [PROCESADOR_1[0], SILICIO + 0.7, DELANTE - 1];

  return [
    {
      id: 'contador',
      pieza: 'memoria/contador',
      forma: 'caja',
      en: [CONTADOR[0], MESA, CONTADOR[2]],
      mide: [3.4, 0.7, 3.4],
      material: 'papel',
      tono: 0.3,
      aparte: [0, 3, 0],
      turno: 0.1,
      impresos: impreso(String(contador), 1.3, [0, -0.6]),
    },
    registro('eax-a', 'procesador-1/eax', deA(0), a === null ? 'eax' : String(a), [-0.6, 2, 3], 0.43),
    registro('siguiente-a', 'procesador-1/siguiente', deA(1), 'rip', [0, 2.6, 3], 0.45),
    registro('pila-a', 'procesador-1/pila', deA(2), 'rsp', [0.6, 3.2, 3], 0.47),
    registro('eax-b', 'procesador-2/eax', EAX_DE_B, b === null ? 'eax' : String(b), [-0.6, 2, 3], 0.53),
    registro(
      'pila-b',
      'procesador-2/pila',
      [EAX_DE_B[0] + 4.8, SILICIO, DELANTE],
      'rsp',
      [0.6, 2.6, 3],
      0.55,
    ),
    registro('registros-de-main', 'fichas/main/registros', deMain, 'main', [0, 3.6, -3], 0.95),
    leido('leido-a', 'procesador-1/eax', deA(0), a, -0.9),
    leido('leido-b', 'procesador-2/eax', EAX_DE_B, b, 0.9),
    ...(aHaSalido
      ? []
      : [
          {
            id: 'hilo-siguiente',
            pieza: 'procesador-1/siguiente',
            forma: 'hilo',
            en: cimaDeA,
            hasta: [-17.4, MESA + 0.3, 1.4],
            radio: 0.08,
            arco: 5,
            material: 'papel',
            turno: 0.45,
          } satisfies Solido,
        ]),
    {
      // El mismo hilo cambia de pila cuando cambia quien ocupa el procesador.
      id: 'hilo-de-la-cima',
      pieza: mainHaEntrado ? 'fichas/main/registros' : 'procesador-1/pila',
      forma: 'hilo',
      en: aHaSalido && !mainHaEntrado ? [SITIO_DE_LA_FICHA.a, 3, DETRAS] : [9.8, SILICIO + 0.7, DELANTE - 1],
      hasta: mainHaEntrado ? [18.6, MESA + 2.5, 2] : [7.4, MESA + 2.5, 2],
      radio: 0.08,
      arco: 2,
      material: 'papel',
      turno: 0.47,
    },
    {
      id: 'hilo-de-la-cima-de-b',
      pieza: 'procesador-2/pila',
      forma: 'hilo',
      en: [EAX_DE_B[0] + 4.8, SILICIO + 0.7, DELANTE - 1],
      hasta: [-3, MESA + 2.5, 2],
      radio: 0.08,
      arco: 2,
      material: 'papel',
      turno: 0.55,
    },
  ];
}

/** Entera en la pieza de la que se habla, y un rastro en las que ya han salido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 1 : 0.25]));
}

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: cuanta };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 1, 0], distancia: 74, grados: -18, altura: 42 },
    solidos: [...QUIETOS, ...loQueCambia(estado)].map(conLuz),
  };
}
