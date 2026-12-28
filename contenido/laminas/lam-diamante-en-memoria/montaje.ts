/**
 * Las dos celdas a la misma escala, un byte debajo de otro, y delante lo que hace falta de las tablas de la segunda. Las
 * distancias son listones que miden lo que dicen: el de 24 bytes llega del principio de la celda a su `id`.
 *
 * Los sitios son los del volcado de GCC de `repetida.cpp` y `compartida.cpp`. Donde no hay nada es relleno.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Mira =
  'repetida/nodo/id' | 'repetida/observador/id' | 'compartida/nodo' | 'compartida/id' | 'tabla/desde-el-nodo';

export interface Estado {
  readonly mira: Mira | null;
  /** Qué distancias se han puesto ya. En la celda sin `virtual`, desde cada base; en la otra, las de la tabla. */
  readonly fijas: readonly ('nodo' | 'observador')[];
  readonly deLaTabla: readonly ('nodo' | 'observador')[];
  /** Hasta qué tabla se ha llegado. */
  readonly tablas: readonly ('nodo' | 'observador')[];
}

const LAS_DOS = ['nodo', 'observador'] as const;
const NADA = { fijas: [], deLaTabla: [], tablas: [] } as const;
export const REPOSO: Estado = { mira: null, fijas: LAS_DOS, deLaTabla: LAS_DOS, tablas: LAS_DOS };
export const estadoDelPaso = pasosDe<Estado>({
  'dos-copias': [
    { ...NADA, mira: 'repetida/nodo/id', fijas: ['nodo'] },
    { ...NADA, mira: 'repetida/observador/id', fijas: LAS_DOS },
    { mira: 'compartida/id', fijas: LAS_DOS, deLaTabla: LAS_DOS, tablas: LAS_DOS },
  ],
  'llegar-al-id': [
    { ...NADA, mira: 'repetida/nodo/id', fijas: ['nodo'] },
    { ...NADA, mira: 'compartida/nodo', tablas: ['nodo'] },
    { ...NADA, mira: 'tabla/desde-el-nodo', tablas: ['nodo'], deLaTabla: ['nodo'] },
    { ...NADA, mira: 'compartida/id', tablas: ['nodo'], deLaTabla: ['nodo'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const BYTE = 1.1;
const JUNTA = 0.12;
const PRINCIPIO = -20 * BYTE;
/** El centro de unos bytes, a lo ancho. */
const enElByte = (desde: number, bytes = 0): number => PRINCIPIO + (desde + bytes / 2) * BYTE;
const Z = { repetida: -8.2, compartida: 1.6, tabla: 10.6 } as const;
const FONDO = 3;
const ALTO = 1.2;

interface Trozo {
  readonly id: string;
  readonly pieza: string;
  readonly texto: string;
  readonly desde: number;
  readonly bytes: number;
  readonly material?: Material;
  /** Lo que tiene debajo: el suelo de la celda o la bandeja de su base. */
  readonly apoyo: number;
  readonly mas?: Mas;
}

const trozo = (
  z: number,
  luz: number,
  { id, pieza, texto, desde, bytes, material = 'papel', apoyo, mas = {} }: Trozo,
): Solido =>
  caja(
    id,
    pieza,
    [enElByte(desde, bytes), apoyo, z],
    [bytes * BYTE - JUNTA, ALTO + (luz === 1 ? 0.35 : 0), FONDO],
    material,
    { impresos: [letra(texto, 1.3)], luz, ...mas },
  );

/** Los números de los bytes en los que empieza algo, en el borde de delante. */
const cotas = (id: string, pieza: string, z: number, cuales: readonly number[]): readonly Solido[] =>
  cuales.map((byte) =>
    tarjeta(`${id}-${String(byte)}`, pieza, [enElByte(byte) + 1.1, SUELO, z + 2.6], {
      renglones: [String(byte)],
      cuerpo: 1.25,
      ancho: 2.2,
      grosor: 0.05,
      material: 'carton',
      letra: 'interfaz',
    }),
  );

interface Liston {
  readonly id: string;
  readonly pieza: string;
  readonly desde: number;
  readonly bytes: number;
  readonly z: number;
  readonly puesto: boolean;
  readonly luz: number;
}

/**
 * Una distancia, puesta donde se mide. Mientras no se ha puesto espera recogida en su principio. El número va en la
 * punta, que es adonde se quería llegar.
 */
function liston({ id, pieza, desde, bytes, z, puesto, luz }: Liston): Solido {
  const largo = bytes * BYTE - JUNTA;
  return caja(
    id,
    pieza,
    [enElByte(desde, puesto ? bytes : 0.2), 0, z],
    puesto ? [largo, 0.7, 1.6] : [0.1, 0.05, 0.1],
    'oro',
    {
      luz: puesto ? luz : 0,
      impresos: puesto ? [letra(`+${String(bytes)}`, 1.25, [largo / 2 - 2, 0], { letra: 'interfaz' })] : [],
    },
  );
}

const BASES = {
  nodo: { desde: 0, id: '1', turno: 0.2 },
  observador: { desde: 16, id: '2', turno: 0.35 },
} as const;
type Base = keyof typeof BASES;

function deUnaBase(base: Base, { mira, fijas }: Estado): readonly Solido[] {
  const { desde, id, turno } = BASES[base];
  const suyo = `repetida/${base}`;
  const mirado = mira === `${suyo}/id`;
  const mas = { aparte: [0, 4, 0], turno } as const;
  const campos = [
    trozo(Z.repetida, 0, {
      id: `repetida-${base}-vptr`,
      pieza: suyo,
      texto: 'vptr',
      desde,
      bytes: 8,
      apoyo: 2 * SUELO,
      mas,
    }),
    trozo(Z.repetida, mirado ? 1 : 0, {
      id: `repetida-${base}-id`,
      pieza: `${suyo}/id`,
      texto: `id ${id}`,
      desde: desde + 8,
      bytes: 4,
      material: 'cobre',
      apoyo: 2 * SUELO,
      mas,
    }),
  ];
  return [
    // Ocupa sus dieciséis bytes, con los cuatro que no usa nadie.
    tarjeta(
      `repetida-${base}`,
      suyo,
      [enElByte(desde, 16), SUELO, Z.repetida],
      { renglones: [], ancho: 16 * BYTE - JUNTA, fondo: FONDO + 0.4, grosor: SUELO, material: 'aluminio' },
      { aparte: [0, 2.4, 0], turno },
    ),
    ...campos,
    liston({
      id: `fija-${base}`,
      pieza: suyo,
      desde,
      bytes: 8,
      z: Z.repetida + 4.4,
      puesto: fijas.includes(base),
      luz: mirado ? 1 : 0,
    }),
  ];
}

const titulo = (id: string, z: number, texto: string): Solido =>
  tarjeta(`titulo-${id}`, id, [enElByte(0) + 8.8, SUELO, z - 3.85], {
    renglones: [texto],
    cuerpo: 1.35,
    ancho: 17.6,
    grosor: 0.2,
    letra: 'interfaz',
  });

const repetida = (estado: Estado): readonly Solido[] => [
  titulo('repetida', Z.repetida, 'sin virtual, 40 bytes'),
  ...deUnaBase('nodo', estado),
  ...deUnaBase('observador', estado),
  trozo(Z.repetida, 0, {
    id: 'repetida-guardado',
    pieza: 'repetida',
    texto: 'guardado',
    desde: 32,
    bytes: 8,
    apoyo: SUELO,
    mas: { aparte: [0, 1.2, 0], turno: 0.5 },
  }),
  ...cotas('repetida', 'repetida', Z.repetida, [0, 8, 16, 24, 32]),
];

/** Los cuatro trozos de la celda con la base compartida. */
const COMPARTIDA = [
  { id: 'nodo', texto: 'vptr', desde: 0, bytes: 8 },
  { id: 'observador', texto: 'vptr', desde: 8, bytes: 8 },
  { id: 'guardado', texto: 'guardado', desde: 16, bytes: 8 },
  { id: 'id', texto: 'id 1', desde: 24, bytes: 4 },
] as const;

const compartida = ({ mira, deLaTabla }: Estado): readonly Solido[] => [
  titulo('compartida', Z.compartida, 'con virtual, 32 bytes'),
  ...COMPARTIDA.map(({ id, ...resto }) =>
    trozo(Z.compartida, mira === `compartida/${id}` ? 1 : 0, {
      ...resto,
      id: `compartida-${id}`,
      pieza: `compartida/${id}`,
      material: id === 'id' ? 'cobre' : 'papel',
      apoyo: SUELO,
      mas: { aparte: [0, 0.7, 0], turno: 0.6 },
    }),
  ),
  ...cotas('compartida', 'compartida', Z.compartida, [0, 8, 16, 24]),
  ...LAS_DOS.map((base, i) =>
    liston({
      id: `distancia-${base}`,
      pieza: `tabla/desde-el-${base}`,
      desde: 8 * i,
      bytes: 24 - 8 * i,
      z: Z.compartida + 4.4 + 1.6 * i,
      puesto: deLaTabla.includes(base),
      luz: deLaTabla.includes(base) && (mira === 'tabla/desde-el-nodo' || mira === 'compartida/id') ? 1 : 0,
    }),
  ),
];

/**
 * De cada tabla, el número y, justo detrás, adonde señala el puntero oculto. La flecha sale de donde no tape ningún
 * byte: `sale` se cuenta desde el principio de la celda.
 */
const TABLAS = {
  nodo: { x: -17.6, numero: 24, sale: 6.2 },
  observador: { x: 0.4, numero: 16, sale: 10.4 },
} as const;

function tabla({ mira, tablas }: Estado): readonly Solido[] {
  return LAS_DOS.flatMap((base) => {
    const { x, numero, sale } = TABLAS[base];
    const pieza = `tabla/desde-el-${base}`;
    const luz = mira === pieza ? 1 : 0;
    const mas = { aparte: [0, 0.6, 2.4], turno: 0.8 } as const;
    const alto = SUELO + 0.9;
    return [
      tarjeta(
        `numero-${base}`,
        pieza,
        [x - 3.1, SUELO, Z.tabla],
        {
          renglones: [String(numero)],
          cuerpo: 1.5,
          ancho: 6,
          fondo: 2.6,
          grosor: luz === 1 ? 1.3 : 0.9,
          material: 'cobre',
        },
        { luz, ...mas },
      ),
      tarjeta(
        `funciones-${base}`,
        'tabla',
        [x + 5.8, SUELO, Z.tabla],
        {
          renglones: ['resto de su tabla'],
          cuerpo: 0.95,
          ancho: 11.4,
          fondo: 2.6,
          grosor: 0.9,
          letra: 'interfaz',
        },
        mas,
      ),
      ...flecha(
        `vptr-${base}`,
        `compartida/${base}`,
        [enElByte(sale), SUELO + ALTO, Z.compartida + 1.2],
        [x + 0.6, alto, Z.tabla - 0.9],
        { radio: 0.14, arco: 1.4, tendida: tablas.includes(base) },
        {
          aparte: [0, 0.7, 1],
          turno: 0.7,
          ...((tablas.length === 2 || mira === 'compartida/id') && { luz: 0.4 }),
        },
      ),
    ];
  });
}

const partes = (estado: Estado) => ({
  repetida: repetida(estado),
  compartida: compartida(estado),
  tabla: tabla(estado),
});

/** Los suelos se miden en reposo y sin lo que va por fuera, que son los listones y las flechas. */
const enReposo = partes(REPOSO);
const SUELOS = (['repetida', 'compartida', 'tabla'] as const).map((cual) =>
  bandeja(
    `suelo-${cual}`,
    cual,
    enReposo[cual].filter(({ forma, en: [, y] }) => forma === 'caja' && y > 0),
    { margen: 0.4, grosor: SUELO },
  ),
);

const todo = (estado: Estado): readonly Solido[] => [...SUELOS, ...Object.values(partes(estado)).flat()];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
