/**
 * La tabla de renombrado sobre la mesa.
 *
 * Hay las piezas que dicen las guías: dieciséis filas en la tabla y 224 registros físicos detrás, en 8 filas de 28.
 * Lo que se mueve son las chapas con el número de un registro. La de P6 sale de la lista de libres, va a la fila
 * de rax y se queda; la de P5 deja esa fila y, cuando la multiplicación se retira, vuelve a la lista. Al poner a
 * cero, la fila de rax recibe un 0 y de la lista no sale ninguna.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  readonly recorrido: 'el-mismo-nombre-dos-veces' | 'poner-a-cero';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'el-mismo-nombre-dos-veces', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(['el-mismo-nombre-dos-veces', 'poner-a-cero'], recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

/** Los pasos de «el-mismo-nombre-dos-veces» en los que cambia algo. */
const PASO = { coger: 2, apuntar: 3, encolar: 4, multiplicar: 5, terminar: 6, retirar: 7 } as const;
/** El de «poner-a-cero» en el que la fila de rax deja de nombrar un registro. */
const SE_APUNTA_EL_CERO = 1;

const impreso = (texto: string, cuerpo: number): readonly Impreso[] => [
  { texto, en: [0, 0], cuerpo, letra: 'codigo' },
];

const SUELO = 0.4;

const NOMBRES = [
  'rax',
  'rcx',
  'rdx',
  'rbx',
  'rsp',
  'rbp',
  'rsi',
  'rdi',
  ...Array.from({ length: 8 }, (_, cual) => `r${String(cual + 8)}`),
];
const TABLA = { x: -13, z: 0 };
const ALTO_DE_FILA = 1.35;
const zDeFila = (cual: number): number => TABLA.z + (cual - (NOMBRES.length - 1) / 2) * ALTO_DE_FILA;
const ANCHO_DE_NOMBRE = 4;
const xDeLaChapa = TABLA.x + 3.4;

const filaDe = (nombre: string): 'fila-rax' | 'fila-rsi' | 'tabla' =>
  nombre === 'rax' ? 'fila-rax' : nombre === 'rsi' ? 'fila-rsi' : 'tabla';

/**
 * Las dos filas de las que se habla suben más que las otras. Desde donde se mira, subir también las llevaría encima
 * de la fila de detrás. Adelantándolas esto se quedan delante de su hueco, y lo que llevan apuntado va con ellas.
 */
const SE_ADELANTAN = 1.1;

const LA_TABLA: readonly Solido[] = [
  {
    id: 'tablero',
    pieza: 'tabla',
    forma: 'caja',
    en: [TABLA.x, 0, TABLA.z],
    mide: [12, SUELO, NOMBRES.length * ALTO_DE_FILA + 1],
    material: 'silicio',
    turno: 0.2,
  },
  ...NOMBRES.map((nombre, cual): Solido => ({
    id: `nombre-${nombre}`,
    pieza: filaDe(nombre),
    forma: 'caja',
    en: [TABLA.x - 2.8, SUELO, zDeFila(cual)],
    mide: [ANCHO_DE_NOMBRE, 0.3, ALTO_DE_FILA * 0.82],
    material: 'papel',
    tono: cual % 2 === 0 ? 0.1 : -0.1,
    aparte: filaDe(nombre) === 'tabla' ? [0, 1.2, 0] : [0, 2.6, SE_ADELANTAN],
    turno: 0.22 + 0.005 * cual,
    impresos: impreso(nombre, 0.99),
  })),
];

const BANCO = { x: 10, z: -9, columnas: 28, filas: 8, paso: 0.95 };
/** Los registros que el recorrido nombra están los primeros del banco. */
const sitioDelRegistro = (cual: number): readonly [x: number, z: number] => [
  BANCO.x + ((cual % BANCO.columnas) - (BANCO.columnas - 1) / 2) * BANCO.paso,
  BANCO.z + (Math.floor(cual / BANCO.columnas) - (BANCO.filas - 1) / 2) * BANCO.paso,
];
const [BANCO_X, BANCO_Z] = sitioDelRegistro(0);

const EL_BANCO: readonly Solido[] = [
  {
    id: 'bandeja-del-banco',
    pieza: 'banco',
    forma: 'caja',
    en: [BANCO.x, 0, BANCO.z],
    mide: [BANCO.columnas * BANCO.paso + 1, SUELO, BANCO.filas * BANCO.paso + 1],
    material: 'silicio',
    tono: 0.1,
    turno: 0.5,
  },
  {
    id: 'registros',
    pieza: 'banco',
    forma: 'caja',
    en: [BANCO_X, SUELO, BANCO_Z],
    mide: [BANCO.paso * 0.72, 0.45, BANCO.paso * 0.72],
    material: 'carton',
    copias: { cuantas: [BANCO.columnas, 1, BANCO.filas], paso: [BANCO.paso, 0, BANCO.paso] },
    aparte: [0, 1.4, 0],
    turno: 0.55,
  },
];

const MULTIPLICADOR: V3 = [16, 0, 3];
const COLA: V3 = [5, 0, 3];
const RETIRO: V3 = [16, 0, 11.5];
const LIBRES: V3 = [3, 0, 11.5];

/** Entre la tabla y el banco, el sitio donde espera el registro que `rax` acaba de dejar. */
const ESPERA: V3 = [xDeLaChapa + 4.2, 0, zDeFila(0)];
const FONDO_DE_LA_ESPERA = 0.15;

const LO_DEMAS: readonly Solido[] = [
  {
    id: 'espera-del-viejo',
    pieza: 'registro-viejo',
    forma: 'caja',
    en: ESPERA,
    mide: [2.6, FONDO_DE_LA_ESPERA, 2.6],
    material: 'carton',
    aparte: [0, 1.6, 0],
    turno: 0.35,
  },
  {
    id: 'colas',
    pieza: 'cola',
    forma: 'caja',
    en: COLA,
    mide: [9, SUELO, 5],
    material: 'silicio',
    tono: 0.3,
    aparte: [0, 1, 0],
    turno: 0.65,
  },
  {
    id: 'etapas',
    pieza: 'multiplicador',
    forma: 'caja',
    en: [MULTIPLICADOR[0] - 2.8, 0, MULTIPLICADOR[2]],
    mide: [2.5, 1.3, 5],
    material: 'silicio',
    tono: 0.6,
    copias: { cuantas: [3, 1, 1], paso: [2.8, 0, 0] },
    aparte: [0, 2, 0],
    turno: 0.7,
  },
  {
    id: 'salida',
    pieza: 'retiro',
    forma: 'caja',
    en: RETIRO,
    mide: [8.5, SUELO, 4.4],
    material: 'cobre',
    aparte: [0, 1, 0],
    turno: 0.8,
  },
  {
    id: 'cinta-de-libres',
    pieza: 'libres',
    forma: 'caja',
    en: LIBRES,
    mide: [14, SUELO, 4.4],
    material: 'cobre',
    tono: 0.2,
    aparte: [0, 1, 0],
    turno: 0.4,
  },
];

const enLaCinta = (lugar: number): V3 => [LIBRES[0] - 5 + 2.5 * lugar, SUELO, LIBRES[2]];

function chapa(numero: number, pieza: string, en: V3, luz?: number): Solido {
  return {
    id: `chapa-${String(numero)}`,
    pieza,
    forma: 'cilindro',
    en,
    mide: [2.2, 0.4, 2.2],
    material: 'oro',
    ...(luz === undefined ? {} : { luz }),
    aparte: [0, 3, pieza === 'fila-rax' || pieza === 'fila-rsi' ? SE_ADELANTAN : 0],
    turno: 0.45,
    impresos: impreso(`P${String(numero)}`, 0.85),
  };
}

/** Lo que se apunta en la fila de rax al ponerlo a cero. No es un registro, y por eso no es una chapa redonda. */
const CERO: Solido = {
  id: 'cero',
  pieza: 'fila-rax',
  forma: 'caja',
  en: [xDeLaChapa, SUELO, zDeFila(0)],
  mide: [2.2, 0.4, 1.1],
  material: 'dato',
  luz: 0.8,
  aparte: [0, 3, SE_ADELANTAN],
  turno: 0.45,
  impresos: impreso('0', 0.85),
};

/** Dónde está el recorrido. Fuera de él se ve la mesa antes de que entre la instrucción. */
const instante = ({ recorrido, paso }: Estado): number =>
  recorrido === 'el-mismo-nombre-dos-veces' && paso !== null ? paso : 0;

const haCambiadoACero = ({ recorrido, paso }: Estado): boolean =>
  recorrido === 'poner-a-cero' && paso !== null && paso >= SE_APUNTA_EL_CERO;

function chapas(estado: Estado): readonly Solido[] {
  const ahora = instante(estado);
  const enRax: V3 = [xDeLaChapa, SUELO, zDeFila(0)];
  const esCero = haCambiadoACero(estado);
  const apuntado = ahora >= PASO.apuntar;
  const jubilada = apuntado || esCero;
  return [
    chapa(3, 'fila-rsi', [xDeLaChapa, SUELO, zDeFila(NOMBRES.indexOf('rsi'))]),
    // La vieja espera al lado de la fila hasta que se retira quien la jubiló.
    ahora >= PASO.retirar
      ? chapa(5, 'libres', enLaCinta(4), 0.6)
      : chapa(
          5,
          jubilada ? 'registro-viejo' : 'fila-rax',
          jubilada ? [ESPERA[0], FONDO_DE_LA_ESPERA, ESPERA[2]] : enRax,
        ),
    apuntado
      ? chapa(6, 'fila-rax', enRax, 0.6)
      : chapa(6, 'libres', enLaCinta(0), ahora >= PASO.coger ? 0.8 : undefined),
    ...[7, 8, 9].map((numero, lugar) => chapa(numero, 'libres', enLaCinta(lugar + 1))),
    ...(esCero ? [CERO] : []),
  ];
}

/** El registro que recibe el resultado, abierto encima del banco para ver su valor y su bit. */
function registroNuevo(ahora: number): readonly Solido[] {
  const lleno = ahora >= PASO.terminar;
  const [x, z] = [BANCO.x, BANCO.z + 6.6];
  return [
    {
      id: 'p6-abierto',
      pieza: 'registro-nuevo',
      forma: 'caja',
      en: [x, 0, z],
      mide: [13, SUELO, 2.4],
      material: 'carton',
      aparte: [0, 2, 0],
      turno: 0.6,
    },
    {
      id: 'p6-valor',
      pieza: 'valor',
      forma: 'caja',
      en: [x - 1.4, SUELO, z],
      mide: [9.2, 0.35, 1.8],
      material: lleno ? 'dato' : 'papel',
      ...(lleno ? { luz: 1 } : {}),
      aparte: [0, 3, 0],
      turno: 0.62,
      impresos: impreso(lleno ? '3 × rsi' : 'P6: vacío', 0.95),
    },
    {
      id: 'p6-listo',
      pieza: 'listo',
      forma: 'esfera',
      en: [x + 5, SUELO, z],
      mide: [1.3, 1.3, 1.3],
      material: lleno ? 'dato' : 'papel',
      ...(lleno ? { luz: 1 } : {}),
      aparte: [0, 3.4, 0],
      turno: 0.64,
    },
  ];
}

const SITIOS_DE_LA_INSTRUCCION = {
  entrada: [-13, 0, 14.5],
  cola: [COLA[0], SUELO, COLA[2]],
  multiplicador: [MULTIPLICADOR[0], 1.4, MULTIPLICADOR[2]],
  retiro: [RETIRO[0], SUELO, RETIRO[2]],
} as const satisfies Record<string, V3>;

function dondeEsta(ahora: number): keyof typeof SITIOS_DE_LA_INSTRUCCION {
  if (ahora >= PASO.retirar) return 'retiro';
  if (ahora >= PASO.multiplicar) return 'multiplicador';
  return ahora >= PASO.encolar ? 'cola' : 'entrada';
}

function instruccion({ recorrido, paso }: Estado): readonly Solido[] {
  const ahora = instante({ recorrido, paso });
  const sitio = dondeEsta(ahora);
  const [x, y, z] = SITIOS_DE_LA_INSTRUCCION[sitio];
  const dentro = sitio !== 'entrada';
  const [codigo, destino, operando] =
    recorrido === 'poner-a-cero'
      ? ['xor', 'eax', 'eax']
      : dentro
        ? ['P6 =', 'P5 ×', 'P3']
        : ['imul', 'rax', 'rsi'];
  const trozo = (id: string, pieza: string, texto: string, lugar: number, tono: number): Solido => ({
    id,
    pieza,
    forma: 'caja',
    en: [x + (lugar - 1) * 2.7, y + 0.3, z],
    mide: [2.6, 0.3, 1.7],
    material: 'papel',
    tono,
    aparte: [(lugar - 1) * 0.8, 2, 0],
    turno: 0.05 + 0.02 * lugar,
    impresos: impreso(texto, 0.9),
  });
  return [
    {
      id: 'instruccion',
      pieza: 'instruccion',
      forma: 'caja',
      en: [x, y, z],
      mide: [8.6, 0.3, 2.2],
      material: 'carton',
      aparte: [0, 1, 0],
      turno: 0,
    },
    trozo('codigo', dentro ? 'destino' : 'instruccion', codigo, 0, 0),
    trozo('destino', dentro ? 'operandos' : 'destino', destino, 1, 0.25),
    trozo('operando', 'operandos', operando, 2, -0.2),
  ];
}

const QUIETOS: readonly Solido[] = [...LA_TABLA, ...EL_BANCO, ...LO_DEMAS];

/** Entera en la pieza de la que se habla, y un rastro en las que ya se han recorrido. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const recorridas = paso === null ? [] : pasos.slice(0, paso + 1);
  return new Map(recorridas.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.7 : 0.1]));
}

export function montaje(estado: Estado): Montaje {
  const ahora = instante(estado);
  const luz = luces(estado);
  const conLuz = (solido: Solido): Solido => {
    const cuanta = solido.pieza === undefined ? undefined : luz.get(solido.pieza);
    return cuanta === undefined ? solido : { ...solido, luz: Math.max(cuanta, solido.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [1, 0.5, 1], distancia: 84, grados: -14, altura: 52 },
    solidos: [...QUIETOS, ...chapas(estado), ...registroNuevo(ahora), ...instruccion(estado)].map(conLuz),
  };
}
