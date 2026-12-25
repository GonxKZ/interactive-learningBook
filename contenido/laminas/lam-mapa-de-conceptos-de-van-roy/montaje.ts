/**
 * Cada estilo es una pila con sus conceptos, y arriba está el que lo separa del estilo del que sale. Un concepto es del
 * mismo material en todas las pilas, así que se ve cuáles lo tienen. Cuanto más alta la pila, más conceptos.
 *
 * A la izquierda, los estilos en los que nada cambia a la vista de otros, y a la derecha, los demás. En un recorrido, los
 * estilos a los que aún no se ha llegado tienen lo mismo que el anterior, y su nombre está en cartón. Al llegar cae encima
 * lo que les falta.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, type Mas, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

interface Concepto {
  readonly material: Material;
  readonly tono?: number;
}

/** Los que están en varias pilas tienen su color. A los que solo están en una les basta con su nombre. */
const CONCEPTOS = {
  registros: { material: 'papel' },
  procedimientos: { material: 'carton', tono: -0.2 },
  clausuras: { material: 'cobre' },
  variables: { material: 'laca' },
  hilos: { material: 'oxido', tono: -0.7 },
  canal: { material: 'electrodo' },
  unificación: { material: 'ceramica' },
  búsqueda: { material: 'papel', tono: -0.2 },
  pereza: { material: 'papel', tono: -0.2 },
  'valor único': { material: 'papel', tono: -0.2 },
  elección: { material: 'papel', tono: -0.2 },
  deshacer: { material: 'papel', tono: -0.2 },
} as const satisfies Readonly<Record<string, Concepto>>;
type IdConcepto = keyof typeof CONCEPTOS;

interface Estilo {
  readonly dice: string;
  readonly columna: 0 | 1 | 2 | 3;
  readonly fila: 0 | 1 | 2 | 3;
  readonly tiene: readonly IdConcepto[];
}

const FUNCIONAL = ['registros', 'procedimientos', 'clausuras'] as const;
const CON_OBJETOS = ['registros', 'procedimientos', 'variables', 'clausuras'] as const;

const ESTILOS = {
  datos: { dice: 'datos', columna: 0, fila: 0, tiene: ['registros'] },
  'primer-orden': { dice: 'primer orden', columna: 1, fila: 0, tiene: ['registros', 'procedimientos'] },
  imperativa: {
    dice: 'imperativa',
    columna: 2,
    fila: 0,
    tiene: ['registros', 'procedimientos', 'variables'],
  },
  guardas: {
    dice: 'guardas',
    columna: 3,
    fila: 0,
    tiene: ['registros', 'procedimientos', 'variables', 'elección'],
  },
  'logica-sin-busqueda': {
    dice: 'determinista',
    columna: 0,
    fila: 1,
    tiene: [...FUNCIONAL, 'unificación'],
  },
  funcional: { dice: 'funcional', columna: 1, fila: 1, tiene: FUNCIONAL },
  objetos: { dice: 'objetos', columna: 2, fila: 1, tiene: CON_OBJETOS },
  compartido: { dice: 'compartido', columna: 3, fila: 1, tiene: [...CON_OBJETOS, 'hilos'] },
  logica: { dice: 'lógica', columna: 0, fila: 2, tiene: [...FUNCIONAL, 'unificación', 'búsqueda'] },
  perezosa: { dice: 'perezosa', columna: 1, fila: 2, tiene: [...FUNCIONAL, 'pereza'] },
  eventos: { dice: 'eventos', columna: 2, fila: 2, tiene: [...FUNCIONAL, 'canal'] },
  transacciones: {
    dice: 'transacciones',
    columna: 3,
    fila: 2,
    tiene: [...CON_OBJETOS, 'hilos', 'deshacer'],
  },
  flujo: { dice: 'declarativa', columna: 0, fila: 3, tiene: [...FUNCIONAL, 'hilos', 'valor único'] },
  mensajes: { dice: 'mensajes', columna: 2, fila: 3, tiene: [...FUNCIONAL, 'canal', 'hilos'] },
} as const satisfies Readonly<Record<string, Estilo>>;
type IdEstilo = keyof typeof ESTILOS;

const esEstilo = (id: string): id is IdEstilo => id in ESTILOS;
const LOS_ESTILOS: readonly IdEstilo[] = Object.keys(ESTILOS).filter(esEstilo);

export interface Estado {
  /** Los estilos a los que aún no se ha llegado. */
  readonly faltan: readonly IdEstilo[];
  readonly mira?: IdEstilo;
  readonly viene?: IdEstilo;
}

export const REPOSO: Estado = { faltan: [] };

/** Un estado por cada estilo del camino. */
const caminar = (camino: readonly IdEstilo[]): readonly Estado[] =>
  camino.map((mira, i): Estado => {
    const viene = camino[i - 1];
    return { faltan: camino.slice(i + 1), mira, ...(viene !== undefined && { viene }) };
  });

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'hasta-los-objetos': caminar(['datos', 'primer-orden', 'imperativa', 'objetos', 'compartido']),
  'hasta-erlang': caminar(['funcional', 'eventos', 'mensajes']),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Cada columna mide lo que pide su nombre más largo. Entre la segunda y la tercera pasa la frontera. */
const COLUMNAS = [
  { x0: -15.7, ancho: 7.4 },
  { x0: -7.6, ancho: 8.5 },
  { x0: 1.7, ancho: 6.2 },
  { x0: 8.6, ancho: 7.6 },
] as const;
const FRONTERA = 1.3;
const FILA = 3.65;
const PISO = 0.25;
const TORRE = 1.65;
const NOMBRE = 1.5;

const zDe = (fila: number): number => -5.5 + fila * FILA;
/** Las filas bajan hacia quien mira, para que las pilas altas no tapen los nombres de detrás. */
const terraza = (fila: number): number => 0.4 + (3 - fila) * 0.72;

interface Sitio {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly izquierda: number;
  readonly derecha: number;
  readonly ancho: number;
}

function sitioDe(id: IdEstilo): Sitio {
  const { columna, fila } = ESTILOS[id];
  const { x0, ancho } = COLUMNAS[columna];
  return { x: x0 + ancho / 2, y: terraza(fila), z: zDe(fila), izquierda: x0, derecha: x0 + ancho, ancho };
}

/** El cuerpo de letra más grande con el que cabe, sin pasar del que se quiere. `porLetra` es lo que mide una de ancho. */
const queQuepa = (texto: string, ancho: number, cuerpo: number, porLetra: number): number =>
  Math.min(cuerpo, ancho / (texto.length * porLetra));

/** Cuántos conceptos tiene ya puestos. */
const puestos = (id: IdEstilo, { faltan }: Estado): number =>
  ESTILOS[id].tiene.length - (faltan.includes(id) ? 1 : 0);

/** Lo que está arriba de una pila se levanta con el cordel que llega a ella. */
const SUBE: Mas = { aparte: [0, 0.18, 0], turno: 0.4 };

function pila(id: IdEstilo, estado: Estado): readonly Solido[] {
  const { mira, viene } = estado;
  const { dice, tiene } = ESTILOS[id];
  const { x, y, z, ancho } = sitioDe(id);
  const cima = puestos(id, estado) - 1;
  const llegado = !estado.faltan.includes(id);
  const luz = mira === id ? 1 : 0;
  return [
    ...tiene.map((concepto, i) => {
      const acabado: Concepto = CONCEPTOS[concepto];
      // El que falta espera dentro del de debajo, y no se ve.
      const falta = i > cima;
      return caja(
        `${id}-${String(i)}`,
        id,
        [x, y + i * PISO - (falta ? 0.1 : 0), z - 0.8],
        [ancho - (falta ? 0.6 : 0.2), falta ? 0.02 : PISO - 0.02, TORRE - (falta ? 0.4 : 0)],
        acabado.material,
        {
          tono: acabado.tono ?? 0,
          impresos: i === cima ? [letra(concepto, queQuepa(concepto, ancho - 0.5, 0.92, 0.62))] : [],
          // Se enciende lo que se acaba de poner. Lo de debajo ya estaba.
          luz: i === cima ? luz : viene === undefined ? luz * 0.3 : 0,
          ...(i >= cima && SUBE),
        },
      );
    }),
    caja(`${id}-nombre`, id, [x, y, z + 0.8], [ancho, 0.14, NOMBRE], llegado ? 'papel' : 'carton', {
      tono: llegado ? 0.1 : -0.2,
      // Un poco hacia atrás: al levantarse la pila de delante tapa el borde.
      impresos: [letra(dice, queQuepa(dice, ancho - 0.5, 1, 0.56), [0, -0.12], { letra: 'interfaz' })],
      luz: luz * 0.6,
    }),
  ];
}

/** De un estilo al que sale de él, con el lado por el que van. */
const CAMINOS = [
  ['datos', 'primer-orden', 'derecha'],
  ['primer-orden', 'imperativa', 'derecha'],
  ['imperativa', 'guardas', 'derecha'],
  ['funcional', 'logica-sin-busqueda', 'izquierda'],
  ['funcional', 'objetos', 'derecha'],
  ['objetos', 'compartido', 'derecha'],
  ['primer-orden', 'funcional', 'delante'],
  ['imperativa', 'objetos', 'delante'],
  ['logica-sin-busqueda', 'logica', 'delante'],
  ['funcional', 'perezosa', 'delante'],
  ['compartido', 'transacciones', 'delante'],
  ['eventos', 'mensajes', 'delante'],
  ['funcional', 'eventos', 'esquina'],
  ['funcional', 'flujo', 'pasillo'],
] as const;

type Punta = Sitio & { readonly cima: number };

/** Los cordeles van de lo alto de una pila a lo alto de otra, o del nombre de una a la pila de la fila de delante. */
function extremos(de: Punta, a: Punta, por: (typeof CAMINOS)[number][2]): readonly [V3, V3, number] {
  const detras = -1.42;
  const delNombre = de.y + 0.14;
  switch (por) {
    case 'derecha':
      return [[de.derecha - 0.4, de.cima, de.z + detras], [a.izquierda + 0.4, a.cima, a.z + detras], 0.6];
    case 'izquierda':
      return [[de.izquierda + 0.4, de.cima, de.z + detras], [a.derecha - 0.4, a.cima, a.z + detras], 0.6];
    case 'delante': {
      const x = de.izquierda + 1;
      return [[x, delNombre, de.z + 1.36], [x, a.cima, a.z + detras], 0.35];
    }
    case 'esquina':
      return [[de.derecha - 0.5, delNombre, de.z + 1.3], [a.izquierda + 0.4, a.cima, a.z + detras], 0.6];
    case 'pasillo':
      return [[de.izquierda + 0.3, delNombre, de.z + 0.9], [a.derecha - 0.4, a.cima, a.z + detras], 0.9];
  }
}

function losCaminos(estado: Estado): readonly Solido[] {
  const { mira, viene } = estado;
  const punta = (id: IdEstilo): Punta => {
    const sitio = sitioDe(id);
    return { ...sitio, cima: sitio.y + puestos(id, estado) * PISO - 0.02 };
  };
  return CAMINOS.flatMap(([de, a, por]) => {
    const [sale, llega, arco] = extremos(punta(de), punta(a), por);
    return flecha(
      `de-${de}-a-${a}`,
      a,
      sale,
      llega,
      { arco, radio: 0.14, material: 'cobre' },
      { luz: mira === a && viene === de ? 1 : 0.1, ...SUBE },
    );
  });
}

const REGIONES = [
  { id: 'sin-nombre', de: -16, a: FRONTERA - 0.15, tono: 0, columna: 1, dice: 'sin estado' },
  { id: 'con-nombre', de: FRONTERA + 0.15, a: 16.4, tono: -0.3, columna: 3, dice: 'con estado' },
] as const;

const lasRegiones = (): readonly Solido[] =>
  REGIONES.flatMap(({ id, de, a, tono, columna, dice }) => {
    const { x0, ancho } = COLUMNAS[columna];
    return [
      ...[0, 1, 2, 3].map((fila) =>
        caja(
          `${id}-${String(fila)}`,
          id,
          [(de + a) / 2, 0, zDe(fila)],
          [a - de, terraza(fila), FILA],
          'carton',
          { tono: tono - (fila % 2) * 0.08 },
        ),
      ),
      caja(`${id}-rotulo`, id, [x0 + ancho / 2, terraza(3), zDe(3)], [ancho - 0.3, 0.3, 3], 'resina', {
        impresos: [
          letra(dice, 1.02, [0, -0.62], { letra: 'interfaz', tinta: 'claro' }),
          letra('con nombre', 1.02, [0, 0.62], { letra: 'interfaz', tinta: 'claro' }),
        ],
      }),
    ];
  });

const todo = (estado: Estado): readonly Solido[] => [
  ...lasRegiones(),
  ...LOS_ESTILOS.flatMap((id) => pila(id, estado)),
  ...losCaminos(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
