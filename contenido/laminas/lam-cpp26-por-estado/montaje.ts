/**
 * Un fichero de cartón, que es N5050, con cinco bandejas de tarjetas. Detrás va el lenguaje y delante la biblioteca.
 * Cuanto más alta está una bandeja, más a mano queda lo que hay en ella: se puede usar hoy con los dos compiladores, con
 * uno, o con ninguno. En la mesa, delante del fichero, están las tres tarjetas de lo que no es C++26.
 *
 * En cada paso se levanta la tarjeta de la que se habla, y asoman un poco encendidas las que tienen que ver con ella. Las
 * de los pasos anteriores se quedan a medio sacar, así que al final del recorrido se ve todo lo que se ha ido cogiendo.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suma } from '#dominio/montaje/algebra.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  /** Las tarjetas de los pasos anteriores, a medio sacar. */
  readonly sacadas: readonly string[];
  /** La tarjeta de la que se habla. */
  readonly mira: string | null;
}

export const REPOSO: Estado = { sacadas: [], mira: null };

interface Tarjeta {
  readonly id: string;
  readonly renglones: readonly string[];
  readonly esCodigo?: true;
}

interface Bandeja {
  readonly id: string;
  /** Lo que lleva escrito delante, por renglones, y a qué tamaño. Con menos no se lee en la página. */
  readonly titulo: readonly string[];
  readonly cuerpo: number;
  /** El centro, y lo alta que está. */
  readonly en: readonly [x: number, alto: number, z: number];
  readonly columnas: number;
  readonly filas: number;
  readonly tarjetas: readonly Tarjeta[];
}

const TARJETA = { ancho: 7, alto: 3, hueco: 0.6 };
const MARGEN = 0.7;
const ROTULO = 1.9;
const BORDE = { grueso: 0.3, alto: 0.7 };
const SUELO = 0.6;

const BANDEJAS: readonly Bandeja[] = [
  {
    id: 'los-dos',
    titulo: ['Con los dos compiladores'],
    cuerpo: 1.5,
    en: [-16.7, 4.6, -5.5],
    columnas: 3,
    filas: 2,
    tarjetas: [
      { id: 'los-dos/guion', renglones: ['auto _ ='], esCodigo: true },
      { id: 'los-dos/en-un-if', renglones: ['if (auto', '[a, b] =)'], esCodigo: true },
      { id: 'los-dos/indice', renglones: ['cosas...[0]'], esCodigo: true },
      { id: 'los-dos/mensaje', renglones: ['static_assert', 'con cuentas'] },
      { id: 'los-dos/motivo', renglones: ['= delete', '("motivo")'], esCodigo: true },
      { id: 'los-dos/embed', renglones: ['#embed'], esCodigo: true },
    ],
  },
  {
    id: 'uno',
    titulo: ['Solo', 'Clang'],
    cuerpo: 1.6,
    en: [0, 3, -5.5],
    columnas: 1,
    filas: 2,
    tarjetas: [{ id: 'uno/repartir', renglones: ['auto', '[...partes]'], esCodigo: true }],
  },
  {
    id: 'ninguno',
    titulo: ['Con ninguno de los dos'],
    cuerpo: 1.5,
    en: [16.7, 1.4, -5.5],
    columnas: 3,
    filas: 2,
    tarjetas: [
      { id: 'ninguno/erroneo', renglones: ['leer algo', 'sin valor'] },
      { id: 'ninguno/contratos', renglones: ['contratos'] },
      { id: 'ninguno/excepciones', renglones: ['lanzar', 'al compilar'] },
      { id: 'ninguno/reflexion', renglones: ['reflexión'] },
      { id: 'ninguno/expansion', renglones: ['template for'], esCodigo: true },
    ],
  },
  {
    id: 'biblioteca',
    titulo: ['Biblioteca que hay'],
    cuerpo: 1.3,
    en: [-20.4, 4.6, 3.4],
    columnas: 2,
    filas: 1,
    tarjetas: [
      { id: 'biblioteca/to-string', renglones: ['to_string'], esCodigo: true },
      { id: 'biblioteca/tope', renglones: ['sumar', 'con tope'] },
    ],
  },
  {
    id: 'falta',
    titulo: ['Biblioteca que vendrá'],
    cuerpo: 1.3,
    en: [12.7, 1.4, 3.4],
    columnas: 4,
    filas: 1,
    tarjetas: [
      { id: 'falta/endurecida', renglones: ['biblioteca', 'endurecida'] },
      { id: 'falta/inplace', renglones: ['inplace_', 'vector'], esCodigo: true },
      { id: 'falta/emisores', renglones: ['emisores'] },
      { id: 'falta/meta', renglones: ['<meta>'], esCodigo: true },
    ],
  },
];

/** Lo que no está en N5050, suelto en la mesa. Cada tarjeta ha caído a su manera. */
const FUERA: readonly (Tarjeta & { readonly x: number; readonly z: number; readonly torcida: number })[] = [
  { id: 'no-esta/reubicar', renglones: ['reubicación', 'trivial'], x: 3.4, z: 13, torcida: 5 },
  { id: 'no-esta/virtuales', renglones: ['contratos', 'virtuales'], x: 12.6, z: 13.4, torcida: -4 },
  { id: 'no-esta/inyeccion', renglones: ['inyectar', 'código'], x: 21.8, z: 12.9, torcida: 3 },
];

type Puntos = readonly (readonly [x: number, z: number])[];

const anchoDe = (columnas: number): number =>
  columnas * TARJETA.ancho + (columnas - 1) * TARJETA.hueco + 2 * MARGEN;
const fondoDe = (filas: number): number =>
  filas * TARJETA.alto + (filas - 1) * TARJETA.hueco + 2 * MARGEN + ROTULO;

/** Una tarjeta de fichero, con la esquina de arriba cortada. */
const CONTORNO: Puntos = [
  [-TARJETA.ancho / 2, -TARJETA.alto / 2],
  [TARJETA.ancho / 2 - 0.8, -TARJETA.alto / 2],
  [TARJETA.ancho / 2, -TARJETA.alto / 2 + 0.8],
  [TARJETA.ancho / 2, TARJETA.alto / 2],
  [-TARJETA.ancho / 2, TARJETA.alto / 2],
];

interface Puesta {
  readonly tarjeta: Tarjeta;
  readonly en: V3;
  readonly torcida: number;
}

const PUESTAS: readonly Puesta[] = [
  ...BANDEJAS.flatMap(({ en: [x, alto, z], columnas, filas, tarjetas }) =>
    tarjetas.map((tarjeta, i): Puesta => {
      const [columna, fila] = [i % columnas, Math.floor(i / columnas)];
      return {
        tarjeta,
        en: [
          x + (columna - (columnas - 1) / 2) * (TARJETA.ancho + TARJETA.hueco),
          SUELO + alto,
          z - fondoDe(filas) / 2 + MARGEN + TARJETA.alto / 2 + fila * (TARJETA.alto + TARJETA.hueco),
        ],
        torcida: 0,
      };
    }),
  ),
  ...FUERA.map(({ x, z, torcida, ...tarjeta }): Puesta => ({ tarjeta, en: [x, 0, z], torcida })),
];

/** Lo que sube y se inclina una tarjeta: nada, un poco porque tiene que ver, a medio sacar, o delante de quien lee. */
const POSTURAS = {
  quieta: { sube: 0, adelanta: 0, inclina: 0 },
  asomada: { sube: 0.5, adelanta: 0, inclina: 9 },
  sacada: { sube: 1.6, adelanta: 0.3, inclina: 22 },
  delante: { sube: 2.3, adelanta: 1.6, inclina: 40 },
} as const;

/** Las que tienen que ver con una, según las relaciones de la lámina. */
const lasDe = (mira: string | null): readonly string[] =>
  lamina.relaciones.flatMap(({ desde, hacia }) => {
    if (desde === mira) return [hacia];
    return hacia === mira ? [desde] : [];
  });

function posturaDe(id: string, { sacadas, mira }: Estado): keyof typeof POSTURAS {
  if (id === mira) return 'delante';
  if (sacadas.includes(id)) return 'sacada';
  return lasDe(mira).includes(id) ? 'asomada' : 'quieta';
}

const luzDe = (id: string, mira: string | null): number => {
  if (id === mira) return 1;
  return lasDe(mira).includes(id) ? 0.3 : 0;
};

/** Al separar la lámina, las bandejas del lenguaje se van hacia atrás y dejan ver sus nombres. */
const DETRAS: V3 = [0, 1, -3.4];
const QUIETA: V3 = [0, 0, 0];

function solidoDe({ tarjeta: { id, renglones, esCodigo }, en, torcida }: Puesta, estado: Estado): Solido {
  const { sube, adelanta, inclina } = POSTURAS[posturaDe(id, estado)];
  const fuera = id.startsWith('no-esta/');
  return {
    id,
    pieza: id,
    forma: 'hoja',
    en: [en[0], en[1] + sube, en[2] + adelanta],
    giro: [inclina, torcida, 0],
    hoja: {
      contorno: CONTORNO,
      impresos: renglones.map((texto, i) => ({
        texto,
        en: [0, (i - (renglones.length - 1) / 2) * 1.15] as const,
        cuerpo: 0.95,
        letra: esCodigo === true ? ('codigo' as const) : ('interfaz' as const),
      })),
    },
    grosor: 0.14,
    material: 'papel',
    tono: fuera ? -0.15 : 0.55,
    luz: luzDe(id, estado.mira),
    aparte: suma(en[2] < 0 ? DETRAS : QUIETA, [0, fuera ? 1.2 : 2.2, 0]),
    turno: 0.5,
  };
}

/** Una bandeja: el taco de cartón que la levanta, con su nombre delante, y un borde bajo por los otros tres lados. */
function bandeja({ id, titulo, cuerpo, en: [x, alto, z], columnas, filas }: Bandeja): readonly Solido[] {
  const [ancho, fondo] = [anchoDe(columnas), fondoDe(filas)];
  const comun = {
    pieza: id,
    forma: 'caja',
    material: 'carton',
    aparte: z < 0 ? DETRAS : QUIETA,
    turno: 0,
  } as const;
  const lado = (cual: string, cx: number, cz: number, mide: V3): Solido => ({
    ...comun,
    id: `${id}-${cual}`,
    en: [x + cx, SUELO + alto, z + cz],
    mide,
    tono: 0.05,
  });
  return [
    {
      ...comun,
      id: `${id}-taco`,
      en: [x, SUELO, z],
      mide: [ancho, alto, fondo],
      tono: alto / 10 - 0.2,
      impresos: titulo.map((texto, i) => ({
        texto,
        en: [0, fondo / 2 - ROTULO / 2 - 0.1 - (titulo.length - 1 - i) * 1.25 * cuerpo] as const,
        cuerpo,
      })),
    },
    lado('izquierda', -ancho / 2 + BORDE.grueso / 2, 0, [BORDE.grueso, BORDE.alto, fondo]),
    lado('derecha', ancho / 2 - BORDE.grueso / 2, 0, [BORDE.grueso, BORDE.alto, fondo]),
    lado('fondo', 0, -fondo / 2 + BORDE.grueso / 2, [ancho, BORDE.alto, BORDE.grueso]),
  ];
}

const FICHERO: readonly Solido[] = [
  {
    id: 'n5050',
    forma: 'caja',
    en: [0, 0, -0.1],
    mide: [58.6, SUELO, 20.6],
    material: 'carton',
    tono: -0.45,
    impresos: [{ texto: 'N5050, el borrador de C++26', en: [0, 8.55], cuerpo: 1.5 }],
  },
  ...BANDEJAS.flatMap(bandeja),
  {
    id: 'no-esta-rotulo',
    pieza: 'no-esta',
    forma: 'hoja',
    en: [-10, 0, 13.2],
    hoja: {
      contorno: [
        [-7.6, -1.3],
        [7.6, -1.3],
        [8.8, 0],
        [7.6, 1.3],
        [-7.6, 1.3],
      ],
      impresos: [{ texto: 'Fuera de C++26', en: [-0.2, 0], cuerpo: 1.3 }],
    },
    grosor: 0.14,
    material: 'papel',
    tono: -0.35,
  },
];

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [0, 1.5, 2], distancia: 92, grados: 0, altura: 48 },
  solidos: [...FICHERO, ...PUESTAS.map((una) => solidoDe(una, estado))],
});

/** En cada paso, su tarjeta delante y las de antes a medio sacar. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const piezas = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.map(({ pieza }) => pieza);
  const mira = piezas?.[paso];
  if (piezas === undefined || mira === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return { sacadas: piezas.slice(0, paso), mira };
}
