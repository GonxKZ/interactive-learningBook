/**
 * Una centralita: cada puntero es un cable enchufado. Del puesto 3 sale uno hasta la `struct file`, de su `f_op` sale otro
 * hasta una tabla, y de la casilla de leer de esa tabla, otro hasta la máquina que sabe leer de un disco. Hay tres tablas,
 * una por clase de archivo, con las casillas en el mismo sitio. Qué máquina contesta depende solo de en cuál está
 * enchufado `f_op`.
 *
 * El programa está fuera del núcleo, un escalón más abajo. Lo leído vuelve hasta él por el canalón de delante.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** La pieza de la que se habla. */
  readonly en: string | null;
  /** Si el núcleo ha hecho ya la `struct file`. */
  readonly hecha: boolean;
  /** Si `f_op` lleva ya la dirección de la tabla. */
  readonly conTabla: boolean;
  /** Si el puesto 3 lleva ya a la `struct file`. */
  readonly enElTres: boolean;
  /** Dónde está el número. */
  readonly numero: 'programa' | 'puesto' | null;
  /** Dónde están los ocho bytes: aún en el disco, recién leídos o en la memoria del programa. */
  readonly bytes: 'en-el-disco' | 'leidos' | 'en-sitio';
  /** Lo que ha preparado la función de la casilla `open`. */
  readonly preparado: 'nada' | 'recien-hecho' | 'apuntado';
}

const ABIERTO: Estado = {
  en: null,
  hecha: true,
  conTabla: true,
  enElTres: true,
  numero: null,
  bytes: 'en-el-disco',
  preparado: 'nada',
};
/** En el papel, con la lectura ya hecha: así está todo a la vista. */
export const REPOSO: Estado = { ...ABIERTO, bytes: 'en-sitio' };

const LLAMANDO: Estado = { ...ABIERTO, numero: 'puesto' };
const SIN_ABRIR: Estado = { ...ABIERTO, hecha: false, conTabla: false, enElTres: false };
const NUEVA: Estado = { ...SIN_ABRIR, hecha: true };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-lectura': [
    { ...ABIERTO, en: 'programa/llamada', numero: 'programa' },
    { ...LLAMANDO, en: 'descriptores/tres' },
    { ...LLAMANDO, en: 'archivo' },
    { ...LLAMANDO, en: 'archivo/f-op' },
    { ...LLAMANDO, en: 'tabla/read-iter' },
    { ...LLAMANDO, en: 'funciones', bytes: 'leidos' },
    { ...LLAMANDO, en: 'programa/sitio', bytes: 'en-sitio' },
  ],
  'al-abrir': [
    { ...SIN_ABRIR, en: 'inodo' },
    { ...SIN_ABRIR, en: 'inodo/i-fop' },
    { ...NUEVA, en: 'archivo' },
    { ...NUEVA, en: 'archivo/f-op', conTabla: true },
    { ...NUEVA, en: 'tabla/open', conTabla: true, preparado: 'recien-hecho' },
    { ...NUEVA, en: 'archivo/private-data', conTabla: true, preparado: 'apuntado' },
    { ...ABIERTO, en: 'descriptores/tres', numero: 'programa', preparado: 'apuntado' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Los ocho primeros bytes de `leer.c`, que es lo que devuelve la primera lectura del capítulo. */
const LEIDOS = ['#', 'i', 'n', 'c', 'l', 'u', 'd', 'e'] as const;

/* ---- Tableros inclinados ---- */

/** Un tablero apoyado: el canto de abajo, en el suelo, y la cara vuelta hacia quien lee. */
interface Tablero {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly ancho: number;
  readonly alto: number;
}
/** Con la cámara a 40 grados de altura, a esta inclinación la letra se ve de frente. */
const GRADOS = 50;
const [SENO, COSENO] = [Math.sin((GRADOS * Math.PI) / 180), Math.cos((GRADOS * Math.PI) / 180)];
const TABLA = 0.3;
const TIRA = 0.15;

/** Un punto de su cara: a la derecha del centro, hacia arriba desde el canto de abajo y separado de ella. */
const enLaCara = ({ x, y, z }: Tablero, u: number, v: number, h = 0): V3 => [
  x + u,
  y + v * SENO + h * COSENO,
  z - v * COSENO + h * SENO,
];
const INCLINADA = { giro: [GRADOS, 0, 0] } as const satisfies Mas;

/** El tablero y lo que lo sujeta por detrás. */
function tablero(
  id: string,
  pieza: string,
  donde: Tablero,
  material: Material,
  mas: Mas = {},
): readonly Solido[] {
  const { x, y, z, ancho, alto } = donde;
  return [
    caja(id, pieza, enLaCara(donde, 0, alto / 2), [ancho, TABLA, alto], material, { ...INCLINADA, ...mas }),
    caja(
      `${id}/respaldo`,
      pieza,
      [x, y, z - alto * COSENO + 0.35],
      [ancho * 0.6, alto * SENO - 0.6, 0.3],
      material,
      mas,
    ),
  ];
}

/** Algo plano puesto sobre un tablero. */
const encima = (
  id: string,
  pieza: string | null,
  donde: Tablero,
  [u, v]: readonly [u: number, v: number],
  [ancho, alto]: readonly [ancho: number, alto: number],
  mas: Mas & { readonly material?: Material } = {},
): Solido => {
  const { material = 'papel', ...demas } = mas;
  return caja(id, pieza, enLaCara(donde, u, v, TABLA), [ancho, TIRA, alto], material, {
    ...INCLINADA,
    ...demas,
  });
};

const desde = (izquierda: number, texto: string, cuerpo: number, z = 0): Impreso =>
  letra(texto, cuerpo, [izquierda + anchoDeLetra(texto, cuerpo) / 2, z]);
const hasta = (derecha: number, texto: string, cuerpo: number, z = 0): Impreso =>
  letra(texto, cuerpo, [derecha - anchoDeLetra(texto, cuerpo) / 2, z]);
const enInterfaz = (impreso: Impreso): Impreso => ({ ...impreso, letra: 'interfaz' });

/** Un enchufe de un tablero, con su clavija si hay un cable. */
function enchufe(
  id: string,
  pieza: string,
  donde: Tablero,
  [u, v]: readonly [u: number, v: number],
  puesta: boolean,
  mas: Mas = {},
): readonly Solido[] {
  const suelo = TABLA + TIRA;
  return [
    {
      id,
      pieza,
      forma: 'vaso',
      en: enLaCara(donde, u, v, suelo),
      mide: [0.66, 0.12, 0.66],
      pared: 0.12,
      material: 'oro',
      ...INCLINADA,
      ...mas,
    },
    ...(puesta
      ? [
          {
            id: `${id}/clavija`,
            pieza,
            forma: 'cilindro',
            en: enLaCara(donde, u, v, suelo),
            mide: [0.4, 0.5, 0.4],
            material: 'cobre',
            ...INCLINADA,
            ...mas,
          } as const,
        ]
      : []),
  ];
}
/** De dónde sale el cable de un enchufe. */
const boca = (donde: Tablero, [u, v]: readonly [u: number, v: number]): V3 =>
  enLaCara(donde, u, v, TABLA + TIRA + 0.45);

/* ---- Medidas ---- */

const ESCALON = 0.6;
const NUCLEO = { izquierda: -13.1, derecha: 25.4, atras: -6.6, frente: 7 } as const;
/** El carril por el que vuelven los bytes, y donde está `sitio`. */
const CARRIL = 5.95;

const PROGRAMA: Tablero = { x: -18.7, y: 0, z: 1.6, ancho: 9, alto: 5.4 };
const DESCRIPTORES: Tablero = { x: -10.8, y: ESCALON, z: 3.4, ancho: 3.6, alto: 8.3 };
const ARCHIVO: Tablero = { x: -3.3, y: ESCALON, z: 1.5, ancho: 8.8, alto: 6.7 };
const INODO: Tablero = { x: -3.3, y: ESCALON, z: 4.9, ancho: 8.8, alto: 2.3 };
const TABLAS = [0, 1, 2].map((cual): Tablero => ({
  x: 9.3,
  y: ESCALON + 0.3,
  z: 4.6 - 1.8 * cual,
  ancho: 14.4,
  alto: 7.6,
}));
const [LA_SUYA = ARCHIVO] = TABLAS;
const MAQUINAS = { x: 21.4, ancho: 7.4, izquierda: 18.1 } as const;

const SUBE = {
  tiras: { aparte: [0, 1.1, 0.5], turno: 0.7 },
  tablas: [
    { aparte: [0, 0, 0], turno: 0 },
    { aparte: [0, 2.8, -0.8], turno: 0 },
    { aparte: [0, 5.6, -1.6], turno: 0 },
  ],
  casillas: { aparte: [0, 0.9, 0.6], turno: 0.5 },
} as const;

/* ---- El programa ---- */

const CELDA = 1.06;
const enLaCelda = (i: number): number => PROGRAMA.x + (i - (LEIDOS.length - 1) / 2) * CELDA;

function programa({ en, numero }: Estado): readonly Solido[] {
  const llamada = 'read(3, sitio, 8)';
  const [ancho, cuerpo] = [8.4, 0.74];
  const izquierda = -anchoDeLetra(llamada, cuerpo) / 2;
  return [
    ...tablero('programa', 'programa', PROGRAMA, 'carton'),
    encima('programa/hoja', 'programa', PROGRAMA, [0, 2.7], [8.6, 5], {
      impresos: [
        enInterfaz(desde(-3.9, 'tu programa', 0.85, -1.75)),
        desde(izquierda, 'char sitio[8];', cuerpo, -0.4),
      ],
    }),
    caja(
      'programa/llamada',
      'programa/llamada',
      enLaCara(PROGRAMA, 0, 1.5, TABLA + TIRA),
      [ancho, 0.2, 1.2],
      'papel',
      {
        ...INCLINADA,
        impresos: [letra(llamada, cuerpo)],
        luz: en === 'programa/llamada' ? 1 : 0,
        ...SUBE.tiras,
      },
    ),
    ...(numero === null
      ? []
      : [
          caja(
            'numero',
            null,
            numero === 'programa'
              ? enLaCara(PROGRAMA, izquierda + anchoDeLetra('read(', cuerpo) + 0.23, 1.5, TABLA + TIRA + 0.2)
              : enLaCara(DESCRIPTORES, -0.95, puestoEn(3), TABLA + TIRA),
            [0.86, 0.22, 0.86],
            'papel',
            {
              ...INCLINADA,
              impresos: [letra('3', 0.86, [0, 0], { tinta: 'acento' })],
              luz: en === 'descriptores/tres' || en === 'programa/llamada' ? 1 : 0,
            },
          ),
        ]),
  ];
}

function sitio({ en, bytes }: Estado): readonly Solido[] {
  const luz = en === 'programa/sitio' ? 1 : 0;
  const pieza = 'programa/sitio';
  return [
    caja('sitio', pieza, [PROGRAMA.x, 0, CARRIL], [9, 0.22, 1.5], 'carton'),
    ...LEIDOS.map((_, i) =>
      caja(`sitio/${String(i)}`, pieza, [enLaCelda(i), 0.22, CARRIL], [0.96, 0.08, 1.15], 'papel', {
        tono: i % 2 === 0 ? 0 : -0.12,
      }),
    ),
    caja('sitio/nombre', pieza, [PROGRAMA.x - 2.9, 0.4, CARRIL + 1.25], [3.2, 0.12, 1.05], 'papel', {
      ...INCLINADA,
      impresos: [letra('sitio', 0.74)],
    }),
    ...LEIDOS.flatMap((caracter, i): readonly Solido[] => {
      if (bytes === 'en-el-disco') return [];
      const cae: V3 = [enLaCelda(i), 0.3, CARRIL];
      const sale = 18.1 + 0.95 * i;
      return [
        caja(
          `byte-${String(i)}`,
          bytes === 'leidos' ? 'funciones' : pieza,
          bytes === 'leidos' ? [sale, alturaDelCanalon(sale), CARRIL] : cae,
          [0.84, 0.7, 0.84],
          'papel',
          { luz: bytes === 'leidos' ? 1 : luz, impresos: [letra(caracter, 0.8)] },
        ),
      ];
    }),
  ];
}

/* ---- El núcleo y el canalón ---- */

const CANALON = { izquierda: -13, derecha: 25, bajo: 0.72, alto: 1.5 } as const;
const alturaDelCanalon = (x: number): number =>
  CANALON.bajo +
  ((x - CANALON.izquierda) / (CANALON.derecha - CANALON.izquierda)) * (CANALON.alto - CANALON.bajo);

function nucleo(): readonly Solido[] {
  const { izquierda, derecha, atras, frente } = NUCLEO;
  const largo = CANALON.derecha - CANALON.izquierda;
  const medio = (CANALON.derecha + CANALON.izquierda) / 2;
  const cae = (Math.atan2(CANALON.alto - CANALON.bajo, largo) * 180) / Math.PI;
  const tramo = (id: string, z: number, ancho: number, sube: number, alto: number): Solido =>
    caja(id, 'funciones', [medio, alturaDelCanalon(medio) + sube, z], [largo, alto, ancho], 'aluminio', {
      giro: [0, 0, cae],
      tono: -0.2,
    });
  return [
    caja(
      'nucleo',
      null,
      [(izquierda + derecha) / 2, 0, (atras + frente) / 2],
      [derecha - izquierda, ESCALON, frente - atras],
      'aluminio',
    ),
    caja('nucleo/nombre', null, [-7.6, 0.62, frente + 0.35], [9.4, 0.12, 1.25], 'papel', {
      giro: [62, 0, 0],
      impresos: [enInterfaz(letra('núcleo de Linux', 0.95))],
    }),
    tramo('canalon', CARRIL, 1.25, -0.08, 0.08),
    tramo('canalon/detras', CARRIL - 0.62, 0.1, -0.08, 0.45),
    tramo('canalon/delante', CARRIL + 0.62, 0.1, -0.08, 0.3),
    ...[4, 14, 24].map((x) =>
      caja(
        `canalon/pie-${String(x)}`,
        'funciones',
        [x, ESCALON, CARRIL],
        [0.4, Math.max(0.05, alturaDelCanalon(x) - 0.1 - ESCALON), 0.9],
        'aluminio',
      ),
    ),
  ];
}

/* ---- La tabla de descriptores ---- */

const PUESTOS = 8;
const puestoEn = (cual: number): number => DESCRIPTORES.alto - 0.65 - cual;

function descriptores({ en, enElTres }: Estado): readonly Solido[] {
  return [
    ...tablero('descriptores', 'descriptores', DESCRIPTORES, 'resina'),
    ...Array.from({ length: PUESTOS }, (_, i): readonly Solido[] => {
      const pieza = i === 3 ? 'descriptores/tres' : 'descriptores';
      const luz = i === 3 && (en === 'descriptores/tres' || en === 'archivo') ? 1 : 0;
      const v = puestoEn(i);
      return [
        encima(`puesto-${String(i)}`, pieza, DESCRIPTORES, [0, v], [3.2, 0.88], {
          impresos: [letra(String(i), 0.84, [-0.95, 0])],
          luz,
          ...SUBE.tiras,
        }),
        ...enchufe(
          `puesto-${String(i)}/enchufe`,
          pieza,
          DESCRIPTORES,
          [0.85, v],
          i < 3 || (i === 3 && enElTres),
          {
            luz,
            ...SUBE.tiras,
          },
        ),
      ];
    }).flat(),
    ...(enElTres
      ? flecha(
          'del-tres',
          'descriptores/tres',
          boca(DESCRIPTORES, [0.85, puestoEn(3)]),
          enLaCara(ARCHIVO, -ARCHIVO.ancho / 2 + 0.1, 6.05, TABLA),
          { radio: 0.11, arco: 0.8 },
          { luz: en === 'descriptores/tres' || en === 'archivo' ? 1 : 0, ...SUBE.tiras },
        )
      : []),
  ];
}

/* ---- La `struct file` y el inodo ---- */

interface Miembro {
  readonly pieza: string;
  readonly nombre: string;
  /** Bytes desde el principio de la estructura. */
  readonly sitio: number;
  readonly v: number;
}
const MIEMBROS = {
  fOp: { pieza: 'archivo/f-op', nombre: 'f_op', sitio: 8, v: 4.85 },
  privado: { pieza: 'archivo/private-data', nombre: 'private_data', sitio: 24, v: 3.85 },
  inodo: { pieza: 'archivo/f-inode', nombre: 'f_inode', sitio: 32, v: 2.85 },
  opciones: { pieza: 'archivo/f-flags', nombre: 'f_flags', sitio: 40, v: 1.85 },
  posicion: { pieza: 'archivo/f-pos', nombre: 'f_pos', sitio: 112, v: 0.85 },
} as const satisfies Readonly<Record<string, Miembro>>;
const I_FOP: Miembro = { pieza: 'inodo/i-fop', nombre: 'i_fop', sitio: 352, v: 0.66 };
/** Dónde está el enchufe de los que son punteros. */
const PUNTERO = 3.75;

const renglon = (
  donde: Tablero,
  { pieza, nombre, sitio: suyo, v }: Miembro,
  valor: string,
  luz: number,
): Solido =>
  encima(pieza, pieza, donde, [0, v], [8.4, 0.88], {
    impresos: [
      hasta(-2.75, String(suyo), 0.56, 0.04),
      desde(-2.5, nombre, 0.74),
      ...(valor === '' ? [] : [hasta(3.2, valor, 0.62)]),
    ],
    luz,
    ...SUBE.tiras,
  });

function archivo({ en, conTabla, bytes, hecha, preparado }: Estado): readonly Solido[] {
  if (!hecha) return [];
  const { fOp, privado, inodo: suInodo, opciones, posicion } = MIEMBROS;
  const luzDe = ({ pieza }: Miembro): number => (en === pieza ? 1 : 0);
  const puntero = (miembro: Miembro, puesto: boolean): readonly Solido[] => [
    renglon(ARCHIVO, miembro, '', luzDe(miembro)),
    ...enchufe(`${miembro.pieza}/enchufe`, miembro.pieza, ARCHIVO, [PUNTERO, miembro.v], puesto, {
      luz: luzDe(miembro),
      ...SUBE.tiras,
    }),
  ];
  return [
    ...tablero('archivo', 'archivo', ARCHIVO, 'laca', { luz: en === 'archivo' ? 1 : 0 }),
    encima('archivo/nombre', 'archivo', ARCHIVO, [0, 6.05], [8.4, 1], {
      impresos: [desde(-3.95, 'struct file', 0.84)],
      luz: en === 'archivo' ? 1 : 0,
    }),
    ...puntero(fOp, conTabla),
    ...puntero(privado, preparado === 'apuntado'),
    ...puntero(suInodo, true),
    renglon(ARCHIVO, opciones, 'O_RDONLY', luzDe(opciones)),
    renglon(
      ARCHIVO,
      posicion,
      bytes === 'en-sitio' ? '8' : '0',
      en === 'programa/sitio' ? 1 : luzDe(posicion),
    ),
    ...(conTabla
      ? flecha(
          'de-f-op',
          fOp.pieza,
          boca(ARCHIVO, [PUNTERO, fOp.v]),
          boca(LA_SUYA, EN_LA_TABLA.fOp),
          { radio: 0.11, arco: 0.5 },
          { luz: luzDe(fOp), ...SUBE.tiras },
        )
      : []),
    ...flecha(
      'de-f-inode',
      suInodo.pieza,
      boca(ARCHIVO, [PUNTERO, suInodo.v]),
      boca(INODO, [PUNTERO, 1.72]),
      { radio: 0.11, arco: 0.6 },
      { luz: luzDe(suInodo), ...SUBE.tiras },
    ),
  ];
}

function inodo({ en }: Estado): readonly Solido[] {
  const luz = en === 'inodo' ? 1 : 0;
  const suya = en === 'inodo/i-fop' || en === 'archivo/f-op' ? 1 : 0;
  return [
    ...tablero('inodo', 'inodo', INODO, 'electrodo', { luz }),
    encima('inodo/nombre', 'inodo', INODO, [0, 1.72], [8.4, 0.92], {
      impresos: [enInterfaz(desde(-3.95, 'inodo', 0.84))],
      luz,
    }),
    ...enchufe('inodo/enchufe', 'inodo', INODO, [PUNTERO, 1.72], true, { luz }),
    renglon(INODO, I_FOP, '', suya),
    ...enchufe('inodo/i-fop/enchufe', I_FOP.pieza, INODO, [PUNTERO, I_FOP.v], true, {
      luz: suya,
      ...SUBE.tiras,
    }),
    ...flecha(
      'de-i-fop',
      I_FOP.pieza,
      boca(INODO, [PUNTERO, I_FOP.v]),
      boca(LA_SUYA, EN_LA_TABLA.iFop),
      { radio: 0.11, arco: 0.5 },
      { luz: suya, ...SUBE.tiras },
    ),
  ];
}

/* ---- Las tablas ---- */

/** Los nombres que tienen en el núcleo la de un archivo de ext4, la de una tubería y la de un contador. */
const NOMBRES = ['ext4_file_operations', 'pipeanon_fops', 'eventfd_fops'] as const;
/** Dónde se enchufan en ella los que la apuntan. */
const EN_LA_TABLA = { fOp: [-6.72, 7], iFop: [-6.72, 3.45] } as const;
const COLUMNAS = [
  { u: -3.5, ancho: 5.6 },
  { u: 0.92, ancho: 3 },
  { u: 4.74, ancho: 4.4 },
] as const;
const FILAS = [5.5, 3.45, 1.4] as const;
const CASILLAS = [
  { pieza: 'tabla/read', nombre: 'read', sitio: 24 },
  { pieza: 'tabla/write', nombre: 'write', sitio: 32 },
  { pieza: 'tabla/read-iter', nombre: 'read_iter', sitio: 40 },
  { pieza: 'tabla/iterate-shared', nombre: 'iterate_shared', sitio: 64 },
  { pieza: 'tabla/poll', nombre: 'poll', sitio: 72 },
  { pieza: 'tabla/mmap', nombre: 'mmap', sitio: 96 },
  { pieza: 'tabla/open', nombre: 'open', sitio: 104 },
  { pieza: 'tabla/release', nombre: 'release', sitio: 120 },
  { pieza: 'tabla/show-fdinfo', nombre: 'show_fdinfo', sitio: 216 },
] as const;
const LEER = 2;
const casillaEn = (cual: number): readonly [u: number, v: number, ancho: number] => {
  const { u, ancho } = COLUMNAS[cual % 3] ?? COLUMNAS[0];
  return [u, FILAS[Math.floor(cual / 3)] ?? FILAS[0], ancho];
};
const enchufeDe = (cual: number): readonly [u: number, v: number] => {
  const [u, v, ancho] = casillaEn(cual);
  return [u + ancho / 2 - 0.52, v + 0.42];
};

function tablas({ en, preparado }: Estado): readonly Solido[] {
  return [
    caja('tablas/bandeja', 'tabla', [9.3, ESCALON, 0.4], [14.8, 0.3, 9], 'carton'),
    ...TABLAS.flatMap((donde, cual): readonly Solido[] => {
      const sube = SUBE.tablas[cual] ?? {};
      const id = `tabla-${String(cual)}`;
      const suya = cual === 0;
      return [
        ...tablero(id, 'tabla', donde, 'laca', sube),
        encima(`${id}/nombre`, 'tabla', donde, [suya ? 0.45 : 0, 7], [suya ? 13.3 : 14.1, 0.98], {
          impresos: [desde(suya ? -6.4 : -6.8, NOMBRES[cual] ?? '', 0.8)],
          ...sube,
        }),
        ...CASILLAS.flatMap(({ pieza, nombre, sitio: suyo }, i): readonly Solido[] => {
          const [u, v, ancho] = casillaEn(i);
          const luz = suya && en === pieza ? 1 : 0;
          const suPieza = suya ? pieza : 'tabla';
          const mas = suya ? SUBE.casillas : sube;
          return [
            encima(`${id}/${nombre}`, suPieza, donde, [u, v], [ancho, 1.9], {
              impresos: suya
                ? [
                    desde(-ancho / 2 + 0.2, String(suyo), 0.56, -0.42),
                    desde(-ancho / 2 + 0.2, nombre, 0.6, 0.45),
                  ]
                : [],
              tono: suya ? 0 : -0.15,
              luz,
              ...mas,
            }),
            ...enchufe(`${id}/${nombre}/enchufe`, suPieza, donde, enchufeDe(i), i === LEER, { luz, ...mas }),
          ];
        }),
      ];
    }),
    ...enchufe('tabla-0/de-f-op', 'tabla', LA_SUYA, EN_LA_TABLA.fOp, true),
    ...enchufe('tabla-0/de-i-fop', 'tabla', LA_SUYA, EN_LA_TABLA.iFop, true),
    ...(preparado === 'nada'
      ? []
      : [
          caja(
            'preparado',
            null,
            preparado === 'recien-hecho'
              ? enLaCara(LA_SUYA, enchufeDe(6)[0], enchufeDe(6)[1], TABLA + TIRA + 0.15)
              : enLaCara(ARCHIVO, PUNTERO, MIEMBROS.privado.v, TABLA + TIRA + 0.15),
            [0.8, 0.6, 0.8],
            'carton',
            { ...INCLINADA, luz: 1 },
          ),
        ]),
  ];
}

/* ---- Las máquinas que leen ---- */

const PELDANOS = [
  { nombre: 'ext4_file_read_iter', y: ESCALON, z: 4.6, fondo: 3.6 },
  { nombre: 'anon_pipe_read', y: ESCALON + 0.95, z: 0.7, fondo: 2.7 },
  { nombre: 'eventfd_read', y: ESCALON + 2.1, z: -2.2, fondo: 4.2 },
] as const;

function maquinas({ en, bytes }: Estado): readonly Solido[] {
  const lee = en === 'funciones' ? 1 : 0;
  const pieza = 'funciones';
  const { x, ancho, izquierda } = MAQUINAS;
  const leyendo = bytes === 'leidos';
  return [
    ...PELDANOS.flatMap(({ nombre, y, z, fondo }, cual): readonly Solido[] => [
      ...(cual === 0
        ? []
        : [
            caja(
              `peldano-${String(cual)}`,
              pieza,
              [x, ESCALON, z - fondo / 2],
              [ancho, y - ESCALON, fondo],
              'carton',
            ),
          ]),
      caja(`maquina-${String(cual)}/nombre`, pieza, [x, y + 0.42, z - 0.35], [ancho, 0.14, 1], 'papel', {
        ...INCLINADA,
        impresos: [letra(nombre, 0.58)],
        luz: cual === 0 ? lee : 0,
      }),
      ...flecha(
        `de-la-tabla-${String(cual)}`,
        cual === 0 ? 'tabla/read-iter' : 'tabla',
        boca(TABLAS[cual] ?? LA_SUYA, enchufeDe(LEER)),
        [izquierda + 0.25, y + (cual === 0 ? 0.6 : 0.1), z - 1.25],
        { radio: 0.11, arco: 0.5 },
        { luz: cual === 0 && (en === 'tabla/read-iter' || en === pieza) ? 1 : 0 },
      ),
    ]),
    ...disco(leyendo, lee),
    ...tuberia(),
    ...contador(),
  ];
}

/** Un disco: dos platos y el brazo que se pone encima al leer. */
function disco(leyendo: boolean, luz: number): readonly Solido[] {
  const pieza = 'funciones';
  const { y } = PELDANOS[0];
  const [cx, cz] = [20.7, 2.2];
  const [ejeX, ejeZ] = [23.7, 1.5];
  const angulo = ((leyendo ? 8 : 62) * Math.PI) / 180;
  const brazo = 2.4;
  return [
    caja('disco', pieza, [21.6, y, 2.1], [6.8, 0.5, 3], 'resina'),
    ...[0, 1].map((i): Solido => ({
      id: `disco/plato-${String(i)}`,
      pieza,
      forma: 'cilindro',
      en: [cx, y + 0.6 + 0.35 * i, cz],
      mide: [2.8, 0.14, 2.8],
      material: 'aluminio',
      luz: i === 1 && leyendo ? luz * 0.5 : 0,
    })),
    {
      id: 'disco/eje',
      pieza,
      forma: 'cilindro',
      en: [cx, y + 0.5, cz],
      mide: [0.7, 0.75, 0.7],
      material: 'electrodo',
    },
    {
      id: 'disco/giro',
      pieza,
      forma: 'cilindro',
      en: [ejeX, y + 0.5, ejeZ],
      mide: [0.9, 0.9, 0.9],
      material: 'electrodo',
    },
    caja(
      'disco/brazo',
      pieza,
      [ejeX - (Math.cos(angulo) * brazo) / 2, y + 1.15, ejeZ + (Math.sin(angulo) * brazo) / 2],
      [brazo, 0.14, 0.34],
      'electrodo',
      { giro: [0, (angulo * 180) / Math.PI, 0], luz },
    ),
  ];
}

function tuberia(): readonly Solido[] {
  const pieza = 'funciones';
  const { y, z } = PELDANOS[1];
  const [derecha, eje, atras] = [24.2, y + 0.75, z - 1.7];
  const tumbado = (id: string, x: number, largo: number, diametro: number, material: Material): Solido => ({
    id,
    pieza,
    forma: 'cilindro',
    en: [x, eje, atras],
    mide: [diametro, largo, diametro],
    giro: [0, 0, 90],
    material,
  });
  return [
    tumbado('tuberia', derecha, 5.4, 0.95, 'cobre'),
    ...[derecha, 21.6, 19.1].map((x, i) => tumbado(`tuberia/brida-${String(i)}`, x, 0.28, 1.35, 'oro')),
  ];
}

function contador(): readonly Solido[] {
  const { y, z } = PELDANOS[2];
  const cara: Tablero = { x: 21.7, y, z: z - 1.15, ancho: 3.6, alto: 1.7 };
  return [
    ...tablero('contador', 'funciones', cara, 'resina'),
    ...['0', '0', '5'].map((cifra, i) =>
      encima(`contador/${String(i)}`, 'funciones', cara, [(i - 1) * 1.1, 0.85], [0.98, 1.3], {
        impresos: [letra(cifra, 1)],
      }),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...nucleo(),
  ...programa(estado),
  ...sitio(estado),
  ...descriptores(estado),
  ...archivo(estado),
  ...inodo(estado),
  ...tablas(estado),
  ...maquinas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -10, altura: 40 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
