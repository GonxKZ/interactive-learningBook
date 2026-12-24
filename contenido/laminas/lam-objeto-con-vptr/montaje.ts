/**
 * Una `Variable`, con sus 16 bytes a escala, la tabla de su clase y el código de `valor`. Al lado está la tabla de
 * `Nodo`, con cada posición a la altura de la suya, para que se vea qué cambia de una a otra.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, conCamara, flecha, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const FILAS = ['distancia', 'tipo', 'valor', 'escribir', 'destructores'] as const;
type Fila = (typeof FILAS)[number];

export interface Estado {
  /** De qué se habla. */
  readonly mira: 'todo' | 'objeto' | 'vptr' | 'codigo' | Fila | null;
  /** Hasta dónde ha llegado la llamada: 1 es la tabla y 2, el código. */
  readonly llega: 0 | 1 | 2;
  /** Se mira a la vez la misma posición en la tabla de `Nodo`. */
  readonly compara?: boolean;
}

export const REPOSO: Estado = { mira: null, llega: 2 };
export const estadoDelPaso = pasosDe<Estado>({
  llamar: [
    { mira: 'objeto', llega: 0 },
    { mira: 'vptr', llega: 0 },
    { mira: 'valor', llega: 1 },
    { mira: 'codigo', llega: 2 },
  ],
  'lo-que-cambia': [
    { mira: 'valor', llega: 2, compara: true },
    { mira: 'escribir', llega: 2, compara: true },
    { mira: 'tipo', llega: 2, compara: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Lo que mide un byte a lo ancho. */
const BYTE = 1.2;
const JUNTA = 0.12;
const PRINCIPIO: V3 = [-29, SUELO, 1];

/** Los trozos del objeto, por orden. Los dos primeros son del `Nodo` que lleva dentro. */
const CAMPOS = [
  { id: 'vptr', pieza: 'objeto/base/vptr', nombre: 'vptr', desde: 0, bytes: 8 },
  { id: 'linea', pieza: 'objeto/base/linea', nombre: 'linea', desde: 8, bytes: 4 },
  { id: 'cual', pieza: 'objeto/cual', nombre: 'cual', desde: 12, bytes: 4 },
] as const;

function objeto({ mira }: Estado): readonly Solido[] {
  const campos = CAMPOS.map(({ id, pieza, nombre, desde, bytes }) => {
    const luz = mira === 'objeto' ? 0.6 : mira === id ? 1 : 0;
    const x = PRINCIPIO[0] + (desde + bytes / 2) * BYTE;
    const suyo = id === 'cual';
    return [
      tarjeta(
        id,
        pieza,
        [x, suyo ? SUELO : 2 * SUELO, PRINCIPIO[2]],
        {
          renglones: [nombre],
          cuerpo: 1.35,
          ancho: bytes * BYTE - JUNTA,
          fondo: 3.4,
          grosor: 1.6,
          material: id === 'vptr' ? 'cobre' : 'papel',
        },
        { luz, aparte: [suyo ? 3 : 0, suyo ? 1.6 : 3.4, 0], turno: 0.2 },
      ),
      tarjeta(`${id}-bytes`, pieza, [x, SUELO, PRINCIPIO[2] + 2.9], {
        renglones: [`${String(desde)} a ${String(desde + bytes - 1)}`],
        cuerpo: 0.95,
        ancho: bytes * BYTE - JUNTA,
        fondo: 1.5,
        grosor: 0.1,
        letra: 'interfaz',
      }),
    ];
  });
  const base = bandeja(
    'nodo-de-dentro',
    'objeto/base',
    campos.slice(0, 2).flatMap(([campo]) => (campo === undefined ? [] : [campo])),
    { margen: 0.2, grosor: SUELO, material: 'aluminio' },
    { aparte: [0, 1.4, 0], turno: 0.2 },
  );
  const suyos = [base, ...campos.flat()];
  const rotulo = tarjeta(
    'rotulo-del-objeto',
    'objeto',
    [PRINCIPIO[0] + 8 * BYTE, SUELO, PRINCIPIO[2] - 3.4],
    { renglones: ['Variable'], cuerpo: 1.35, grosor: 0.1 },
    { luz: mira === 'objeto' ? 1 : 0 },
  );
  return [
    bandeja('bandeja-del-objeto', 'objeto', [rotulo, ...suyos], { margen: 0.5, grosor: SUELO }),
    rotulo,
    ...suyos,
  ];
}

const ENTRE_FILAS = 2.7;
const FONDO_DE_FILA = 2.4;
/** Los dos destructores van seguidos y ocupan dos posiciones. */
const POSICION = { distancia: 0, tipo: 1, valor: 2, escribir: 3, destructores: 4.5 } as const;
const enLaFila = (x: number, fila: Fila): V3 => [x, SUELO, -8 + POSICION[fila] * ENTRE_FILAS];

const EN_VARIABLE = {
  distancia: ['0'],
  tipo: ['ficha de Variable'],
  valor: ['Variable::valor'],
  escribir: ['Nodo::escribir'],
  destructores: ['~Variable', '~Variable y delete'],
} as const satisfies Record<Fila, readonly string[]>;
const EN_NODO = {
  distancia: ['0'],
  tipo: ['ficha de Nodo'],
  valor: ['Nodo::valor'],
  escribir: ['Nodo::escribir'],
  destructores: ['~Nodo', '~Nodo y delete'],
} as const satisfies Record<Fila, readonly string[]>;

const TABLAS = {
  variable: { x: 5, pieza: 'tabla', de: 'Variable', filas: EN_VARIABLE },
  nodo: { x: 22.5, pieza: 'tabla-nodo', de: 'Nodo', filas: EN_NODO },
} as const;
const ANCHO = 14.6;

function tabla(cual: keyof typeof TABLAS, { mira, compara = false }: Estado): readonly Solido[] {
  const { x, pieza, de, filas } = TABLAS[cual];
  const suyas = FILAS.map((fila, i) => {
    const mirada = mira === fila && (cual === 'variable' || compara);
    const [igual] = filas[fila];
    return tarjeta(
      `${cual}-${fila}`,
      cual === 'variable' ? `tabla/${fila}` : 'tabla-nodo',
      enLaFila(x, fila),
      {
        renglones: filas[fila],
        cuerpo: 1.2,
        ancho: ANCHO,
        fondo: fila === 'destructores' ? FONDO_DE_FILA + ENTRE_FILAS : FONDO_DE_FILA,
        grosor: 0.9,
        // Lo que tienen igual las dos es del mismo papel.
        material: igual === EN_NODO[fila][0] ? 'papel' : 'cobre',
      },
      { luz: mirada ? 1 : 0, aparte: [0, 1.2 + (FILAS.length - i) * 0.8, 0], turno: 0.5 },
    );
  });
  const rotulo = tarjeta(`rotulo-de-${cual}`, pieza, [x, SUELO, -11.2], {
    renglones: [`tabla de ${de}`],
    cuerpo: 1.2,
    ancho: ANCHO,
    grosor: 0.1,
    letra: 'interfaz',
  });
  return [
    bandeja(`bandeja-de-${cual}`, pieza, [rotulo, ...suyas], { margen: 0.5, grosor: SUELO }),
    rotulo,
    ...suyas,
  ];
}

const HOJA: V3 = [-19.4, SUELO, 11.4];

function codigo({ mira, llega }: Estado): readonly Solido[] {
  const hoja = tarjeta(
    'codigo',
    'codigo',
    HOJA,
    {
      renglones: ['double Variable::valor()', '    return 4;'],
      cuerpo: 1.2,
      fondo: 4,
      grosor: 0.3,
      material: 'papel',
    },
    { luz: mira === 'codigo' ? 1 : 0, aparte: [0, 1.4, 0], turno: 0.8 },
  );
  const [, , z] = enLaFila(0, 'valor');
  const izquierda = TABLAS.variable.x - ANCHO / 2;
  return [
    bandeja('bandeja-del-codigo', 'codigo', [hoja], { margen: 0.5, grosor: SUELO }),
    hoja,
    ...flecha(
      'del-objeto-a-la-tabla',
      'objeto/base/vptr',
      [PRINCIPIO[0] + 4 * BYTE, 2 * SUELO + 1.6, PRINCIPIO[2] - 1],
      [izquierda + 0.6, SUELO + 0.9, z - 0.5],
      { radio: 0.14, arco: 3.4, tendida: llega >= 1 },
      { aparte: [0, 3, 0], turno: 0.5 },
    ),
    ...flecha(
      'de-la-tabla-al-codigo',
      'tabla/valor',
      [izquierda + 0.8, SUELO + 0.9, z + 0.7],
      [HOJA[0] + 7, SUELO + 0.3, HOJA[2] - 1.2],
      { radio: 0.14, arco: 2.4, tendida: llega >= 2 },
      { aparte: [0, 3, 0], turno: 0.8 },
    ),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...objeto(estado),
  ...tabla('variable', estado),
  ...tabla('nodo', estado),
  ...codigo(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -12, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ ...conCamara(todo(estado)), pose: POSE });
