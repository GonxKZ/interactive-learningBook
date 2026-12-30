/**
 * Una centralita: cada puntero es un cable enchufado. Del puesto 3 sale uno hasta la `struct file`, de su `f_op` sale otro
 * hasta una tabla, y de la casilla de leer de esa tabla, otro hasta la máquina que sabe leer de un disco. Hay tres tablas,
 * una por clase de archivo, con las casillas en el mismo sitio. Qué máquina contesta depende solo de en cuál está
 * enchufado `f_op`.
 *
 * El programa está delante, un escalón más abajo que el núcleo. Lo leído vuelve hasta él por un canalón.
 */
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
  /** Dónde está el 3: sin dar todavía, en la llamada del programa o mirando su puesto. */
  readonly numero: 'sin-dar' | 'en-la-llamada' | 'en-el-puesto';
  /** Dónde están los ocho bytes: aún en el disco, recién leídos o en la memoria del programa. */
  readonly bytes: 'en-el-disco' | 'leidos' | 'en-sitio';
}

const ABIERTO: Estado = {
  en: null,
  hecha: true,
  conTabla: true,
  enElTres: true,
  numero: 'en-la-llamada',
  bytes: 'en-el-disco',
};
/** En el papel, con la lectura ya hecha: así está todo a la vista. */
export const REPOSO: Estado = { ...ABIERTO, bytes: 'en-sitio' };

const LLAMANDO: Estado = { ...ABIERTO, numero: 'en-el-puesto' };
const SIN_ABRIR: Estado = {
  ...ABIERTO,
  hecha: false,
  conTabla: false,
  enElTres: false,
  numero: 'sin-dar',
};
const NUEVA: Estado = { ...SIN_ABRIR, hecha: true };
const CON_TABLA: Estado = { ...NUEVA, conTabla: true };
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-lectura': [
    { ...ABIERTO, en: 'programa/llamada' },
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
    { ...CON_TABLA, en: 'archivo/f-op' },
    { ...CON_TABLA, en: 'tabla/open' },
    { ...CON_TABLA, en: 'archivo/private-data' },
    { ...ABIERTO, en: 'descriptores/tres' },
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
type Punto = readonly [u: number, v: number];

/** Con la cámara a 40 grados de altura, a esta inclinación la letra se ve de frente. */
const GRADOS = 50;
const [SENO, COSENO] = [Math.sin((GRADOS * Math.PI) / 180), Math.cos((GRADOS * Math.PI) / 180)];
const TABLA = 0.3;
const TIRA = 0.15;

/** Un punto de su cara: a la derecha del centro, hacia arriba desde el canto de abajo y separado de ella. */
const enLaCara = ({ x, y, z }: Tablero, [u, v]: Punto, h = 0): V3 => [
  x + u,
  y + v * SENO + h * COSENO,
  z - v * COSENO + h * SENO,
];
const INCLINADA = { giro: [GRADOS, 0, 0] } as const satisfies Mas;

/** Lo que va puesto en los tableros se separa de ellos todo a la vez, y los cables siguen enchufados. */
const SALE = { aparte: [0, COSENO * 1.3, SENO * 1.3], turno: 0.6 } as const satisfies Mas;
/** Las dos tablas de detrás se van hacia atrás, con lo que llevan puesto. */
const DETRAS = [
  {},
  { aparte: [0, 1.6, -2.6], turno: 0 },
  { aparte: [0, 3.2, -5.2], turno: 0 },
] as const satisfies readonly Mas[];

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
    caja(id, pieza, enLaCara(donde, [0, alto / 2]), [ancho, TABLA, alto], material, { ...INCLINADA, ...mas }),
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
  en: Punto,
  [ancho, alto]: Punto,
  { material = 'papel', ...mas }: Mas & { readonly material?: Material } = {},
): Solido =>
  caja(id, pieza, enLaCara(donde, en, TABLA), [ancho, TIRA, alto], material, { ...INCLINADA, ...mas });

/** Lo que avanza cada letra de código, en veces su cuerpo. `anchoDeLetra` tira por alto, y así no se alinean. */
const AVANCE = 0.43;
const largo = (texto: string, cuerpo: number): number => texto.length * AVANCE * cuerpo;
/** Un texto que empieza, o acaba, a esa distancia del centro. */
const desde = (izquierda: number, texto: string, cuerpo: number, z = 0): Impreso =>
  letra(texto, cuerpo, [izquierda + largo(texto, cuerpo) / 2, z]);
const hasta = (derecha: number, texto: string, cuerpo: number, z = 0): Impreso =>
  letra(texto, cuerpo, [derecha - largo(texto, cuerpo) / 2, z]);
const enInterfaz = (impreso: Impreso): Impreso => ({ ...impreso, letra: 'interfaz' });

/** Un enchufe, con su clavija si hay algo puesto. */
function enchufe(
  id: string,
  pieza: string,
  donde: Tablero,
  en: Punto,
  puesta: boolean,
  mas: Mas = {},
): readonly Solido[] {
  const base = { pieza, ...INCLINADA, ...mas, en: enLaCara(donde, en, TABLA + TIRA) } as const;
  return [
    { ...base, id, forma: 'vaso', mide: [0.66, 0.12, 0.66], pared: 0.12, material: 'oro' },
    ...(puesta
      ? [
          {
            ...base,
            id: `${id}/clavija`,
            forma: 'cilindro',
            mide: [0.42, 0.5, 0.42],
            material: 'cobre',
          } as const,
        ]
      : []),
  ];
}
/** De dónde sale el cable de un enchufe. */
const boca = (donde: Tablero, en: Punto): V3 => enLaCara(donde, en, TABLA + TIRA + 0.45);
const cable = (id: string, pieza: string, de: V3, a: V3, arco: number, luz: number, mas: Mas = SALE) =>
  flecha(id, pieza, de, a, { radio: 0.12, arco }, { luz, ...mas });

/* ---- Medidas ---- */

const ESCALON = 0.6;
const NUCLEO = { izquierda: -14.6, derecha: 14.9, atras: -4.8, medio: 6.1, frente: 11.4 } as const;
/** Desde aquí, a la derecha, el núcleo llega hasta delante. A la izquierda está el programa. */
const FRONTERA = -4.9;
/** El carril por el que vuelven los bytes. En el mismo está `sitio`. */
const CARRIL = 10.35;

const PROGRAMA: Tablero = { x: -10, y: 0.15, z: 8.9, ancho: 9.1, alto: 2.95 };
const DESCRIPTORES: Tablero = { x: -12.75, y: ESCALON, z: 2.3, ancho: 3, alto: 6.85 };
const ARCHIVO: Tablero = { x: -6.35, y: ESCALON, z: 0.8, ancho: 8, alto: 6.85 };
const INODO: Tablero = { x: -6.35, y: ESCALON, z: 4.7, ancho: 8, alto: 2.4 };
/** Tienen patas: por debajo salen los cables de las de detrás. */
const PATAS = 0.5;
const TABLAS = [0, 1, 2].map((cual): Tablero => ({
  x: 6.35,
  y: ESCALON + PATAS,
  z: 4.4 - 2.05 * cual,
  ancho: 16.4,
  alto: 6.75,
}));
const [LA_SUYA = ARCHIVO] = TABLAS;
const RENGLON = 1.08;

/* ---- El programa ---- */

const CELDA = 1.06;
const enLaCelda = (i: number): number => PROGRAMA.x + (i - (LEIDOS.length - 1) / 2) * CELDA;

/** `read(3, sitio, 8)`, con sitio para que el 3 entre y salga. */
const LLAMADA = { antes: 'read(', coma: ',', despues: 'sitio, 8)', cuerpo: 1.02, v: 0.85 } as const;
/** Lo que hay del centro del 3 a lo que lleva a cada lado. */
const ALREDEDOR = 0.44;
/** La coma y el espacio. */
const TRAS_LA_COMA = largo('· ', LLAMADA.cuerpo);
const LARGA =
  largo(LLAMADA.antes, LLAMADA.cuerpo) +
  2 * ALREDEDOR +
  TRAS_LA_COMA +
  largo(LLAMADA.despues, LLAMADA.cuerpo);
const EMPIEZA = -LARGA / 2;
const EN_LA_LLAMADA = EMPIEZA + largo(LLAMADA.antes, LLAMADA.cuerpo) + ALREDEDOR;

/** Una placa al pie, inclinada hacia quien lee. */
const placa = (id: string, pieza: string | null, [x, y, z]: V3, ancho: number, texto: string): Solido =>
  caja(id, pieza, [x, y + 0.6, z], [ancho, 0.12, 1.3], 'papel', {
    giro: [62, 0, 0],
    impresos: [enInterfaz(letra(texto, 1.05))],
  });

function programa({ en, numero }: Estado): readonly Solido[] {
  const { antes, coma, despues, cuerpo, v } = LLAMADA;
  const llamando = en === 'programa/llamada';
  const mirando = numero === 'en-el-puesto';
  const { x, ancho } = PROGRAMA;
  const [atras, frente] = [6.6, NUCLEO.frente];
  return [
    caja('programa', 'programa', [x, 0, (atras + frente) / 2], [ancho + 0.3, 0.15, frente - atras], 'carton'),
    placa('programa/nombre', 'programa', [x + 1.7, 0, frente + 0.34], 5.6, 'tu programa'),
    ...tablero('programa/atril', 'programa', PROGRAMA, 'carton'),
    encima('programa/hoja', 'programa', PROGRAMA, [0, 2.15], [8.8, 1.2], {
      impresos: [desde(EMPIEZA, 'char sitio[8];', cuerpo)],
    }),
    encima('programa/llamada', 'programa/llamada', PROGRAMA, [0, v], [8.8, 1.25], {
      impresos: [
        desde(EMPIEZA, antes, cuerpo),
        ...(mirando ? [letra('3', cuerpo, [EN_LA_LLAMADA, 0])] : []),
        desde(EN_LA_LLAMADA + ALREDEDOR, coma, cuerpo),
        desde(EN_LA_LLAMADA + ALREDEDOR + TRAS_LA_COMA, despues, cuerpo),
      ],
      luz: llamando ? 1 : 0,
      ...SALE,
    }),
    ...(numero === 'sin-dar'
      ? []
      : [
          caja(
            'numero',
            mirando ? 'descriptores/tres' : 'programa/llamada',
            mirando
              ? enLaCara(DESCRIPTORES, [NUMERO, puestoEn(3)], TABLA + TIRA)
              : enLaCara(PROGRAMA, [EN_LA_LLAMADA, v], TABLA + TIRA),
            [0.72, 0.22, 0.9],
            'papel',
            {
              ...INCLINADA,
              impresos: [letra('3', 1.02, [0, 0], { tinta: 'acento' })],
              luz: llamando || en === 'descriptores/tres' ? 1 : 0,
              ...SALE,
            },
          ),
        ]),
  ];
}

/* ---- El canalón y `sitio` ---- */

const CANALON = { izquierda: -5.4, derecha: 14.7, bajo: 0.7, alto: 1.05 } as const;
const alturaDelCanalon = (x: number): number =>
  CANALON.bajo +
  ((x - CANALON.izquierda) / (CANALON.derecha - CANALON.izquierda)) * (CANALON.alto - CANALON.bajo);

function sitio({ en, bytes }: Estado): readonly Solido[] {
  const luz = en === 'programa/sitio' ? 1 : 0;
  const pieza = 'programa/sitio';
  const suelo = PROGRAMA.y;
  return [
    caja('sitio', pieza, [PROGRAMA.x, suelo, CARRIL], [8.9, 0.2, 1.5], 'carton', { tono: -0.2 }),
    ...LEIDOS.map((_, i) =>
      caja(`sitio/${String(i)}`, pieza, [enLaCelda(i), suelo + 0.2, CARRIL], [0.98, 0.08, 1.2], 'papel', {
        tono: i % 2 === 0 ? 0 : -0.12,
      }),
    ),
    caja('sitio/nombre', pieza, [PROGRAMA.x - 2.95, 0.55, CARRIL + 1.3], [3.1, 0.12, 1.15], 'papel', {
      ...INCLINADA,
      impresos: [letra('sitio', 1.02)],
    }),
    ...LEIDOS.map((caracter, i): Solido => {
      // Donde se lee del disco ya están, sin que se vean: así, al leer, salen de él.
      const dentro = bytes === 'en-el-disco';
      const sale = CANALON.izquierda + 1.7 + 0.98 * i;
      const lado = dentro ? 0.02 : 0.88;
      return caja(
        `byte-${String(i)}`,
        bytes === 'en-sitio' ? pieza : 'funciones',
        dentro
          ? [DISCO.x, DISCO.y + 0.9, DISCO.z]
          : bytes === 'leidos'
            ? [sale, alturaDelCanalon(sale), CARRIL]
            : [enLaCelda(i), suelo + 0.28, CARRIL],
        [lado, lado * 0.8, lado],
        'papel',
        {
          luz: bytes === 'leidos' ? 1 : luz,
          impresos: dentro ? [] : [letra(caracter, 1.02)],
        },
      );
    }),
  ];
}

function nucleo(): readonly Solido[] {
  const { izquierda, derecha, atras, medio, frente } = NUCLEO;
  const tendido = CANALON.derecha - CANALON.izquierda;
  const centro = (CANALON.derecha + CANALON.izquierda) / 2;
  const cae = (Math.atan2(CANALON.alto - CANALON.bajo, tendido) * 180) / Math.PI;
  const tramo = (id: string, z: number, ancho: number, alto: number): Solido =>
    caja(id, null, [centro, alturaDelCanalon(centro) - 0.08, z], [tendido, alto, ancho], 'aluminio', {
      giro: [0, 0, cae],
      tono: -0.2,
    });
  const losa = (id: string, x0: number, z0: number, z1: number): Solido =>
    caja(id, null, [(x0 + derecha) / 2, 0, (z0 + z1) / 2], [derecha - x0, ESCALON, z1 - z0], 'aluminio');
  return [
    losa('nucleo', izquierda, atras, medio),
    losa('nucleo/delante', FRONTERA, medio, frente),
    placa('nucleo/nombre', null, [1.6, 0.04, frente + 0.34], 10.6, 'núcleo de Linux'),
    tramo('canalon', CARRIL, 1.2, 0.08),
    tramo('canalon/detras', CARRIL - 0.6, 0.1, 0.32),
    tramo('canalon/delante', CARRIL + 0.6, 0.1, 0.24),
    ...[-2, 6, 14].map((x) =>
      caja(
        `canalon/pie-${String(x)}`,
        null,
        [x, ESCALON, CARRIL],
        [0.4, Math.max(0.05, alturaDelCanalon(x) - 0.1 - ESCALON), 0.9],
        'aluminio',
      ),
    ),
  ];
}

/* ---- La tabla de descriptores ---- */

const PUESTOS = 6;
const NUMERO = -0.65;
const EN_EL_PUESTO = 0.75;
const puestoEn = (cual: number): number => DESCRIPTORES.alto - 0.72 - cual * RENGLON;

function descriptores({ en, enElTres, numero }: Estado): readonly Solido[] {
  const mirando = en === 'descriptores/tres' || en === 'archivo';
  return [
    ...tablero('descriptores', 'descriptores', DESCRIPTORES, 'resina'),
    ...Array.from({ length: PUESTOS }, (_, i): readonly Solido[] => {
      const pieza = i === 3 ? 'descriptores/tres' : 'descriptores';
      const mas = { luz: i === 3 && enElTres && mirando ? 1 : 0, ...SALE };
      const v = puestoEn(i);
      return [
        encima(`puesto-${String(i)}`, pieza, DESCRIPTORES, [0, v], [2.6, 0.95], {
          impresos: i === 3 && numero === 'en-el-puesto' ? [] : [letra(String(i), 1.02, [NUMERO, 0])],
          ...mas,
        }),
        ...enchufe(
          `puesto-${String(i)}/enchufe`,
          pieza,
          DESCRIPTORES,
          [EN_EL_PUESTO, v],
          i < 3 || (i === 3 && enElTres),
          mas,
        ),
      ];
    }).flat(),
    ...(enElTres
      ? cable(
          'del-tres',
          'descriptores/tres',
          boca(DESCRIPTORES, [EN_EL_PUESTO, puestoEn(3)]),
          enLaCara(ARCHIVO, [-ARCHIVO.ancho / 2 + 0.45, TITULO], TABLA + TIRA + 0.1),
          0.9,
          mirando ? 1 : 0,
        )
      : []),
  ];
}

/* ---- La `struct file` y el inodo ---- */

const TITULO = ARCHIVO.alto - 0.7;
interface Miembro {
  readonly pieza: string;
  readonly nombre: string;
  /** Bytes desde el principio de la estructura. */
  readonly sitio: number;
  readonly v: number;
}
const enElRenglon = (cual: number): number => TITULO - 0.02 - cual * RENGLON;
const MIEMBROS = {
  fOp: { pieza: 'archivo/f-op', nombre: 'f_op', sitio: 8, v: enElRenglon(1) },
  privado: { pieza: 'archivo/private-data', nombre: 'private_data', sitio: 24, v: enElRenglon(2) },
  inodo: { pieza: 'archivo/f-inode', nombre: 'f_inode', sitio: 32, v: enElRenglon(3) },
  opciones: { pieza: 'archivo/f-flags', nombre: 'f_flags', sitio: 40, v: enElRenglon(4) },
  posicion: { pieza: 'archivo/f-pos', nombre: 'f_pos', sitio: 112, v: enElRenglon(5) },
} as const satisfies Readonly<Record<string, Miembro>>;
const I_FOP: Miembro = { pieza: 'inodo/i-fop', nombre: 'i_fop', sitio: 352, v: 0.66 };
const EL_INODO = I_FOP.v + RENGLON;
const TIRAS = 7.7;
/** Dónde está el enchufe de los que son punteros. */
const PUNTERO = TIRAS / 2 - 0.5;

const renglon = (donde: Tablero, { pieza, nombre, sitio: suyo, v }: Miembro, valor: string, luz: number) =>
  encima(pieza, pieza, donde, [0, v], [TIRAS, 0.95], {
    impresos: [
      hasta(-TIRAS / 2 + 1.1, String(suyo), 0.66, 0.05),
      desde(-TIRAS / 2 + 1.4, nombre, 0.88),
      // Sin llegar a los enchufes: por ahí baja el cable del inodo.
      ...(valor === '' ? [] : [hasta(PUNTERO - 0.5, valor, 0.66, 0.05)]),
    ],
    luz,
    ...SALE,
  });

function archivo({ en, conTabla, bytes, hecha }: Estado): readonly Solido[] {
  if (!hecha) return [];
  const { fOp, privado, inodo: suInodo, opciones, posicion } = MIEMBROS;
  const luzDe = ({ pieza }: Miembro): number => (en === pieza ? 1 : 0);
  const puntero = (miembro: Miembro, puesto: boolean): readonly Solido[] => [
    renglon(ARCHIVO, miembro, '', luzDe(miembro)),
    ...enchufe(`${miembro.pieza}/enchufe`, miembro.pieza, ARCHIVO, [PUNTERO, miembro.v], puesto, {
      luz: luzDe(miembro),
      ...SALE,
    }),
  ];
  const suya = en === 'archivo' ? 1 : 0;
  return [
    ...tablero('archivo', 'archivo', ARCHIVO, 'laca', { luz: suya }),
    encima('archivo/nombre', 'archivo', ARCHIVO, [0, TITULO], [TIRAS, 1.02], {
      impresos: [desde(-TIRAS / 2 + 1.4, 'struct file', 1.05)],
      luz: suya,
      ...SALE,
    }),
    ...puntero(fOp, conTabla),
    // Un archivo corriente no guarda nada aquí.
    ...puntero(privado, false),
    ...puntero(suInodo, true),
    renglon(ARCHIVO, opciones, 'O_RDONLY', luzDe(opciones)),
    renglon(
      ARCHIVO,
      posicion,
      bytes === 'en-sitio' ? String(LEIDOS.length) : '0',
      en === 'programa/sitio' ? 1 : luzDe(posicion),
    ),
    ...(conTabla
      ? cable(
          'de-f-op',
          fOp.pieza,
          boca(ARCHIVO, [PUNTERO, fOp.v]),
          boca(LA_SUYA, LLEGADAS.fOp),
          0.6,
          luzDe(fOp),
        )
      : []),
    ...cable(
      'de-f-inode',
      suInodo.pieza,
      boca(ARCHIVO, [PUNTERO, suInodo.v]),
      boca(INODO, [PUNTERO, EL_INODO]),
      0.7,
      luzDe(suInodo),
    ),
  ];
}

function inodo({ en }: Estado): readonly Solido[] {
  const luz = en === 'inodo' ? 1 : 0;
  const suya = en === 'inodo/i-fop' || en === 'archivo/f-op' ? 1 : 0;
  return [
    ...tablero('inodo', 'inodo', INODO, 'electrodo', { luz }),
    encima('inodo/nombre', 'inodo', INODO, [0, EL_INODO], [TIRAS, 0.98], {
      impresos: [enInterfaz(desde(-TIRAS / 2 + 1.4, 'inodo', 1.05))],
      luz,
      ...SALE,
    }),
    ...enchufe('inodo/enchufe', 'inodo', INODO, [PUNTERO, EL_INODO], true, { luz, ...SALE }),
    renglon(INODO, I_FOP, '', suya),
    ...enchufe('inodo/i-fop/enchufe', I_FOP.pieza, INODO, [PUNTERO, I_FOP.v], true, { luz: suya, ...SALE }),
    ...cable(
      'de-i-fop',
      I_FOP.pieza,
      boca(INODO, [PUNTERO, I_FOP.v]),
      boca(LA_SUYA, LLEGADAS.iFop),
      0.5,
      suya,
    ),
  ];
}

/* ---- Las tablas ---- */

/** Los nombres que tienen en el núcleo la de un archivo de ext4, la de una tubería y la de un contador. */
const NOMBRES = ['ext4_file_operations', 'pipeanon_fops', 'eventfd_fops'] as const;
const CABECERA = LA_SUYA.alto - 0.68;
/** La regleta a la que llegan los cables de quienes la apuntan. */
const REGLETA = -LA_SUYA.ancho / 2 + 0.65;
const LLEGADAS = { fOp: [REGLETA, CABECERA], iFop: [REGLETA, CABECERA - 1.05] } as const;
/** Se leen por columnas, de arriba abajo, en el orden en que están en la memoria. */
const COLUMNAS = [
  { u: -4.6, ancho: 4.6 },
  { u: 0.65, ancho: 5.6 },
  { u: 5.8, ancho: 4.4 },
] as const;
const FILAS = [4.44, 2.7, 0.96] as const;
const ALTO_DE_CASILLA = 1.64;
/** Las que ext4 tiene rellenas, de estas nueve, en el núcleo del capítulo. */
const CASILLAS = [
  { pieza: 'tabla/read', nombre: 'read', sitio: 24, llena: false },
  { pieza: 'tabla/write', nombre: 'write', sitio: 32, llena: false },
  { pieza: 'tabla/read-iter', nombre: 'read_iter', sitio: 40, llena: true },
  { pieza: 'tabla/iterate-shared', nombre: 'iterate_shared', sitio: 64, llena: false },
  { pieza: 'tabla/poll', nombre: 'poll', sitio: 72, llena: false },
  { pieza: 'tabla/mmap', nombre: 'mmap', sitio: 96, llena: false },
  { pieza: 'tabla/open', nombre: 'open', sitio: 104, llena: true },
  { pieza: 'tabla/release', nombre: 'release', sitio: 120, llena: true },
  { pieza: 'tabla/show-fdinfo', nombre: 'show_fdinfo', sitio: 216, llena: false },
] as const;
const LEER = 2;
const casillaEn = (cual: number): readonly [u: number, v: number, ancho: number] => {
  const { u, ancho } = COLUMNAS[Math.floor(cual / FILAS.length)] ?? COLUMNAS[0];
  return [u, FILAS[cual % FILAS.length] ?? FILAS[0], ancho];
};
const enchufeDe = (cual: number): Punto => {
  const [u, v, ancho] = casillaEn(cual);
  return [u + ancho / 2 - 0.5, v + 0.33];
};

function tablas({ en, conTabla }: Estado): readonly Solido[] {
  const { ancho } = LA_SUYA;
  return TABLAS.flatMap((donde, cual): readonly Solido[] => {
    const id = `tabla-${String(cual)}`;
    const suya = cual === 0;
    const fija = DETRAS[cual] ?? {};
    const puesta = suya ? SALE : fija;
    return [
      ...tablero(id, 'tabla', donde, 'laca', fija),
      ...[-1, 1].map((lado) =>
        caja(
          `${id}/pata-${lado < 0 ? 'izquierda' : 'derecha'}`,
          'tabla',
          [donde.x + lado * (ancho / 2 - 0.6), ESCALON, donde.z - 0.2],
          [0.8, PATAS, 0.9],
          'laca',
          fija,
        ),
      ),
      encima(`${id}/nombre`, 'tabla', donde, [0.6, CABECERA], [ancho - 1.4, 1.02], {
        impresos: [desde(-ancho / 2 + 1.05, NOMBRES[cual] ?? '', 1.02)],
        ...puesta,
      }),
      encima(`${id}/regleta`, 'tabla', donde, [REGLETA, CABECERA - 0.52], [0.95, 2.1], {
        material: 'oro',
        ...puesta,
      }),
      ...CASILLAS.flatMap(({ pieza, nombre, sitio: suyo, llena }, i): readonly Solido[] => {
        const [u, v, suAncho] = casillaEn(i);
        const suPieza = suya ? pieza : 'tabla';
        const mas = { luz: suya && en === pieza ? 1 : 0, ...puesta };
        return [
          encima(`${id}/${nombre}`, suPieza, donde, [u, v], [suAncho, ALTO_DE_CASILLA], {
            impresos: suya
              ? [
                  desde(-suAncho / 2 + 0.25, String(suyo), 0.66, -0.42),
                  desde(-suAncho / 2 + 0.25, nombre, 0.86, 0.36),
                ]
              : [],
            tono: suya ? 0 : -0.15,
            ...mas,
          }),
          ...enchufe(`${id}/${nombre}/enchufe`, suPieza, donde, enchufeDe(i), suya ? llena : i === LEER, mas),
        ];
      }),
      ...(suya
        ? [...(conTabla ? [clavijaDe('de-f-op', LLEGADAS.fOp)] : []), clavijaDe('de-i-fop', LLEGADAS.iFop)]
        : []),
    ];
  });
}
const clavijaDe = (cual: string, en: Punto): Solido => ({
  id: `regleta/${cual}`,
  pieza: 'tabla',
  forma: 'cilindro',
  en: enLaCara(LA_SUYA, en, TABLA + TIRA),
  mide: [0.42, 0.5, 0.42],
  material: 'cobre',
  ...INCLINADA,
  ...SALE,
});

/* ---- Las máquinas que leen ---- */

/** Están delante de las tablas, cada una sobre su tarima, con su nombre al pie. */
const TARIMA = { y: ESCALON + 0.3, atras: 5.6, frente: 9.5 } as const;
const MAQUINAS = [
  { nombre: 'ext4_file_read_iter', x: -0.55, ancho: 8.4 },
  { nombre: 'anon_pipe_read', x: 6.7, ancho: 5.8 },
  { nombre: 'eventfd_read', x: 12.25, ancho: 5 },
] as const;
/** El centro del plato. */
const DISCO = { x: -2.75, y: TARIMA.y, z: 7.2 } as const;

function maquinas({ en, bytes }: Estado): readonly Solido[] {
  const leyendo = en === 'funciones' ? 1 : 0;
  const pieza = 'funciones';
  const { y, atras, frente } = TARIMA;
  return [
    ...MAQUINAS.flatMap(({ nombre, x, ancho }, cual): readonly Solido[] => {
      const suya = cual === 0;
      return [
        caja(
          `tarima-${String(cual)}`,
          pieza,
          [x, ESCALON, (atras + frente) / 2],
          [ancho, y - ESCALON, frente - atras],
          'carton',
        ),
        caja(
          `maquina-${String(cual)}/nombre`,
          pieza,
          [x, y + 0.4, frente - 0.38],
          [ancho - 0.1, 0.14, 1],
          'papel',
          { ...INCLINADA, impresos: [letra(nombre, 0.9)], luz: suya ? leyendo : 0, ...(suya && SALE) },
        ),
      ];
    }),
    ...cable(
      'de-la-tabla-0',
      'tabla/read-iter',
      boca(LA_SUYA, enchufeDe(LEER)),
      [DISCO.x + 6.1, y + 0.55, atras + 0.65],
      0.5,
      en === 'tabla/read-iter' || en === pieza ? 1 : 0,
    ),
    // Los de las otras dos bajan por detrás y salen por debajo.
    ...[1, 2].flatMap((cual): readonly Solido[] => {
      const donde = TABLAS[cual] ?? LA_SUYA;
      const sale = boca(donde, enchufeDe(LEER));
      const abajo: V3 = [sale[0] + 1.4 * cual, ESCALON + 0.14, donde.z + 0.9];
      const entra: V3 = [(MAQUINAS[cual] ?? MAQUINAS[0]).x, y + 0.35, atras + 0.35];
      const hilo = (id: string, de: V3, hastaDonde: V3, mas: Mas): Solido => ({
        id,
        pieza: 'tabla',
        forma: 'hilo',
        en: de,
        hasta: hastaDonde,
        radio: 0.12,
        arco: 0,
        material: 'cobre',
        ...mas,
      });
      return [
        hilo(`de-la-tabla-${String(cual)}/baja`, sale, abajo, DETRAS[cual] ?? {}),
        hilo(`de-la-tabla-${String(cual)}`, abajo, entra, {}),
      ];
    }),
    ...disco(bytes === 'leidos', leyendo),
    ...tuberia(),
    ...contador(),
  ];
}

const cilindro = (id: string, en: V3, mide: V3, material: Material, mas: Mas = {}): Solido => ({
  id,
  pieza: 'funciones',
  forma: 'cilindro',
  en,
  mide,
  material,
  ...mas,
});

/** Un disco: dos platos y el brazo que se pone encima al leer. Se levanta con las tablas, que lleva su cable. */
function disco(leyendo: boolean, luz: number): readonly Solido[] {
  const { x, y, z } = DISCO;
  const [ejeX, ejeZ] = [x + 3.1, z - 0.6];
  const angulo = leyendo ? 10 : 62;
  const [seno, coseno] = [Math.sin((angulo * Math.PI) / 180), Math.cos((angulo * Math.PI) / 180)];
  const brazo = 2.5;
  return [
    caja('disco', 'funciones', [x + 2.2, y, z], [8, 0.5, 3], 'resina', SALE),
    ...[0, 1].map((i) =>
      cilindro(`disco/plato-${String(i)}`, [x, y + 0.6 + 0.35 * i, z], [2.9, 0.14, 2.9], 'aluminio', SALE),
    ),
    cilindro('disco/eje', [x, y + 0.5, z], [0.7, 0.75, 0.7], 'electrodo', SALE),
    cilindro('disco/giro', [ejeX, y + 0.5, ejeZ], [0.9, 0.9, 0.9], 'electrodo', SALE),
    caja(
      'disco/brazo',
      'funciones',
      [ejeX - (coseno * brazo) / 2, y + 1.15, ejeZ + (seno * brazo) / 2],
      [brazo, 0.14, 0.34],
      'electrodo',
      { giro: [0, angulo, 0], luz, ...SALE },
    ),
  ];
}

/** Un tramo de cañería con sus tres bridas. */
function tuberia(): readonly Solido[] {
  const { x } = MAQUINAS[1];
  const [derecha, eje, z] = [x + 2.6, TARIMA.y + 0.75, 7.4];
  const tumbado = (id: string, enX: number, largo: number, diametro: number, material: Material): Solido =>
    cilindro(id, [enX, eje, z], [diametro, largo, diametro], material, { giro: [0, 0, 90] });
  return [
    tumbado('tuberia', derecha, 5.2, 0.95, 'cobre'),
    ...[derecha, x + 0.15, x - 2.3].map((enX, i) =>
      tumbado(`tuberia/brida-${String(i)}`, enX, 0.28, 1.35, 'oro'),
    ),
  ];
}

/** El contador del capítulo, `eventfd(5, 0)`. */
function contador(): readonly Solido[] {
  const cara: Tablero = { x: MAQUINAS[2].x, y: TARIMA.y, z: 8.1, ancho: 3.9, alto: 1.7 };
  return [
    ...tablero('contador', 'funciones', cara, 'resina'),
    ...['0', '0', '5'].map((cifra, i) =>
      encima(`contador/${String(i)}`, 'funciones', cara, [(i - 1) * 1.2, 0.85], [1.08, 1.4], {
        impresos: [letra(cifra, 1.15)],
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
const POSE = conCamara(solidosDe(REPOSO), { grados: -6, altura: 40 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
