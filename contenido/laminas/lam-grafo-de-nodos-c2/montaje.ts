/**
 * Un tablero de conexiones. Cada operación es un bloque, y cada bloque solo está unido a los que le dan algo. Hay tres
 * clases de cable: los de cobre llevan datos; los verdes, el permiso para ejecutar, y los gruesos, la memoria. Las líneas
 * del método no están en ningún sitio.
 *
 * En los recorridos pasa algo por cada clase de cable. Los números son los del programa del capítulo, que gasta 3 de un
 * monedero con 8.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const [SALDO, CUANTO] = [8, 3];
const RESTA = SALDO - CUANTO;
const QUEDA = Math.max(0, RESTA);

/* ---- Los bloques ---- */

interface Bloque {
  readonly texto: string;
  readonly x: number;
  readonly z: number;
  readonly ancho: number;
  readonly fondo?: number;
  readonly cuerpo?: number;
  readonly material: Material;
}
const FONDO = 5;
const BLOQUES = {
  'entra/control': { texto: 'control', x: -20.6, z: -9.6, ancho: 9, material: 'oxido' },
  'entra/cuanto': { texto: 'cuanto', x: -20.6, z: -3.2, ancho: 9, material: 'papel' },
  'entra/m': { texto: 'm', x: -20.6, z: 3.2, ancho: 9, material: 'papel' },
  'entra/memoria': { texto: 'memoria', x: -20.6, z: 9.6, ancho: 9, material: 'aluminio' },
  lee: { texto: 'lee', x: -10, z: 7.3, ancho: 6, material: 'aluminio' },
  resta: { texto: '−', x: -2.6, z: 0.8, ancho: 5.6, cuerpo: 2.2, material: 'papel' },
  cero: { texto: '0', x: 5, z: -4.4, ancho: 4.2, material: 'oro' },
  compara: { texto: '< 0', x: -2.6, z: -5.3, ancho: 5.6, material: 'papel' },
  si: { texto: 'if', x: -2.6, z: -11.4, ancho: 5.6, material: 'oxido' },
  'si/negativo': { texto: 'sí', x: 2.3, z: -12.6, ancho: 4, fondo: 2.3, material: 'oxido' },
  'si/positivo': { texto: 'no', x: 2.3, z: -10.2, ancho: 4, fondo: 2.3, material: 'oxido' },
  junta: { texto: 'junta', x: 12, z: -11.4, ancho: 6.8, material: 'oxido' },
  phi: { texto: 'φ', x: 11.6, z: -3.6, ancho: 5.6, cuerpo: 2.2, material: 'papel' },
  guarda: { texto: 'guarda', x: 11.6, z: 6.6, ancho: 8.2, material: 'aluminio' },
  sale: { texto: 'vuelve', x: 21.6, z: 1, ancho: 8.2, material: 'papel' },
} as const satisfies Record<string, Bloque>;
type Id = keyof typeof BLOQUES;
const IDS = [
  'entra/control',
  'entra/cuanto',
  'entra/m',
  'entra/memoria',
  'lee',
  'resta',
  'cero',
  'compara',
  'si',
  'si/negativo',
  'si/positivo',
  'junta',
  'phi',
  'guarda',
  'sale',
] as const satisfies readonly Id[];
const bloqueDe = (id: Id): Bloque => BLOQUES[id];

/* ---- Los cables ---- */

type Clase = 'dato' | 'permiso' | 'memoria';
/** De un bloque a otro. `sale` y `llega` dicen a qué parte de cada uno, desde su centro. */
interface Cable {
  readonly de: Id;
  readonly a: Id;
  readonly clase: Clase;
  readonly sale: readonly [x: number, z: number];
  readonly llega: readonly [x: number, z: number];
  readonly arco?: number;
}
const CABLES = {
  'm-lee': { de: 'entra/m', a: 'lee', clase: 'dato', sale: [4, 1.9], llega: [-2.6, -1.1] },
  'memoria-lee': { de: 'entra/memoria', a: 'lee', clase: 'memoria', sale: [4, -1], llega: [-2.6, 1.1] },
  'lee-resta': { de: 'lee', a: 'resta', clase: 'dato', sale: [2.6, -1.2], llega: [-2.4, 1.2] },
  'cuanto-resta': { de: 'entra/cuanto', a: 'resta', clase: 'dato', sale: [4, 0], llega: [-2.4, -0.7] },
  'resta-compara': {
    de: 'resta',
    a: 'compara',
    clase: 'dato',
    sale: [-1.8, -2.1],
    llega: [-1.8, 2.1],
    arco: 0.7,
  },
  'cero-compara': { de: 'cero', a: 'compara', clase: 'dato', sale: [-1.7, -0.6], llega: [2.4, 0], arco: 0.8 },
  'compara-si': { de: 'compara', a: 'si', clase: 'dato', sale: [-1.8, -2.1], llega: [-1.8, 2.1], arco: 0.7 },
  'control-si': { de: 'entra/control', a: 'si', clase: 'permiso', sale: [4, -0.6], llega: [-2.4, -0.6] },
  'negativo-junta': { de: 'si/negativo', a: 'junta', clase: 'permiso', sale: [1.6, 0], llega: [-3, -1.2] },
  'positivo-junta': { de: 'si/positivo', a: 'junta', clase: 'permiso', sale: [1.6, 0], llega: [-3, 1.2] },
  'junta-phi': { de: 'junta', a: 'phi', clase: 'permiso', sale: [-1.6, 2.1], llega: [-1.2, -2.2], arco: 0.9 },
  'cero-phi': { de: 'cero', a: 'phi', clase: 'dato', sale: [1.7, -0.4], llega: [-2.4, -0.6], arco: 0.8 },
  'resta-phi': { de: 'resta', a: 'phi', clase: 'dato', sale: [2.4, -0.4], llega: [-2.4, 1.2] },
  'phi-guarda': { de: 'phi', a: 'guarda', clase: 'dato', sale: [-1, 2.1], llega: [-1, -2.3] },
  'm-guarda': { de: 'entra/m', a: 'guarda', clase: 'dato', sale: [4, 0.8], llega: [-3.8, -1.5], arco: 0.5 },
  'memoria-guarda': {
    de: 'entra/memoria',
    a: 'guarda',
    clase: 'memoria',
    sale: [4, 2.2],
    llega: [-3.9, 1.3],
    arco: 0.4,
  },
  'junta-guarda': {
    de: 'junta',
    a: 'guarda',
    clase: 'permiso',
    sale: [2.9, 1.9],
    llega: [3.3, -2.3],
    arco: 1.8,
  },
  'phi-sale': { de: 'phi', a: 'sale', clase: 'dato', sale: [2.4, 0.4], llega: [-3.7, -1] },
  'guarda-sale': { de: 'guarda', a: 'sale', clase: 'memoria', sale: [3.7, -1], llega: [-3.8, 1.5] },
} as const satisfies Record<string, Cable>;
type IdDeCable = keyof typeof CABLES;
const HECHURA: Readonly<Record<Clase, { readonly radio: number; readonly material: Material }>> = {
  dato: { radio: 0.18, material: 'cobre' },
  permiso: { radio: 0.18, material: 'laca' },
  memoria: { radio: 0.34, material: 'estaño' },
};

/* ---- Los recorridos ---- */

interface Paso {
  readonly pieza: Id;
  /** Los cables por los que se llega. */
  readonly por?: readonly IdDeCable[];
  /** Lo que se lee en la ficha que viaja, si lleva algo escrito. */
  readonly lleva?: string;
}
const RECORRIDOS = {
  'los-datos': {
    clase: 'dato',
    pasos: [
      { pieza: 'entra/m', lleva: 'm' },
      { pieza: 'lee', por: ['m-lee'], lleva: String(SALDO) },
      { pieza: 'resta', por: ['lee-resta', 'cuanto-resta'], lleva: String(RESTA) },
      { pieza: 'phi', por: ['resta-phi'], lleva: String(QUEDA) },
      { pieza: 'guarda', por: ['phi-guarda'], lleva: String(QUEDA) },
      { pieza: 'sale', por: ['phi-sale'], lleva: String(QUEDA) },
    ],
  },
  'el-control': {
    clase: 'permiso',
    pasos: [
      { pieza: 'entra/control' },
      { pieza: 'si', por: ['control-si'] },
      { pieza: 'si/negativo' },
      { pieza: 'si/positivo' },
      { pieza: 'junta', por: ['negativo-junta', 'positivo-junta'] },
      { pieza: 'guarda', por: ['junta-guarda'] },
    ],
  },
  'la-memoria': {
    clase: 'memoria',
    pasos: [
      { pieza: 'entra/memoria', lleva: `saldo ${String(SALDO)}` },
      { pieza: 'lee', por: ['memoria-lee'], lleva: String(SALDO) },
      { pieza: 'guarda', por: ['memoria-guarda'], lleva: `saldo ${String(QUEDA)}` },
      { pieza: 'sale', por: ['guarda-sale'], lleva: `saldo ${String(QUEDA)}` },
    ],
  },
} as const satisfies Record<string, { clase: Clase; pasos: readonly Paso[] }>;
type Recorrido = keyof typeof RECORRIDOS;

export interface Estado {
  readonly recorrido: Recorrido | null;
  readonly paso: number;
}
export const REPOSO: Estado = { recorrido: null, paso: 0 };
const pasosDe = (recorrido: Recorrido): readonly Paso[] => RECORRIDOS[recorrido].pasos;
export const estadoDelPaso = ((nombre, paso) => {
  const recorrido = suRecorrido(RECORRIDOS, nombre);
  // Un paso que no está es un error, y se dice al pedirlo.
  suPaso(pasosDe(recorrido), paso);
  return { recorrido, paso };
}) satisfies EstadoDelPaso<Estado>;

const andados = ({ recorrido, paso }: Estado): readonly Paso[] =>
  recorrido === null ? [] : pasosDe(recorrido).slice(0, paso + 1);

/** Lo del paso en el que se está, encendido del todo, y lo de los anteriores, a medias. */
const luzDe = (enCualesEsta: readonly boolean[]): number =>
  enCualesEsta.at(-1) === true ? 1 : enCualesEsta.includes(true) ? 0.35 : 0;

/* ---- El tablero ---- */

const ALTO = 1.2;
const CUERPO = 1.75;
/** Al despiezarla, cada columna se separa de la anterior. */
const apartado = (x: number): Mas => ({ aparte: [x * 0.12, 0, 0] });

function bloque(id: Id, estado: Estado): Solido {
  const { texto, x, z, ancho, fondo = FONDO, cuerpo = CUERPO, material } = bloqueDe(id);
  const chico = fondo < FONDO;
  return caja(id, id, [x, 0, z], [ancho, ALTO, fondo], material, {
    ...apartado(x),
    luz: luzDe(andados(estado).map(({ pieza }) => pieza === id)),
    // Lo que viaja se para delante del nombre.
    impresos: [letra(texto, chico ? 1.6 : cuerpo, chico ? [-0.8, 0] : [0, -1.45])],
  });
}

function cable(id: IdDeCable, estado: Estado): readonly Solido[] {
  const { de, a, clase, sale, llega, arco = 1.2 }: Cable = CABLES[id];
  const [desde, hasta] = [bloqueDe(de), bloqueDe(a)];
  const { radio, material } = HECHURA[clase];
  return flecha(
    `cable/${id}`,
    a,
    [desde.x + sale[0], ALTO, desde.z + sale[1]],
    [hasta.x + llega[0], ALTO + radio * 1.4, hasta.z + llega[1]],
    { radio, arco, material },
    {
      ...apartado((desde.x + hasta.x) / 2),
      luz: luzDe(andados(estado).map(({ por = [] }) => por.includes(id))),
    },
  );
}

/* ---- Lo que viaja ---- */

/** El sitio de un bloque en el que se para lo que viaja. */
const encimaDe = (id: Id): V3 => {
  const { x, z, fondo = FONDO } = bloqueDe(id);
  return fondo < FONDO ? [x + 0.9, ALTO, z] : [x, ALTO, z + 1.3];
};

/** Un número en su ficha, o lo que hay en la memoria en su tarjeta. Si no se ve, espera dentro del bloque. */
function apuntado(id: string, [x, y, z]: V3, texto: string, luz: number, seVe: boolean): Solido {
  const esTarjeta = texto.length > 2;
  const mide: V3 = seVe ? [esTarjeta ? 6.8 : 2.6, 0.4, 2.1] : [0.5, 0.3, 0.5];
  const comun = {
    id,
    en: [esTarjeta ? x + 0.45 : x, seVe ? y : 0.3, z],
    mide,
    luz,
    impresos: seVe ? [letra(texto, esTarjeta ? 1.5 : 1.6)] : [],
  } as const;
  return esTarjeta
    ? { ...comun, forma: 'caja', material: 'papel' }
    : { ...comun, forma: 'cilindro', material: 'oro' };
}

/** De cada paso queda lo que se ha sacado en él. Sale del bloque anterior. */
function valores(estado: Estado): readonly Solido[] {
  return (['los-datos', 'la-memoria'] as const).flatMap((recorrido) => {
    const pasos: readonly Paso[] = RECORRIDOS[recorrido].pasos;
    return pasos.map(({ pieza, lleva = '' }, i) => {
      const seVe = estado.recorrido === recorrido && i <= estado.paso;
      const donde = seVe ? pieza : (pasos[i - 1]?.pieza ?? pieza);
      const luz = seVe ? (i === estado.paso ? 1 : 0.35) : 0;
      return apuntado(`valor/${recorrido}/${String(i)}`, encimaDe(donde), lleva, luz, seVe);
    });
  });
}

/** El permiso es uno solo, y va de un sitio a otro. */
function permiso(estado: Estado): Solido {
  const aqui = estado.recorrido === 'el-control' ? andados(estado).at(-1) : undefined;
  const [x, y, z] = encimaDe(aqui?.pieza ?? 'entra/control');
  const lado = aqui === undefined ? 0.4 : 1.5;
  return {
    id: 'permiso',
    forma: 'esfera',
    en: [x, aqui === undefined ? 0.3 : y, z],
    mide: [lado, lado, lado],
    material: 'laca',
    luz: aqui === undefined ? 0 : 1,
  };
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  // Las cuatro salidas de la entrada van en una misma placa.
  caja('entra', 'entra', [-20.6, -0.4, 0], [10.4, 0.4, 25.4], 'carton', apartado(-20.6)),
  ...IDS.map((id) => bloque(id, estado)),
  ...Object.keys(CABLES)
    .filter((id): id is IdDeCable => id in CABLES)
    .flatMap((id) => cable(id, estado)),
  ...valores(estado),
  permiso(estado),
  // Lo que se va a restar está ahí desde el principio.
  apuntado('valor/cuanto', encimaDe('entra/cuanto'), String(CUANTO), 0, estado.recorrido === 'los-datos'),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 50 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
