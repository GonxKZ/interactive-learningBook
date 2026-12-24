/**
 * Las tablas de las dos clases, una detrás de otra y con cada posición en la misma columna. Delante, una `Variable` con
 * sus 16 bytes a escala y el código de su `valor`. Va de cobre lo que `Variable` tiene distinto.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Fila = 'distancia' | 'tipo' | 'valor' | 'escribir' | 'destructores';

export interface Estado {
  /** De qué se habla. */
  readonly mira: 'objeto' | 'vptr' | 'codigo' | Fila | null;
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
    { mira: 'valor', llega: 0, compara: true },
    { mira: 'escribir', llega: 0, compara: true },
    { mira: 'tipo', llega: 0, compara: true },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** Una posición de las tablas, que son 8 bytes. Lo justo para el nombre más largo: así la letra sale grande en el papel. */
const HUECO = { ancho: 7.65, paso: 7.75, fondo: 3.1 } as const;
const PRIMERA = -2.5 * HUECO.paso;
/** Donde empiezan las tablas y el objeto. */
const IZQUIERDA = PRIMERA - HUECO.ancho / 2;
const Z = { nodo: -6.8, variable: -2.9, objeto: 9 } as const;

/** Lo que hay en las dos tablas, por orden. Los destructores van seguidos y son la misma pieza. */
const POSICIONES = [
  { fila: 'distancia', nodo: ['0'], variable: ['0'] },
  { fila: 'tipo', nodo: ['ficha de', 'Nodo'], variable: ['ficha de', 'Variable'] },
  { fila: 'valor', nodo: ['Nodo::', 'valor'], variable: ['Variable::', 'valor'] },
  { fila: 'escribir', nodo: ['Nodo::', 'escribir'], variable: ['Nodo::', 'escribir'] },
  { fila: 'destructores', nodo: ['~Nodo'], variable: ['~Variable'] },
  { fila: 'destructores', nodo: ['~Nodo', 'y delete'], variable: ['~Variable', 'y delete'] },
] as const satisfies readonly { fila: Fila; nodo: readonly string[]; variable: readonly string[] }[];

/** El nombre de cada tabla va por fuera, y así las dos quedan juntas y se comparan de un vistazo. */
const TABLAS = {
  nodo: { pieza: 'tabla-nodo', nombre: 'tabla de Nodo', z: Z.nodo - 2.9 },
  variable: { pieza: 'tabla', nombre: 'tabla de Variable', z: Z.variable + 4.45 },
} as const;
type Clase = keyof typeof TABLAS;
const LETRA = 1.24;

function tabla(clase: Clase, { mira, compara = false }: Estado): readonly Solido[] {
  const { pieza, nombre, z } = TABLAS[clase];
  const suyas = POSICIONES.map((posicion, i) => {
    const { fila } = posicion;
    const mirada = mira === fila && (clase === 'variable' || compara);
    const renglones = posicion[clase];
    const distinta = clase === 'variable' && posicion.variable.join('') !== posicion.nodo.join('');
    return caja(
      `${clase}-${String(i)}`,
      clase === 'variable' ? `tabla/${fila}` : pieza,
      [PRIMERA + i * HUECO.paso, SUELO, Z[clase]],
      [HUECO.ancho, mirada ? 1.15 : 0.9, HUECO.fondo],
      distinta ? 'cobre' : 'papel',
      {
        impresos: renglones.map((uno, n) =>
          letra(uno, LETRA, [0, (n - (renglones.length - 1) / 2) * 1.25 * LETRA]),
        ),
        luz: mirada ? 1 : 0,
        aparte: [0, 1.4 + i * 0.7, 0],
        turno: 0.4,
      },
    );
  });
  return [
    tarjeta(
      `nombre-de-${clase}`,
      pieza,
      [PRIMERA + 4.5 * HUECO.paso, SUELO, z],
      { renglones: [nombre], cuerpo: 1.3, ancho: 14.8, grosor: 0.25, letra: 'interfaz' },
      // El de `Nodo` está detrás de su tabla, y si no subiera más que ella quedaría tapado.
      clase === 'nodo' ? { aparte: [0, 6.5, 0], turno: 0.4 } : {},
    ),
    ...suyas,
    ...(clase === 'variable' ? bytesDeLaTabla : []),
  ];
}

/** En qué byte empieza cada posición. El puntero del objeto lleva al 16. */
const bytesDeLaTabla = POSICIONES.map((_, i) =>
  tarjeta(`byte-${String(i)}`, 'tabla', [PRIMERA + i * HUECO.paso, SUELO, Z.variable + 2.3], {
    renglones: [String(i * 8)],
    cuerpo: 1.1,
    ancho: 3,
    grosor: 0.05,
    material: 'carton',
    letra: 'interfaz',
  }),
);

/** Lo que mide un byte del objeto a lo ancho. */
const BYTE = 1.35;
const JUNTA = 0.12;
/** Los trozos del objeto, por orden. Los dos primeros son del `Nodo` que lleva dentro. */
const CAMPOS = [
  { id: 'vptr', pieza: 'objeto/base/vptr', desde: 0, bytes: 8 },
  { id: 'linea', pieza: 'objeto/base/linea', desde: 8, bytes: 4 },
  { id: 'cual', pieza: 'objeto/cual', desde: 12, bytes: 4 },
] as const;
const ALTO = 1.4;

function objeto({ mira }: Estado): readonly Solido[] {
  const campos = CAMPOS.map(({ id, pieza, desde, bytes }) => {
    const x = IZQUIERDA + (desde + bytes / 2) * BYTE;
    const ancho = bytes * BYTE - JUNTA;
    const suyo = id === 'cual';
    return {
      campo: caja(
        id,
        pieza,
        // `cual` se apoya en el suelo del objeto y llega a la misma altura que los del nodo.
        [x, suyo ? SUELO : 2 * SUELO, Z.objeto],
        [ancho, (suyo ? ALTO + SUELO : ALTO) + (mira === id ? 0.7 : 0), 2.9],
        suyo ? 'cobre' : 'papel',
        {
          impresos: [letra(id, 1.35)],
          luz: mira === 'objeto' ? 0.7 : mira === id ? 1 : 0,
          aparte: suyo ? [2.4, 0, 0] : [0, 3, 0],
          turno: 0.1,
        },
      ),
      bytes: caja(`bytes-de-${id}`, pieza, [x, SUELO, Z.objeto + 2.5], [ancho, 0.05, 2], 'carton', {
        impresos: [
          letra(`${String(desde)} a ${String(desde + bytes - 1)}`, 1.1, [0, 0], { letra: 'interfaz' }),
        ],
      }),
    };
  });
  return [
    // Detrás de los dos últimos, que por encima del primero sale la flecha.
    tarjeta(
      'nombre-del-objeto',
      'objeto',
      [IZQUIERDA + 13 * BYTE, SUELO, Z.objeto - 3.8],
      { renglones: ['Variable x'], cuerpo: 1.35, grosor: 0.25 },
      // Sube con los trozos, que están delante y lo taparían.
      { luz: mira === 'objeto' ? 1 : 0, aparte: [0, 3, 0], turno: 0.1 },
    ),
    bandeja(
      'nodo-de-dentro',
      'objeto/base',
      campos.slice(0, 2).map(({ campo }) => campo),
      { margen: 0.12, grosor: SUELO, material: 'aluminio' },
      { aparte: [0, 1.6, 0], turno: 0.1 },
    ),
    ...campos.flatMap(({ campo, bytes }) => [campo, bytes]),
  ];
}

const CODIGO: V3 = [13.4, SUELO, Z.objeto - 0.2];
/** La letra va centrada, así que para que el código empiece a la izquierda todos los renglones miden lo mismo. */
const RENGLONES = ['Variable::valor() {', '  return 4;', '}'].map((uno) =>
  uno.padEnd(19).replaceAll(' ', '\u00a0'),
);

function codigo({ mira, llega }: Estado): readonly Solido[] {
  const valor = PRIMERA + 2 * HUECO.paso;
  return [
    tarjeta(
      'codigo',
      'codigo',
      CODIGO,
      { renglones: RENGLONES, cuerpo: 1.15, grosor: mira === 'codigo' ? 0.9 : 0.35 },
      { luz: mira === 'codigo' ? 1 : 0, aparte: [0, 2, 0], turno: 0.8 },
    ),
    ...flecha(
      'del-objeto-a-la-tabla',
      'objeto/base/vptr',
      [IZQUIERDA + 7 * BYTE, 2 * SUELO + ALTO, Z.objeto - 1],
      [valor - HUECO.ancho / 2 + 0.6, SUELO + 0.9, Z.variable + 1.2],
      { radio: 0.14, arco: 1.6, tendida: llega >= 1 },
      // Cuando la llamada ya va por el código, esta queda atrás.
      { aparte: [0, 3, 0], turno: 0.1, ...(llega === 2 && { luz: 0.4 }) },
    ),
    ...flecha(
      'de-la-tabla-al-codigo',
      'tabla/valor',
      [valor + 1.4, SUELO + 0.9, Z.variable + 1.2],
      [CODIGO[0] - 6.6, SUELO + 0.35, CODIGO[2] - 1.7],
      { radio: 0.14, arco: 1.6, tendida: llega >= 2 },
      { aparte: [0, 2, 0], turno: 0.8 },
    ),
  ];
}

const deCadaCosa = (estado: Estado): Readonly<Record<Clase | 'objeto' | 'codigo', readonly Solido[]>> => ({
  nodo: tabla('nodo', estado),
  variable: tabla('variable', estado),
  objeto: objeto(estado),
  codigo: codigo(estado),
});

/** Los suelos se miden en reposo: si no, crecerían con cada paso. */
const { nodo, variable, objeto: suyo, codigo: suCodigo } = deCadaCosa(REPOSO);
const SUELOS = [
  bandeja('suelo-de-nodo', 'tabla-nodo', nodo, { margen: 0.4, grosor: SUELO }),
  bandeja('suelo-de-variable', 'tabla', variable, { margen: 0.4, grosor: SUELO }),
  bandeja('suelo-del-objeto', 'objeto', suyo, { margen: 0.4, grosor: SUELO }),
  bandeja('suelo-del-codigo', 'codigo', suCodigo.slice(0, 1), { margen: 0.4, grosor: SUELO }),
];

const todo = (estado: Estado): readonly Solido[] => [...SUELOS, ...Object.values(deCadaCosa(estado)).flat()];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 56 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
