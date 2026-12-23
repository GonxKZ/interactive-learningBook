/**
 * Los dos espacios, sus dos tablas y la memoria, en sólidos.
 *
 * Los espacios, las tablas y el núcleo no tienen cuerpo: van de papel. La MMU y la RAM, de silicio. La única luz es
 * la del dato, y es la de las dos `x`. Los tamaños no están a escala, y la lámina lo dice.
 *
 * Las dos tablas son iguales y están en espejo, con el marco del lado de dentro, para que ningún hilo cruce por
 * delante de lo que hay que leer. Lo que está atado por un hilo no se aparta; se aparta lo que lo tapa.
 */
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Montaje, Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export const RECORRIDOS = ['el-padre-lee-x', 'el-hijo-lee-x', 'el-mismo-codigo'] as const;

export interface Estado {
  readonly recorrido: (typeof RECORRIDOS)[number];
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'el-padre-lee-x', paso: null };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) => ({
  recorrido: suRecorrido(RECORRIDOS, recorrido),
  paso: suNumero(pasosDe(lamina, recorrido), paso),
})) satisfies EstadoDelPaso<Estado>;

type Quien = 'padre' | 'hijo';

/** Una hoja tumbada se pone de pie, con la letra mirando a quien lee. */
const DE_PIE: V3 = [90, 0, 0];

/** `fuera` es hacia dónde queda el borde de la lámina. */
const LADOS: Readonly<
  Record<Quien, { readonly tira: number; readonly tabla: number; readonly fuera: 1 | -1 }>
> = {
  padre: { tira: -21, tabla: -11, fuera: -1 },
  hijo: { tira: 21, tabla: 11, fuera: 1 },
};

const impreso = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): readonly Impreso[] => [
  { texto, en, cuerpo, letra: 'codigo' },
];

/** Zonas de la tira, de abajo arriba, como las direcciones. En las dos primeras cabe debajo la dirección. */
const ZONAS = [
  { id: 'codigo', alto: 6.4, mide: 3.6, texto: 'main', sube: 0.9, tono: 0.1 },
  { id: 'x', alto: 10.4, mide: 3.6, texto: 'x', sube: 0.9, tono: 0.4 },
  { id: 'hueco', alto: 14.7, mide: 4.4, texto: '', sube: 0, tono: -0.7 },
  { id: 'biblioteca', alto: 18.7, mide: 2.8, texto: 'printf', sube: 0, tono: 0.1 },
  { id: 'pila', alto: 21.9, mide: 2.8, texto: 'pila', sube: 0, tono: 0.1 },
  { id: 'mitad-del-nucleo', alto: 25.6, mide: 3.8, texto: 'ffff8000…', sube: 0, tono: -0.35 },
] as const;

/** Al padre le falta el permiso de escribir. Se lo quitó `fork`, y desde entonces no ha escrito. */
const LINEAS = [
  { id: 'linea-codigo', alto: 8, texto: '555555555', permisos: { padre: 'r-x', hijo: 'r-x' } },
  { id: 'linea-x', alto: 11.5, texto: '555555558', permisos: { padre: 'r--', hijo: 'rw-' } },
  { id: 'linea-vacia', alto: 15, texto: 'vacía', permisos: null },
] as const;

const MARCO: V3 = [3.4, 0.7, 3.4];
const SUELO = 1;
/** Centro de la base de cada marco con nombre. Delante, los tres a los que llegan las dos tablas. */
const MARCOS = {
  xDelPadre: { id: 'ram/marco-x-padre', en: [-4, SUELO, 15], texto: '1' },
  codigo: { id: 'ram/marco-codigo', en: [0, SUELO, 15], texto: 'main' },
  xDelHijo: { id: 'ram/marco-x-hijo', en: [4, SUELO, 15], texto: '2' },
  biblioteca: { id: 'ram/marco-biblioteca', en: [12, SUELO, 11], texto: 'printf' },
  tablas: { id: 'ram/marcos-de-tablas', en: [-8, SUELO, 11], texto: 'tablas' },
  libre: { id: 'ram/marco-libre', en: [-16, SUELO, 15], texto: 'libre' },
} as const satisfies Readonly<
  Record<string, { readonly id: string; readonly en: V3; readonly texto: string }>
>;
type Marco = (typeof MARCOS)[keyof typeof MARCOS];

function marco({ id, en, texto }: Marco, luz?: number): Solido {
  const esUnDato = texto.length === 1;
  const estaLibre = id === MARCOS.libre.id;
  return {
    id,
    pieza: id,
    forma: 'caja',
    en,
    mide: MARCO,
    material: 'silicio',
    // Los que tienen algo, claros, y el libre, apagado.
    tono: estaLibre ? -0.5 : 0.9,
    ...(luz === undefined ? {} : { luz }),
    impresos: [
      {
        texto,
        en: esUnDato ? [-0.9, 0.2] : [0, 0.9],
        cuerpo: esUnDato ? 1.8 : 0.88,
        letra: 'codigo',
        tinta: estaLibre ? 'claro' : 'tinta',
      },
    ],
  };
}

function encimaDe({ en: [x, y, z] }: Marco): V3 {
  return [x, y + MARCO[1], z];
}

const hilo = (id: string, pieza: string, en: V3, hasta: V3, arco = 2.5): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.09,
  arco,
  material: 'papel',
  tono: 0.4,
});

function espacio(quien: Quien): readonly Solido[] {
  const { tira, fuera } = LADOS[quien];
  return [
    {
      id: quien,
      pieza: quien,
      forma: 'caja',
      en: [tira, 17.3, 0],
      mide: [8.6, 0.25, 26.4],
      giro: DE_PIE,
      material: 'papel',
      aparte: [fuera * 2, 0, -2],
      turno: 0,
      impresos: [{ texto: quien, en: [0, -11.6], cuerpo: 1.7 }],
    },
    ...ZONAS.map(({ id, alto, mide, texto, sube, tono }, i): Solido => ({
      id: `${quien}/${id}`,
      pieza: `${quien}/${id}`,
      forma: 'caja',
      en: [tira, alto, 0.25],
      mide: [7.8, id === 'hueco' ? 0.04 : 0.3, mide],
      giro: DE_PIE,
      material: 'papel',
      tono,
      aparte: [fuera * 2, 0, id === 'hueco' ? -1 : 2],
      turno: 0.1 + i * 0.03,
      ...(texto === '' ? {} : { impresos: impreso(texto, 1.2, [0, -sube]) }),
    })),
  ];
}

function tabla(quien: Quien): readonly Solido[] {
  const { tabla: x, fuera } = LADOS[quien];
  const nombre = `tabla-${quien}`;
  const campo = (linea: string, cual: string, lugar: number, ancho: number, texto: string): Solido => {
    const alto = LINEAS.find(({ id }) => id === linea)?.alto ?? 0;
    return {
      id: `${nombre}/${linea}/${cual}`,
      // De la línea del código no se cuentan sus partes, así que tocarlas lleva a la línea.
      pieza: linea === 'linea-x' ? `${nombre}/${linea}/${cual}` : `${nombre}/${linea}`,
      forma: 'caja',
      en: [x - fuera * lugar, alto, 3.45],
      mide: [ancho, 0.2, 2.5],
      giro: DE_PIE,
      material: 'papel',
      tono: cual === 'marco' ? 0.7 : -0.1,
      impresos: impreso(texto, cual === 'marco' ? 0.76 : 0.95),
    };
  };
  const sale = (alto: number): V3 => [x - fuera * 5.2, alto, 3.7];
  return [
    {
      id: nombre,
      pieza: nombre,
      forma: 'caja',
      en: [x, 13, 3],
      mide: [11, 0.25, 14.4],
      giro: DE_PIE,
      material: 'carton',
      impresos: [{ texto: `tabla del ${quien}`, en: [0, -5.4], cuerpo: 1.15 }],
    },
    ...LINEAS.map(({ id, alto, texto }): Solido => ({
      id: `${nombre}/${id}`,
      pieza: `${nombre}/${id}`,
      forma: 'caja',
      en: [x, alto, 3.25],
      mide: [10.4, 0.2, 3],
      giro: DE_PIE,
      material: 'papel',
      tono: id === 'linea-vacia' ? -0.5 : 0.2,
      impresos: impreso(texto, 0.88, [fuera * 2.5, 0]),
    })),
    ...LINEAS.flatMap(({ id, permisos }) =>
      permisos === null
        ? []
        : [campo(id, 'permisos', 1.25, 2.2, permisos[quien]), campo(id, 'marco', 3.8, 2.7, 'marco')],
    ),
    hilo(`${nombre}/hilo-codigo`, `${nombre}/linea-codigo`, sale(8), encimaDe(MARCOS.codigo)),
    hilo(`${nombre}/hilo-x`, `${nombre}/linea-x/marco`, sale(11.5), encimaDe(deX(quien))),
  ];
}

const deX = (quien: Quien): Marco => (quien === 'padre' ? MARCOS.xDelPadre : MARCOS.xDelHijo);

const QUIETOS: readonly Solido[] = [
  ...espacio('padre'),
  ...espacio('hijo'),
  ...tabla('padre'),
  ...tabla('hijo'),
  {
    id: 'mmu',
    pieza: 'mmu',
    forma: 'caja',
    en: [0, 12.2, 1.6],
    mide: [8.8, 1.8, 13],
    giro: DE_PIE,
    material: 'silicio',
    impresos: [{ texto: 'MMU', en: [0, -5], cuerpo: 1.4, tinta: 'claro' }],
  },
  {
    id: 'nucleo',
    pieza: 'nucleo',
    forma: 'caja',
    en: [0, 25.4, -2],
    mide: [12.4, 0.6, 5],
    giro: DE_PIE,
    material: 'carton',
    aparte: [0, 3, 0],
    turno: 0.3,
    impresos: [
      { texto: 'núcleo del', en: [0, -0.9], cuerpo: 1.15 },
      { texto: 'sistema operativo', en: [0, 0.9], cuerpo: 1.15 },
    ],
  },
  {
    id: 'ram',
    pieza: 'ram',
    forma: 'caja',
    en: [0, 0, 13],
    mide: [45, SUELO, 9],
    material: 'silicio',
    tono: -0.2,
    aparte: [0, -4, 0],
    turno: 0.9,
  },
  {
    id: 'ram/celdas',
    pieza: 'ram',
    forma: 'caja',
    en: [-20, SUELO, 11],
    // Algo menores que los marcos con nombre, que se apoyan encima de la suya.
    mide: [3, 0.25, 3],
    material: 'silicio',
    aparte: [0, -2, 0],
    turno: 0.8,
    copias: { cuantas: [11, 1, 2], paso: [4, 0, 4] },
  },
  marco(MARCOS.biblioteca),
  marco(MARCOS.tablas),
  marco(MARCOS.libre),
];

/** Lo que se lee en cada recorrido, con las direcciones de `misma-direccion`. */
const LEE = {
  x: { pagina: '555555558', posicion: '010' },
  codigo: { pagina: '555555555', posicion: '189' },
} as const;

/** Dónde se posa el papelito al llegar a una pieza. Nunca encima de lo que hay que leer en ella. */
function sitio(pieza: string, turno: Quien): V3 {
  const { tira, tabla: x } = LADOS[turno];
  if (pieza.startsWith('mmu')) return [0, 15.4, 3.8];
  if (pieza.startsWith('tabla-')) return [x, pieza.endsWith('codigo') ? 9.75 : 13.25, 4];
  const suyo = Object.values(MARCOS).find(({ id }) => pieza === id);
  if (suyo !== undefined) return [suyo.en[0], -0.6, 18.4];
  return [tira, pieza.endsWith('codigo') ? 5.6 : 9.6, 1];
}

interface Momento {
  /** La pieza de la que habla el paso. En reposo, la `x` del padre, que es por donde se empieza. */
  readonly pieza: string;
  readonly turno: Quien;
  readonly lee: keyof typeof LEE;
}

function momento({ recorrido, paso }: Estado): Momento {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
  const lee = recorrido === 'el-mismo-codigo' ? 'codigo' : 'x';
  const de = (pieza: string): Quien | undefined =>
    pieza.includes('hijo') ? 'hijo' : pieza.includes('padre') ? 'padre' : undefined;
  const hasta = pasos.slice(0, (paso ?? 0) + 1).map(({ pieza }) => pieza);
  const turno = hasta.reduce<Quien>((quien, pieza) => de(pieza) ?? quien, 'padre');
  return { pieza: hasta.at(-1) ?? 'padre/x', turno, lee };
}

function loQueCambia({ pieza, turno, lee }: Momento, enReposo: boolean): readonly Solido[] {
  const { tabla: x, fuera } = LADOS[turno];
  const { pagina, posicion } = LEE[lee];
  /** Encendido, lo que se está leyendo. En reposo, las dos `x`, que es lo que hay que ver. */
  const luzDeX = (quien: Quien): number => (enReposo || (lee === 'x' && quien === turno) ? 1 : 0.2);
  const placa = (id: string, en: V3, ancho: number, texto: string, tono: number): Solido => ({
    id,
    pieza: id,
    forma: 'caja',
    en,
    mide: [ancho, 0.2, 2.2],
    giro: DE_PIE,
    material: 'papel',
    tono,
    aparte: [0, 0, 1.6],
    turno: 0.66,
    impresos: impreso(texto, 0.85),
  });
  return [
    placa('mmu/numero-de-pagina', [-1.5, 13.2, 3.4], 5.2, pagina, 0.2),
    placa('mmu/posicion', [2.75, 13.2, 3.4], 2.7, posicion, -0.3),
    {
      id: 'mmu/raiz',
      pieza: 'mmu/raiz',
      forma: 'caja',
      en: [0, 9, 3.4],
      mide: [7.4, 0.4, 2.6],
      giro: DE_PIE,
      material: 'cobre',
    },
    {
      // Va sobre papel. El cobre de pie queda en sombra, y encima no se lee ninguna de las dos tintas.
      id: 'mmu/raiz/turno',
      pieza: 'mmu/raiz',
      forma: 'caja',
      en: [0, 9, 3.75],
      mide: [6.6, 0.15, 1.8],
      giro: DE_PIE,
      material: 'papel',
      tono: 0.4,
      impresos: impreso(`turno: ${turno}`, 0.9),
    },
    hilo('mmu/hilo-raiz', 'mmu/raiz', [fuera * 3.5, 10, 3.9], [x - fuera * 5.2, 18.4, 3.4], 0.6),
    marco(MARCOS.xDelPadre, luzDeX('padre')),
    marco(MARCOS.xDelHijo, luzDeX('hijo')),
    marco(MARCOS.codigo, lee === 'codigo' && !enReposo ? 1 : undefined),
    {
      id: 'direccion',
      pieza,
      forma: 'caja',
      en: sitio(pieza, turno),
      mide: [7.8, 0.15, 1.5],
      giro: DE_PIE,
      material: 'papel',
      tono: 0.7,
      ...(pieza.endsWith('/x') || pieza.endsWith('/codigo')
        ? { aparte: [fuera * 2, 0, 2] as const, turno: 0.15 }
        : {}),
      impresos: [
        {
          texto: pieza.startsWith('ram/') ? `marco + ${posicion}` : `0x${pagina}${posicion}`,
          en: [0, 0],
          cuerpo: 0.85,
          tinta: 'acento',
          letra: 'codigo',
        },
      ],
    },
  ];
}

export function montaje(estado: Estado): Montaje {
  return {
    metros: 0.01,
    pose: { mira: [0, 13.6, 5], distancia: 88, grados: -6, altura: 18 },
    solidos: [...QUIETOS, ...loQueCambia(momento(estado), estado.paso === null)],
  };
}

/**
 * En una página estrecha no cabe todo a un tamaño que se pueda leer ni tocar. Se mira de cerca la pieza del paso, y
 * en reposo, la mitad del padre.
 */
export function poseEstrecha(estado: Estado): Pose {
  if (estado.paso === null) return { mira: [-11.5, 13, 4], distancia: 50, grados: -8, altura: 16 };
  const { pieza, turno } = momento(estado);
  const [x, y, z] = sitio(pieza, turno);
  return { mira: [x * 0.85, Math.max(6, y), z], distancia: 36, grados: -8, altura: 16 };
}
