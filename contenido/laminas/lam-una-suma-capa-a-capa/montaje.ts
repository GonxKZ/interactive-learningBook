/**
 * La vuelta diez millones, de arriba abajo: el papel con la línea, el cartón con el árbol, la instrucción, el registro y
 * la memoria, el sumador y, delante de todo, sus 8464 transistores.
 *
 * El más va en cobre en todas las capas, y el total, en dorado. A la derecha del sumador no hay nada: las cifras del número
 * que no caben al correrlo caen ahí, en la vertical de donde estaban.
 */
import { repartida } from '#dominio/montaje/algebra.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { bitsDe, ETAPAS, sumarConPuertas, transistoresQueCambian } from './puertas.ts';

/** Los pasos del recorrido, por orden. Todo depende de hasta cuál se ha llegado. */
const PASOS = [
  'linea',
  'mas',
  'arbol',
  'instruccion',
  'numero',
  'linea-de-cache',
  'alinear',
  'sumar',
  'transistor',
  'redondear',
  'registro',
] as const;
type Paso = (typeof PASOS)[number];

export interface Estado {
  /** Si eso ha ocurrido ya. */
  readonly ha: (paso: Paso) => boolean;
  /** Lo que ocurre ahora. En el papel ha ocurrido todo, y nada está encendido. */
  readonly toca: Paso | null;
}
const hasta = (paso: number, toca: Paso | null): Estado => ({
  ha: (cual) => PASOS.indexOf(cual) <= paso,
  toca,
});
export const REPOSO: Estado = hasta(PASOS.length, null);
export const estadoDelPaso = ((recorrido, paso) => {
  suRecorrido(['bajar-y-volver'], recorrido);
  return hasta(paso, suPaso(PASOS, paso));
}) satisfies EstadoDelPaso<Estado>;

/* ---- Los números ---- */

const ANTES = 5_001_632;
const ANTERIOR = 0.19046366214752197;
const NUMERO = 0.8132982850074768;
export const SUMA = sumarConPuertas(bitsDe(ANTES), bitsDe(NUMERO));
/** La vuelta de antes llegó al mismo total, y dejó las puertas como están cuando entra este número. */
export const CAMBIAN = transistoresQueCambian(sumarConPuertas(bitsDe(ANTES), bitsDe(ANTERIOR)), SUMA);

const enHex = (bits: number): string => bits.toString(16).padStart(8, '0');
/** Las 24 cifras que se suman: las 23 que se guardan y el uno de delante. */
const cifrasDe = (bits: number): string => ((bits & 0x7fffff) | 0x800000).toString(2);
const DEL_TOTAL = cifrasDe(bitsDe(ANTES));
const DEL_NUMERO = cifrasDe(bitsDe(NUMERO));
/** Del número solo ha entrado un uno, en la última columna. */
const SIN_REDONDEAR = cifrasDe(bitsDe(ANTES) + 1);
const REDONDEADO = cifrasDe(SUMA.total);
const CIFRAS = DEL_TOTAL.length;
const SE_CORRE = CIFRAS - 1;

/* ---- Las medidas ---- */

/** A qué altura está cada piso: el del silicio, el de la memoria y el del registro y las órdenes. */
const SUELO = 2.4;
const ALMACEN = 8;
const PLANTA = 12.4;
const COLUMNA = 1.62;
const CIFRA: V3 = [1.5, 2.1, 1];
const FILA = { resultado: 3, sumadores: 5.5, numero: 7.55, total: 9.95 } as const;
const xDe = (columna: number): number => -38.4 + columna * COLUMNA;

/** Hacia dónde se aparta cada capa: las de arriba suben, y las filas del sumador y el número se adelantan. */
const APARTE = {
  linea: { aparte: [0, 6, -1], turno: 0 },
  arbol: { aparte: [0, 3.4, 0], turno: 0.15 },
  ordenes: { aparte: [0, 1.4, 0.5], turno: 0.3 },
  registro: { aparte: [0, 1.8, 0], turno: 0.45 },
  linea64: { aparte: [0, 0.6, 1.4], turno: 0.4 },
  numero: { aparte: [0, 0.6, 3], turno: 0.35 },
  total: { aparte: [0, 1, 1.5], turno: 0.6 },
  alinear: { aparte: [0, 0.6, 3], turno: 0.7 },
  sumar: { aparte: [0, -0.4, 3], turno: 0.8 },
  silicio: { aparte: [0, -2.4, 3], turno: 1 },
} as const satisfies Readonly<Record<string, Pick<Solido, 'aparte' | 'turno'>>>;

interface DeUnaFicha extends Omit<Mas, 'impresos' | 'giro'> {
  readonly renglones?: readonly string[];
  readonly cuerpo?: number;
  readonly letra?: Impreso['letra'];
  /** Lo que gira además de estar de pie. */
  readonly giro?: V3;
}

/** Una ficha de pie, con la letra de cara a quien lee. `y` es su canto de abajo, y `z`, su espalda. */
function dePie(
  id: string,
  pieza: string | null,
  [x, y, z]: V3,
  [ancho, alto, grueso]: V3,
  material: Material,
  { renglones = [], cuerpo = 1, letra: cual = 'codigo', giro = [0, 0, 0], ...mas }: DeUnaFicha = {},
): Solido {
  return caja(id, pieza, [x, y + alto / 2, z], [ancho, grueso, alto], material, {
    giro: [90 + giro[0], giro[1], giro[2]],
    impresos: renglones.map((texto, i) =>
      letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * 1.2 * cuerpo], { letra: cual }),
    ),
    ...mas,
  });
}

const luzDe = (encendida: boolean): number => (encendida ? 1 : 0);

/* ---- Las capas ---- */

const CAPAS: readonly Solido[] = [
  caja('silicio', null, [0, 0, -1.5], [83, SUELO, 21], 'silicio', {
    tono: -0.3,
    canto: 0.3,
    ...APARTE.silicio,
  }),
  caja('puertas', 'sumador', [-20, SUELO, -6], [40, PLANTA - SUELO, 12], 'oxido', { canto: 0.2 }),
  caja('almacen', null, [20.6, SUELO, -8.5], [41.2, ALMACEN - SUELO, 7], 'oxido', {
    canto: 0.2,
    tono: -0.2,
  }),
  dePie('lo-que-no-cabe', null, [21, 4.9, -5], [15, 2.2, 0.12], 'papel', {
    renglones: ['lo que no cabe'],
    cuerpo: 1.7,
    letra: 'interfaz',
  }),
  caja('ordenes', null, [-1, PLANTA, -7.5], [31, 1.8, 9], 'laca', { canto: 0.2, ...APARTE.ordenes }),
  caja('compilador', null, [-0.4, PLANTA + 1.8, -9], [29.6, 3.4, 6], 'carton', {
    canto: 0.2,
    ...APARTE.arbol,
  }),
  caja('lenguaje', null, [0.2, PLANTA + 5.2, -10.5], [28.4, 5.2, 3], 'papel', {
    canto: 0.2,
    ...APARTE.linea,
  }),
];

/* ---- La línea y su árbol ---- */

const TEXTO = Array.from('s += x[i]');
const xLetra = (i: number): number => -11.6 + i * 2.9;
/** El centro del `+=`. Debajo van su nodo y el byte que suma. */
const X_MAS = (xLetra(2) + xLetra(3)) / 2;
const Y_LINEA = PLANTA + 10.4;

const linea = ({ ha, toca }: Estado): readonly Solido[] =>
  TEXTO.flatMap((cual, i) => {
    if (cual === ' ') return [];
    const esMas = cual === '+';
    return [
      dePie(
        `letra-${String(i)}`,
        esMas ? 'linea/mas' : 'linea',
        [xLetra(i), Y_LINEA, esMas && ha('mas') ? -9.1 : -10],
        [2.7, 3.7, 1.4],
        esMas ? 'cobre' : 'papel',
        {
          renglones: [cual],
          cuerpo: 2.9,
          luz: luzDe(toca === 'linea' || (esMas && toca === 'mas')),
          ...APARTE.linea,
        },
      ),
    ];
  });

function arbol({ ha, toca }: Estado): readonly Solido[] {
  if (!ha('arbol')) return [];
  const mas = { luz: luzDe(toca === 'arbol'), ...APARTE.arbol };
  const [abajo, arriba] = [PLANTA + 5.2, PLANTA + 8.3];
  const hijos = [
    { id: 'nodo-s', x: xLetra(0), ancho: 3.4, texto: 's' },
    { id: 'nodo-x', x: xLetra(6.5), ancho: 6, texto: 'x[i]' },
  ];
  return [
    dePie('nodo-mas', 'arbol', [X_MAS, arriba, -7.4], [10.2, 2.5, 1], 'cobre', {
      renglones: ['+= float'],
      cuerpo: 1.9,
      ...mas,
    }),
    ...hijos.map(({ id, x, ancho, texto }) =>
      dePie(id, 'arbol', [x, abajo, -7.4], [ancho, 2.5, 1], 'papel', {
        renglones: [texto],
        cuerpo: 1.9,
        ...mas,
      }),
    ),
    ...hijos.flatMap(({ id, x }) =>
      flecha(
        `rama-${id}`,
        'arbol',
        [X_MAS + Math.sign(x - X_MAS) * 5.1, arriba + 1.2, -6.9],
        [x, abajo + 2.5, -6.9],
        { arco: 0.4, radio: 0.14 },
        mas,
      ),
    ),
    ...flecha(
      'del-mas-al-arbol',
      'arbol',
      [xLetra(2), Y_LINEA - 0.3, -7.8],
      [X_MAS, arriba + 2.5, -6.9],
      { arco: 0.3, radio: 0.16 },
      mas,
    ),
  ];
}

/* ---- La instrucción ---- */

const BYTES = ['f3', '0f', '58', '00'] as const;
const Y_BYTES = PLANTA + 1.8;

function instruccion({ ha, toca }: Estado): readonly Solido[] {
  if (!ha('instruccion')) return [];
  const luz = luzDe(toca === 'instruccion');
  return [
    ...BYTES.map((byte, i) => {
      const suma = byte === '58';
      return dePie(
        `byte-${String(i)}`,
        suma ? 'instruccion/codigo' : 'instruccion',
        [X_MAS + (i - 2) * 4.2, Y_BYTES, -4.6],
        [3.9, 2.9, 1.1],
        suma ? 'cobre' : 'ceramica',
        { renglones: [byte], cuerpo: 2, luz: suma ? luz : luz * 0.35, ...APARTE.ordenes },
      );
    }),
    dePie('addss', 'instruccion', [9, Y_BYTES, -4.6], [8, 2.9, 0.6], 'ceramica', {
      renglones: ['addss'],
      cuerpo: 2,
      luz: luz * 0.35,
      ...APARTE.ordenes,
    }),
    ...flecha(
      'del-arbol-al-58',
      'arbol',
      [X_MAS, PLANTA + 8.3, -6.9],
      [X_MAS, Y_BYTES + 2.9, -4.1],
      { arco: 0.2, radio: 0.16 },
      { luz, ...APARTE.ordenes },
    ),
    ...flecha(
      'del-58-al-sumador',
      'instruccion/codigo',
      [X_MAS, Y_BYTES + 0.2, -3.4],
      [X_MAS, PLANTA + 0.1, -0.5],
      { arco: 0.6, radio: 0.16 },
      { luz: Math.max(luz, luzDe(toca === 'sumar')), ...APARTE.ordenes },
    ),
  ];
}

/* ---- El registro ---- */

const X_REGISTRO = -29;

function registro({ ha, toca }: Estado): readonly Solido[] {
  const nuevo = ha('registro');
  const luz = luzDe(toca === 'registro');
  return [
    dePie('xmm0', 'registro', [X_REGISTRO, PLANTA, -4], [20, 5.4, 1.6], 'electrodo', {
      renglones: [nuevo ? '5 001 633' : '5 001 632', enHex(nuevo ? SUMA.total : bitsDe(ANTES))],
      cuerpo: 2.1,
      luz,
      ...APARTE.registro,
    }),
    ...flecha(
      'el-total-baja',
      'registro',
      [X_REGISTRO, PLANTA + 0.4, -2.2],
      [X_REGISTRO, FILA.total + CIFRA[1], 0.5],
      { arco: 0.8, radio: 0.16, material: 'electrodo' },
      { luz: luzDe(toca === 'alinear' || toca === 'sumar'), ...APARTE.registro },
    ),
    ...flecha(
      'el-total-sube',
      'registro',
      [-39.6, FILA.resultado + 1, 0.4],
      [-39.1, PLANTA + 1.6, -2.8],
      { arco: 0.4, radio: 0.16, tendida: nuevo, material: 'electrodo' },
      { luz, ...APARTE.total },
    ),
  ];
}

/* ---- La memoria ---- */

const X_MEMORIA = 28.6;
/** Las 64 líneas de una página, de izquierda a derecha y de arriba abajo. La nuestra es la 41. */
const LINEAS: V3 = [16, 4, 1];
const LA_LINEA = 40;
/** De los dieciséis números de la línea, el nuestro es el quinto. */
const EN_LA_LINEA = 4;
const CELDA: V3 = [1.42, 1.15, 0.7];
const EN_LA_PAGINA: V3 = [LA_LINEA % LINEAS[0], LINEAS[1] - 1 - Math.floor(LA_LINEA / LINEAS[0]), 0];
const estante = { canto: 0.15 } as const;

function memoria({ ha, toca }: Estado): readonly Solido[] {
  const izquierda = X_MEMORIA - (15 / 2) * CELDA[0];
  const fuera = ha('linea-de-cache');
  const encendida = EN_LA_PAGINA[1] * LINEAS[0] + EN_LA_PAGINA[0];
  return [
    caja('estante-de-la-pagina', null, [X_MEMORIA, ALMACEN, -10.8], [23.6, 4, 2.4], 'aluminio', estante),
    caja('estante-de-la-linea', null, [X_MEMORIA, ALMACEN, -8.6], [23.6, 3, 2], 'aluminio', estante),
    {
      id: 'pagina',
      pieza: 'numero/pagina',
      forma: 'caja',
      en: [izquierda, ALMACEN + 4.1, -10.8],
      mide: [CELDA[0] - 0.16, CELDA[1] - 0.16, CELDA[2]],
      material: 'plastico',
      copias: {
        cuantas: LINEAS,
        paso: [CELDA[0], CELDA[1], 1],
        ...(fuera
          ? { menos: EN_LA_PAGINA }
          : {
              luces: Uint8Array.from({ length: 64 }, (_, i) => (ha('numero') && i === encendida ? 255 : 0)),
              edicion: ha('numero') ? 1 : 0,
            }),
      },
    },
    ...(fuera
      ? ([
          {
            id: 'linea-de-cache',
            pieza: 'numero/linea-de-cache',
            forma: 'caja',
            en: [izquierda, ALMACEN + 3, -8.6],
            mide: [CELDA[0] - 0.12, 1.6, 0.9],
            material: 'papel',
            ...APARTE.linea64,
            copias: {
              cuantas: [LINEAS[0], 1, 1],
              paso: [CELDA[0], 1, 1],
              luces: Uint8Array.from({ length: LINEAS[0] }, (_, i) =>
                i === EN_LA_LINEA ? 255 : toca === 'linea-de-cache' ? 110 : 0,
              ),
              edicion: toca === 'linea-de-cache' ? 1 : 0,
            },
          },
        ] satisfies readonly Solido[])
      : []),
    ...(ha('numero')
      ? [
          dePie('el-numero', 'numero', [X_MEMORIA - 4.5, ALMACEN, -6.6], [13.8, 4, 1], 'papel', {
            renglones: ['0,813298285', enHex(bitsDe(NUMERO))],
            cuerpo: 1.75,
            luz: toca === 'numero' || toca === 'linea-de-cache' ? 1 : 0.25,
            ...APARTE.numero,
          }),
        ]
      : []),
    ...(fuera
      ? flecha(
          'el-numero-baja',
          'numero',
          [X_MEMORIA - 11.4, ALMACEN + 2, -6],
          [xDe(CIFRAS) + 1.2, FILA.numero + 1.6, 0.6],
          { arco: 2.4, radio: 0.16 },
          { luz: toca === 'alinear' ? 0.8 : 0.4, ...APARTE.alinear },
        )
      : []),
  ];
}

/* ---- El sumador ---- */

const cifra = (
  id: string,
  pieza: string | null,
  texto: string,
  en: V3,
  material: Material,
  mas: DeUnaFicha = {},
): Solido =>
  dePie(id, pieza, en, CIFRA, material, {
    renglones: [texto],
    cuerpo: 1.95,
    tono: texto === '1' ? 0 : -0.3,
    ...mas,
  });

/** Dónde acaba una cifra que se ha caído: casi en la vertical de donde estaba, de pie detrás o tumbada delante. */
function enElSuelo(i: number): { readonly en: V3; readonly giro: V3 } {
  const [a, b] = repartida(i);
  // La primera se aparta medio sitio más, para que el +1 no la tape. Las demás, cada vez menos.
  const aparta = 1.7 + (COLUMNA / 2) * (1 - (i - 2) / (CIFRAS - 3));
  const x = xDe(SE_CORRE + i) + aparta + (a - 0.5) * 0.5;
  const gira = (a - 0.5) * 60;
  return b < 0.4
    ? { en: [x, SUELO - CIFRA[1] / 2, -1.4 + b], giro: [-90, gira, 0] }
    : { en: [x, SUELO, -4.4 + b], giro: [0, gira, 0] };
}

/** Las 24 cifras del número: dentro de él, en su fila sin correr o, ya corridas, donde haya acabado cada una. */
function cifrasDelNumero({ ha, toca }: Estado): readonly Solido[] {
  const viva = toca === 'alinear' ? 0.9 : 0.4;
  return Array.from(DEL_NUMERO, (texto, i): Solido => {
    const id = `cifra-${String(i)}`;
    if (!ha('linea-de-cache'))
      return caja(id, null, [X_MEMORIA - 4.5, ALMACEN + 1.5, -6.1], [0.05, 0.05, 0.05], 'papel');
    if (!ha('alinear') || i === 0) {
      const columna = ha('alinear') ? SE_CORRE : i;
      return cifra(id, 'sumador/alinear', texto, [xDe(columna), FILA.numero, 0], 'papel', {
        luz: viva,
        ...APARTE.alinear,
      });
    }
    // La primera que no cabe se queda a mano, porque es la que decide el redondeo.
    if (i === 1)
      return cifra(id, 'sumador/redondear', texto, [xDe(CIFRAS) + 0.35, FILA.numero, 0], 'papel', {
        luz: toca === 'redondear' ? 1 : viva,
        ...APARTE.alinear,
      });
    const { en, giro } = enElSuelo(i);
    return cifra(id, null, texto, en, 'papel', {
      giro,
      luz: toca === 'alinear' ? 0.6 : 0,
      ...APARTE.silicio,
    });
  });
}

/** Un sumador completo por columna, con sus nueve puertas, y el acarreo que pasa de uno a otro. */
const filaDeSumadores = ({ toca }: Estado): readonly Solido[] => [
  {
    id: 'completos',
    pieza: 'sumador/sumar',
    forma: 'caja',
    en: [xDe(0), FILA.sumadores, 0.35],
    mide: [1.36, 1.5, 0.7],
    material: 'cobre',
    ...APARTE.sumar,
    copias: {
      cuantas: [CIFRAS, 1, 1],
      paso: [COLUMNA, 1, 1],
      luces: Uint8Array.from({ length: CIFRAS }, (_, i) =>
        toca !== 'sumar' ? 0 : i === SE_CORRE ? 255 : 70,
      ),
      edicion: toca === 'sumar' ? 1 : 0,
    },
  },
  ...[-1, 0, 1].map((dx): Solido => ({
    id: `puertas-${String(dx)}`,
    pieza: 'sumador/sumar',
    forma: 'caja',
    en: [xDe(0) + dx * 0.4, FILA.sumadores + 0.2, 0.78],
    mide: [0.26, 0.26, 0.2],
    material: 'silicio',
    ...APARTE.sumar,
    copias: { cuantas: [CIFRAS, 3, 1], paso: [COLUMNA, 0.42, 1] },
  })),
  {
    id: 'acarreos',
    pieza: 'sumador/sumar',
    forma: 'caja',
    en: [(xDe(0) + xDe(1)) / 2, FILA.sumadores + 0.6, 0.35],
    mide: [0.3, 0.3, 0.3],
    material: 'aluminio',
    ...APARTE.sumar,
    copias: { cuantas: [CIFRAS - 1, 1, 1], paso: [COLUMNA, 1, 1] },
  },
];

function sumador(estado: Estado): readonly Solido[] {
  const { ha, toca } = estado;
  const resultado = ha('redondear') ? REDONDEADO : SIN_REDONDEAR;
  const redondea = luzDe(toca === 'redondear');
  return [
    ...Array.from(DEL_TOTAL, (texto, i) =>
      cifra(`total-${String(i)}`, 'sumador', texto, [xDe(i), FILA.total, 0], 'electrodo', APARTE.total),
    ),
    // El carril es uno, y a quien se mira al correr las cifras es a su punta, con el sitio en el que caen al lado.
    ...(
      [
        ['carril', 'sumador', -27, 25.4],
        ['punta-del-carril', 'sumador/alinear', -7.3, 14],
      ] as const
    ).map(([id, pieza, x, largo]) =>
      caja(id, pieza, [x, FILA.numero - 0.22, 0.7], [largo, 0.2, 1.4], 'aluminio', APARTE.alinear),
    ),
    ...cifrasDelNumero(estado),
    ...filaDeSumadores(estado),
    ...(ha('sumar')
      ? Array.from(resultado, (texto, i) =>
          cifra(`suma-${String(i)}`, 'sumador/sumar', texto, [xDe(i), FILA.resultado, 0], 'electrodo', {
            luz: toca === 'sumar' ? 0.7 : texto === SIN_REDONDEAR[i] ? 0 : redondea,
            ...APARTE.sumar,
          }),
        )
      : []),
    dePie(
      'redondeo',
      'sumador/redondear',
      [xDe(CIFRAS) + 0.6, FILA.sumadores - 0.6, -0.6],
      [2.5, 2.6, 1.9],
      'cobre',
      { renglones: ['+1'], cuerpo: 1.6, luz: redondea, ...APARTE.sumar },
    ),
    ...flecha(
      'el-uno-del-redondeo',
      'sumador/redondear',
      [xDe(CIFRAS) + 0.4, FILA.sumadores - 0.5, 1],
      [xDe(SE_CORRE) + 0.9, FILA.resultado + 0.8, 0.9],
      { arco: 0, radio: 0.14, tendida: ha('redondear') },
      { luz: redondea, ...APARTE.sumar },
    ),
  ];
}

/* ---- Los transistores ---- */

/** Las puertas van en columnas de 23, en el orden en que se conectan. Cada una son cuatro transistores seguidos. */
const POR_COLUMNA = 23;
const COLUMNAS = CAMBIAN.length / POR_COLUMNA;
const DE_LADO = COLUMNAS * 4;
const PATIO = 80;
const PASO_FINO = PATIO / DE_LADO;

const ENCENDIDOS = Uint8Array.from({ length: DE_LADO * POR_COLUMNA }, (_, copia) => {
  const [enX, enZ] = [copia % DE_LADO, Math.floor(copia / DE_LADO)];
  const puerta = Math.floor(enX / 4) * POR_COLUMNA + enZ;
  return enX % 4 < (CAMBIAN[puerta] ?? 0) ? 255 : 0;
});
const APAGADOS = new Uint8Array(ENCENDIDOS.length);

/** Qué trozo del patio ocupa cada parte del circuito. */
const PARTES = ETAPAS.map((cual, i) => {
  const siguiente = ETAPAS[i + 1];
  const acaba = siguiente === undefined ? CAMBIAN.length : SUMA.empieza[siguiente];
  const enElPatio = (puertas: number): number => (puertas / CAMBIAN.length) * PATIO;
  const ancho = enElPatio(acaba - SUMA.empieza[cual]);
  return { cual, ancho, x: enElPatio(SUMA.empieza[cual]) + ancho / 2 - PATIO / 2 };
});

function transistores({ toca }: Estado): readonly Solido[] {
  const encendidos = toca === 'transistor' || toca === 'redondear' || toca === 'registro';
  return [
    {
      id: 'transistores',
      pieza: 'sumador/transistor',
      forma: 'caja',
      en: [(PASO_FINO - PATIO) / 2, SUELO, 2.4],
      mide: [PASO_FINO * 0.72, 0.3, PASO_FINO * 0.72],
      material: 'plastico',
      tono: 0.15,
      ...APARTE.silicio,
      copias: {
        cuantas: [DE_LADO, 1, POR_COLUMNA],
        paso: [PASO_FINO, 1, PASO_FINO],
        // En el papel van sin encender: son tantos que se dibujan como una superficie.
        ...(toca !== null && { luces: encendidos ? ENCENDIDOS : APAGADOS, edicion: encendidos ? 1 : 0 }),
      },
    },
    ...PARTES.map(({ cual, x, ancho }) =>
      dePie(`parte-${cual}`, null, [x, 0.25, 9], [ancho - 0.3, 2, 0.25], 'aluminio', {
        renglones: [cual],
        cuerpo: 1.7,
        letra: 'interfaz',
        ...APARTE.silicio,
      }),
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...CAPAS,
  ...linea(estado),
  ...arbol(estado),
  ...instruccion(estado),
  ...registro(estado),
  ...memoria(estado),
  ...sumador(estado),
  ...transistores(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: 8, altura: 22 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
