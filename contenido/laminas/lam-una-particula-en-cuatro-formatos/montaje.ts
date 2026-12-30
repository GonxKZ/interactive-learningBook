/**
 * La misma partícula escrita cinco veces. Las cuatro tiras van a la misma escala y empiezan a la vez, así que a simple
 * vista se compara lo que ocupan. Lo claro son los datos, lo negro es lo que se ha añadido para encontrarlos y lo
 * encendido, la edad. Los hilos son los saltos que hay que dar para llegar a ella.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Formato = 'c' | 'proto' | 'flat' | 'capn' | 'arrow';

export interface Estado {
  /** Lo que se está leyendo: los trozos y los saltos que van encendidos. */
  readonly lee: readonly string[];
  /** Dónde se ha encontrado ya la edad. */
  readonly edades: readonly Formato[];
}

export const REPOSO: Estado = { lee: [], edades: ['c', 'proto', 'flat', 'capn', 'arrow'] };
const mirando = (...lee: readonly string[]): Estado => ({ lee, edades: [] });
const encontrada = (en: Formato, ...lee: readonly string[]): Estado => ({ lee, edades: [en] });

export const estadoDelPaso = pasosDe({
  'edad-en-protobuf': [
    mirando('proto/anteriores'),
    mirando('proto/anteriores', 'proto/etiqueta'),
    encontrada('proto', 'proto/anteriores', 'proto/etiqueta'),
  ],
  'edad-en-flatbuffers': [
    mirando('flat/raiz'),
    mirando('flat/tabla'),
    mirando('flat/vtable'),
    mirando('flat/vtable/entrada'),
    encontrada('flat', 'flat/raiz', 'flat/tabla', 'flat/vtable/entrada'),
  ],
  'edad-en-capn-proto': [mirando('capn/puntero'), encontrada('capn', 'capn/puntero', 'capn/datos')],
  'edad-en-arrow': [
    mirando('arrow/esquema'),
    mirando('arrow/descripcion'),
    encontrada('arrow', 'arrow/descripcion'),
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — Las tiras ————————————————————————————————————————————————————————————————— */

const SUELO = 0.4;
/** Lo que ocupa un byte. La tira más larga tiene 52. */
const BYTE = 0.86;
const enByte = (cual: number): number => (cual - 26) * BYTE;
/** De delante atrás: el sitio de los saltos, la tira, y el del nombre. */
const SALTOS = 1.7;
const TIRA = 2.3;
const NOMBRE = 1.9;
const PESTANA = 1.3;
/** Lo que se separan las bandejas. */
const RENDIJA = 0.4;
/** Lo que se ha añadido sobresale más que los datos. */
const DATO = 0.55;
const SITIO = 0.8;

type Que = 'dato' | 'sitio' | 'color' | 'nada';
const MATERIAL: Readonly<Record<Que, Material>> = {
  dato: 'papel',
  sitio: 'resina',
  // El de la partícula es naranja.
  color: 'cobre',
  nada: 'aluminio',
};
const ALTO: Readonly<Record<Que, number>> = { dato: DATO, sitio: SITIO, color: DATO, nada: 0.12 };
const tintaDe = (que: Que): Pick<Impreso, 'tinta'> => (que === 'sitio' ? { tinta: 'claro' } : {});

interface Trozo {
  readonly pieza: string;
  readonly desde: number;
  readonly bytes: number;
  readonly que: Que;
  readonly texto?: string;
  readonly edad?: boolean;
}

/** Los campos de la struct que están seguidos y ocupan cuatro bytes cada uno, a partir de un sitio. */
const campos = (pieza: string, desde: number, nombres: readonly string[]): readonly Trozo[] =>
  nombres.map((nombre, i) => ({
    pieza: nombre === 'edad' ? `${pieza}/edad` : pieza,
    desde: desde + 4 * i,
    bytes: 4,
    que: nombre === 'color' ? 'color' : 'dato',
    ...(nombre === 'edad' ? { texto: '300', edad: true } : nombre === 'color' ? {} : { texto: nombre }),
  }));

interface Salto {
  readonly id: string;
  /** Con qué se enciende. */
  readonly pieza: string;
  /** De qué byte a qué byte. Sale y llega por el medio de lo que hay escrito en ellos. */
  readonly de: number;
  readonly a: number;
  /** Cuánto se levanta. Si no se dice, más cuanto más lejos va. */
  readonly arco?: number;
}

interface Fila {
  readonly id: Exclude<Formato, 'arrow'>;
  readonly pieza: string;
  readonly nombre: string;
  readonly bytes: number;
  readonly trozos: readonly Trozo[];
  readonly saltos: readonly Salto[];
  /** Hacia dónde se va al separarlas. */
  readonly aparte: number;
}

const DE_PROTOBUF = [
  ['1', 0, 2],
  ['2', 2, 5],
  ['3', 7, 5],
  ['4', 12, 5],
  ['6', 17, 5],
] as const;
const VTABLE = ['18', '28', '4', '8', '12', '16', '0', '20', '24'] as const;

export const FILAS: readonly Fila[] = [
  {
    id: 'c',
    pieza: 'memoria',
    nombre: 'En C, 28 bytes',
    bytes: 28,
    trozos: campos('memoria', 0, ['id', 'x', 'y', 'vx', 'vy', 'color', 'edad']),
    saltos: [{ id: 'c', pieza: 'memoria', de: 2, a: 26 }],
    aparte: -3,
  },
  {
    id: 'proto',
    pieza: 'proto',
    nombre: 'Protobuf, 25 bytes',
    bytes: 25,
    trozos: [
      ...DE_PROTOBUF.flatMap(([numero, desde, largo], i): readonly Trozo[] => [
        { pieza: 'proto/anteriores', desde, bytes: 1, que: 'sitio', texto: numero },
        {
          pieza: 'proto/anteriores',
          desde: desde + 1,
          bytes: largo - 1,
          que: numero === '6' ? 'color' : 'dato',
          ...(largo > 2 && numero !== '6' && { texto: ['id', 'x', 'y', 'vx'][i] ?? '' }),
        },
      ]),
      { pieza: 'proto/etiqueta', desde: 22, bytes: 1, que: 'sitio', texto: '7' },
      { pieza: 'proto/edad', desde: 23, bytes: 2, que: 'dato', texto: '300', edad: true },
    ],
    saltos: [
      ...DE_PROTOBUF.map(([numero, desde, largo]) => ({
        id: `proto-${numero}`,
        pieza: 'proto/anteriores',
        de: desde + 0.5,
        a: desde + largo + 0.5,
      })),
    ],
    aparte: -1,
  },
  {
    id: 'flat',
    pieza: 'flat',
    nombre: 'FlatBuffers, 52 bytes',
    bytes: 52,
    trozos: [
      { pieza: 'flat/raiz', desde: 0, bytes: 4, que: 'sitio', texto: '24' },
      { pieza: 'flat', desde: 4, bytes: 2, que: 'nada' },
      ...VTABLE.map((texto, i): Trozo => ({
        pieza: i === VTABLE.length - 1 ? 'flat/vtable/entrada' : 'flat/vtable',
        desde: 6 + 2 * i,
        bytes: 2,
        que: 'sitio',
        texto,
      })),
      { pieza: 'flat/tabla', desde: 24, bytes: 4, que: 'sitio', texto: '18' },
      ...campos('flat/tabla', 28, ['id', 'x', 'y', 'vx', 'color', 'edad']),
    ],
    saltos: [
      { id: 'flat-raiz', pieza: 'flat/raiz', de: 2, a: 25.8, arco: 1.4 },
      { id: 'flat-atras', pieza: 'flat/tabla', de: 24.9, a: 7, arco: 0.5 },
      { id: 'flat-edad', pieza: 'flat/vtable/entrada', de: 26.9, a: 50 },
    ],
    aparte: 1,
  },
  {
    id: 'capn',
    pieza: 'capn',
    nombre: 'Cap’n Proto, 48 bytes',
    bytes: 48,
    trozos: [
      // Un segmento se escribe 0: se guarda uno menos de los que hay.
      { pieza: 'capn/sobre', desde: 0, bytes: 4, que: 'sitio', texto: '0' },
      { pieza: 'capn/sobre', desde: 4, bytes: 4, que: 'sitio', texto: '5' },
      { pieza: 'capn/puntero', desde: 8, bytes: 4, que: 'sitio', texto: '0' },
      { pieza: 'capn/puntero', desde: 12, bytes: 2, que: 'sitio', texto: '4' },
      { pieza: 'capn/puntero', desde: 14, bytes: 2, que: 'sitio', texto: '0' },
      ...campos('capn/datos', 16, ['id', 'x', 'y', 'vx', 'vy', 'color', 'edad']),
      { pieza: 'capn/datos/hueco', desde: 44, bytes: 4, que: 'nada' },
    ],
    saltos: [
      { id: 'capn-datos', pieza: 'capn/puntero', de: 10, a: 17.6 },
      { id: 'capn-edad', pieza: 'capn/datos', de: 18.6, a: 42 },
    ],
    aparte: 3,
  },
];

const fondoDe = ({ id }: Fila): number => SALTOS + TIRA + (id === 'proto' ? PESTANA : 0) + NOMBRE;
const suma = (...n: readonly number[]): number => n.reduce((va, uno) => va + uno, 0);
const DETRAS = -suma(...FILAS.map(fondoDe), RENDIJA * (FILAS.length - 1)) / 2;
/** Dónde empieza por detrás la bandeja de cada fila. */
const empieza = (cual: number): number =>
  DETRAS + suma(...FILAS.slice(0, cual).map((una) => fondoDe(una) + RENDIJA));

/** Todos los nombres empiezan a la misma altura. Esta letra es más estrecha que la de los números, y se cuenta con ella. */
const SANGRIA = 4.5;
const nombreDe = (texto: string, ancho: number, fondo: number, cuerpo = 1.6): Impreso =>
  letra(texto, cuerpo, [SANGRIA - ancho / 2 + anchoDeLetra(texto, cuerpo) * 0.3, (fondo - NOMBRE) / 2], {
    letra: 'interfaz',
  });

function fila(una: Fila, cual: number, { lee, edades }: Estado): readonly Solido[] {
  const { id, pieza, trozos, saltos } = una;
  const mas: Mas = { aparte: [0, 0, una.aparte], turno: 0.2 };
  const conPestanas = id === 'proto';
  const fondo = fondoDe(una);
  const centro = empieza(cual) + fondo / 2;
  const z = empieza(cual) + SALTOS + TIRA / 2;
  // Las dos primeras acaban a la vez, que al lado va Arrow.
  const [izquierda, derecha] = [enByte(0) - 0.5, enByte(Math.max(28, una.bytes)) + 0.5];
  const luzDe = (suya: string): number => (lee.includes(suya) ? 1 : 0);
  // Con la lista entera se enciende también la entrada de la edad, que está en ella. Su salto, no.
  const conSuTodo = (suya: string): number =>
    Number(lee.some((una) => suya === una || suya.startsWith(`${una}/`)));
  return [
    caja(
      `bandeja-${id}`,
      pieza,
      [(izquierda + derecha) / 2, 0, centro],
      [derecha - izquierda, SUELO, fondo],
      'carton',
      { ...mas, impresos: [nombreDe(una.nombre, derecha - izquierda, fondo)] },
    ),
    ...trozos.flatMap((trozo): readonly Solido[] => {
      const { desde, bytes: suyos, que, texto = '' } = trozo;
      const x = enByte(desde + suyos / 2);
      const luz =
        trozo.edad === true ? Number(edades.includes(id)) : que === 'sitio' ? conSuTodo(trozo.pieza) : 0;
      const suelto = `${id}-${String(desde)}`;
      const asoma = conPestanas && (que === 'sitio' || trozo.edad === true);
      return [
        caja(suelto, trozo.pieza, [x, SUELO, z], [suyos * BYTE - 0.07, ALTO[que], TIRA], MATERIAL[que], {
          ...mas,
          luz,
          impresos:
            texto === '' || asoma ? [] : [letra(texto, suyos === 2 ? 1.25 : 1.6, [0, 0], tintaDe(que))],
        }),
        ...(asoma ? [pestana(trozo, suelto, [x, z], { ...mas, luz })] : []),
      ];
    }),
    ...saltos.flatMap(({ id: suyo, pieza: suya, de, a, arco = Math.min(1.35, 0.5 + 0.08 * (a - de)) }) =>
      flecha(
        `salto-${suyo}`,
        suya,
        [enByte(de), SUELO + SITIO, z - TIRA / 2 + 0.25],
        [enByte(a), SUELO + SITIO, z - TIRA / 2 + 0.25],
        { radio: 0.1, arco },
        { ...mas, luz: luzDe(suya) },
      ),
    ),
  ];
}

/** Las etiquetas de Protobuf, que son de un byte, asoman por delante como las de un fichero. La edad, también. */
function pestana(
  { pieza, desde, que, texto = '', edad = false }: Trozo,
  id: string,
  [x, z]: readonly [number, number],
  mas: Mas,
): Solido {
  const ancho = edad ? 3.2 : 1.5;
  return caja(
    `${id}-pestana`,
    pieza,
    [edad ? enByte(desde) + 0.4 + ancho / 2 : x, SUELO, z + TIRA / 2 + PESTANA / 2],
    [ancho, ALTO[que], PESTANA],
    MATERIAL[que],
    { ...mas, impresos: [letra(texto, 1.4, [0, 0], tintaDe(que))] },
  );
}

/* — Arrow ————————————————————————————————————————————————————————————————————— */

const DE_ARROW = { izquierda: 2.8, derecha: 22.86, detras: DETRAS, delante: empieza(2) - RENDIJA };
const COLUMNAS = ['id', 'x', 'y', 'vx', 'vy', 'color', 'edad'] as const;
/** La de las edades es más ancha, para que quepa el 300. */
const anchoDe = (i: number): number => (i === COLUMNAS.length - 1 ? 3.4 : 2.65);
const LARGO = 2.1;
const enColumna = (i: number): number =>
  DE_ARROW.izquierda + 0.4 + suma(...COLUMNAS.slice(0, i).map((_, k) => anchoDe(k))) + anchoDe(i) / 2;

function arrow({ lee, edades }: Estado): readonly Solido[] {
  const { izquierda, derecha, detras, delante } = DE_ARROW;
  const mas: Mas = { aparte: [2.5, 0, -2], turno: 0.2 };
  const [centro, medio] = [(izquierda + derecha) / 2, (detras + delante) / 2];
  const encontradas = edades.includes('arrow');
  const primera = detras + 4.9;
  const losa = (cual: 'esquema' | 'descripcion', texto: string, desde: number, ancho: number): Solido =>
    caja(
      `arrow-${cual}`,
      `arrow/${cual}`,
      [izquierda + desde + ancho / 2, SUELO, detras + 1.6],
      [ancho, SITIO + 0.5, 2.5],
      MATERIAL.sitio,
      {
        ...mas,
        luz: lee.includes(`arrow/${cual}`) ? 1 : 0,
        impresos: [letra(texto, 1.75, [0, 0], { letra: 'interfaz', tinta: 'claro' })],
      },
    );
  return [
    caja(
      'bandeja-arrow',
      'arrow',
      [centro, 0, medio],
      [derecha - izquierda, SUELO, delante - detras],
      'carton',
      {
        ...mas,
        impresos: [nombreDe('Arrow, tres partículas', derecha - izquierda, delante - detras)],
      },
    ),
    losa('esquema', 'esquema', 0.4, 8),
    losa('descripcion', 'descripción', 8.7, 11),
    ...COLUMNAS.flatMap((nombre, i): readonly Solido[] => {
      const esEdad = nombre === 'edad';
      const pieza = esEdad ? 'arrow/edad' : nombre === 'x' ? 'arrow/x' : 'arrow';
      const escritos = esEdad ? ['300', '1', '2'] : [nombre === 'color' ? '' : nombre, '', ''];
      return [
        ...escritos.map((texto, k) =>
          caja(
            `arrow-${nombre}-${String(k)}`,
            pieza,
            [enColumna(i), SUELO, primera + k * LARGO],
            [anchoDe(i) - 0.2, DATO, LARGO - 0.05],
            nombre === 'color' ? 'cobre' : 'papel',
            {
              ...mas,
              tono: k === 0 ? 0 : -0.15,
              luz: esEdad && encontradas ? (k === 0 || lee.length > 0 ? 1 : 0.25) : 0,
              impresos: texto === '' ? [] : [letra(texto, 1.6)],
            },
          ),
        ),
        caja(
          `arrow-${nombre}-relleno`,
          pieza,
          [enColumna(i), SUELO, primera + 2.75 * LARGO],
          [anchoDe(i) - 0.2, 0.12, LARGO / 2],
          'aluminio',
          mas,
        ),
      ];
    }),
    ...flecha(
      'salto-arrow',
      'arrow/descripcion',
      [enColumna(6) - 0.6, SUELO + SITIO + 0.5, detras + 2.4],
      [enColumna(6), SUELO + DATO, primera - LARGO / 2 + 0.2],
      { radio: 0.1, arco: 0.8 },
      { ...mas, luz: lee.includes('arrow/descripcion') ? 1 : 0 },
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...FILAS.flatMap((una, cual) => fila(una, cual, estado)),
  ...arrow(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-3, pose: POSE, solidos: solidos(estado) });
