/**
 * La caché en dos ficheros de tarjetas: a la izquierda, el de las etiquetas, y a la derecha, el de los datos.
 *
 * AMD no publica la forma ni el tamaño de estas piezas, así que es una maqueta de papel y cartón, y una unidad es un
 * centímetro. Lo que sí está contado son las cantidades: 64 tarjetas en cada fichero, ocho vías en cada tarjeta y 64
 * bytes en cada vía. Las tarjetas están de pie y solo se les ve el canto. Al abrir un conjunto, la suya sube en los
 * dos ficheros a la vez y enseña la cara.
 *
 * Los cuatro bytes que pide el programa son siempre los mismos cuatro sólidos, y por eso se les ve viajar.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Historia = 'acierto' | 'fallo' | 'novena';

/** Dónde están los cuatro bytes pedidos. */
export type Sitio = 'guardados' | 'en-el-selector' | 'en-el-alineador' | 'en-el-registro';

export interface Estado {
  readonly historia: Historia;
  /** Qué parte de la dirección se está usando. */
  readonly trozo: 'direccion' | 'indice' | null;
  /** Si el decodificador ha encendido el cable del conjunto. */
  readonly cable: boolean;
  /** Si la tarjeta del conjunto está levantada. En «la novena» lo está desde el principio. */
  readonly abierta: boolean;
  readonly comparando: boolean;
  /** Si ya se sabe si es un acierto. */
  readonly sabido: boolean;
  readonly apuntado: boolean;
  /** Si la caché de detrás ha encontrado la línea. */
  readonly encontrada: boolean;
  /** Qué se mira de la línea que va a salir. */
  readonly saliente: 'turno' | 'sucio' | null;
  /** Si la línea nueva ya está en su hueco. */
  readonly repuesta: boolean;
  readonly sitio: Sitio;
}

export const VIAS = 8;
export const CONJUNTOS = 64;
const BYTES_POR_LINEA = 64;

interface Guion {
  readonly conjunto: number;
  /** La vía que acierta, o la que se vacía para la línea nueva. */
  readonly via: number;
  readonly acierta: boolean;
  /** Si los demás conjuntos tienen algo. */
  readonly llena: boolean;
  readonly pedida: { readonly etiqueta: string; readonly indice: string; readonly desplazamiento: string };
  readonly primerByte: number;
  readonly etiquetas: readonly string[];
  /** Vías con algo escrito que la memoria todavía no tiene. */
  readonly sucias: readonly number[];
}

const PEDIDA = { etiqueta: '0x7ffd3', indice: '111111', desplazamiento: '000100' } as const;

export const GUIONES: Readonly<Record<Historia, Guion>> = {
  acierto: {
    conjunto: 63,
    via: 5,
    acierta: true,
    llena: true,
    pedida: PEDIDA,
    primerByte: 4,
    etiquetas: ['0x55e1a', '0x7f3c0', '0x55e1b', '0x7f3c9', '0x55e02', '0x7ffd3', '0x7f3a4', '0x55e1f'],
    sucias: [1, 5],
  },
  fallo: {
    conjunto: 63,
    via: 2,
    acierta: false,
    llena: true,
    pedida: PEDIDA,
    primerByte: 4,
    etiquetas: ['0x55e1a', '0x7f3c0', '0x55e1b', '0x7f3c9', '0x55e02', '0x7ffd1', '0x7f3a4', '0x55e1f'],
    sucias: [1, 5],
  },
  novena: {
    conjunto: 0,
    via: 0,
    acierta: false,
    llena: false,
    pedida: { etiqueta: '0x8', indice: '000000', desplazamiento: '000000' },
    primerByte: 0,
    etiquetas: ['0x0', '0x1', '0x2', '0x3', '0x4', '0x5', '0x6', '0x7'],
    sucias: [],
  },
};

export /** En el papel, antes de tocarla: el conjunto 63 lleno y cerrado. */
const REPOSO: Estado = {
  historia: 'acierto',
  trozo: null,
  cable: false,
  abierta: false,
  comparando: false,
  sabido: false,
  apuntado: false,
  encontrada: false,
  saliente: null,
  repuesta: false,
  sitio: 'guardados',
};

const ABIERTA: Estado = { ...REPOSO, cable: true, abierta: true };
const COMPARADA: Estado = { ...ABIERTA, comparando: true };
const ACERTADA: Estado = { ...COMPARADA, sabido: true };
const FALLADA: Estado = { ...ACERTADA, historia: 'fallo' };
const PEDIDA_DETRAS: Estado = { ...FALLADA, apuntado: true };
const HALLADA: Estado = { ...PEDIDA_DETRAS, encontrada: true };
const NOVENA: Estado = { ...REPOSO, historia: 'novena', abierta: true };

/** Cómo está todo en cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'un-acierto': [
    { ...REPOSO, trozo: 'direccion' },
    { ...REPOSO, trozo: 'indice' },
    { ...REPOSO, trozo: 'indice', cable: true },
    ABIERTA,
    COMPARADA,
    ACERTADA,
    { ...ACERTADA, sitio: 'en-el-selector' },
    { ...ACERTADA, sitio: 'en-el-alineador' },
    { ...ACERTADA, sitio: 'en-el-registro' },
  ],
  'un-fallo': [
    { ...COMPARADA, historia: 'fallo' },
    FALLADA,
    PEDIDA_DETRAS,
    HALLADA,
    { ...HALLADA, saliente: 'turno' },
    { ...HALLADA, saliente: 'sucio' },
    { ...FALLADA, repuesta: true },
    { ...FALLADA, repuesta: true, sitio: 'en-el-registro' },
  ],
  'la-novena-linea': [
    NOVENA,
    { ...NOVENA, trozo: 'indice', cable: true },
    { ...NOVENA, cable: true, comparando: true, sabido: true },
    { ...NOVENA, cable: true, apuntado: true, encontrada: true, saliente: 'turno' },
    { ...NOVENA, repuesta: true },
  ],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

const TARJETA = { alto: 4, separador: 0.8, grueso: 0.24, paso: 0.4, sube: 5 } as const;
/** Por dónde pasa el centro de los dos ficheros. */
const FONDO = -4;
const LARGO = CONJUNTOS * TARJETA.paso + 1.4;
const ETIQUETAS = { primera: -22.5, paso: 1.8, ancho: 1.7, centro: -15.45, mide: 16.4 } as const;
const DATOS = { primera: -2.65, paso: 3.9, ancho: 3.7, centro: 11, mide: 31.4 } as const;
const TURNOS_X = ETIQUETAS.primera + VIAS * ETIQUETAS.paso - 0.1;
/** Delante de los ficheros, tres filas de circuitos. */
const DELANTE = { primera: 12.6, segunda: 17, tercera: 21.4 } as const;
const DETRAS = { x: 34.5, z: -9 } as const;

const rango = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);

const fondoDe = (conjunto: number): number => FONDO + (conjunto - (CONJUNTOS - 1) / 2) * TARJETA.paso;
const etiquetaX = (via: number): number => ETIQUETAS.primera + via * ETIQUETAS.paso;
const datoX = (via: number): number => DATOS.primera + via * DATOS.paso;

type Mas = Partial<
  Pick<Solido, 'giro' | 'tono' | 'canto' | 'luz' | 'aparte' | 'turno' | 'copias' | 'impresos'>
>;

const caja = (id: string, pieza: string, en: V3, mide: V3, material: Material, mas: Mas = {}): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide,
  material,
  ...mas,
});

const hilo = (
  id: string,
  pieza: string,
  en: V3,
  hasta: V3,
  mas: Mas & { readonly arco?: number } = {},
): Solido => ({ id, pieza, forma: 'hilo', en, hasta, radio: 0.09, material: 'cobre', ...mas });

/** Una etiqueta de papel encima de una caja, para que la letra se lea también sobre la laca. */
const rotulo = (
  id: string,
  pieza: string,
  en: V3,
  mide: readonly [ancho: number, fondo: number],
  texto: string,
  cuerpo: number,
  mas: Mas,
): Solido =>
  caja(`${id}/rotulo`, pieza, en, [mide[0], 0.06, mide[1]], 'papel', {
    impresos: [{ texto, en: [0, 0], cuerpo, letra: 'codigo' }],
    ...mas,
  });

/** Pegado a esa cara y escrito de abajo arriba, como el lomo de una ficha. */
const DE_LADO: V3 = [90, 0, 90];
/** Un letrero pegado a una cara que mira hacia delante. */
const pegado = (id: string, pieza: string, en: V3, ancho: number, alto: number, texto: string, mas: Mas) =>
  caja(id, pieza, en, [ancho, 0.1, alto], 'papel', {
    giro: [90, 0, 0],
    impresos: [
      { texto, en: [0, 0], cuerpo: Math.min(alto * 0.62, (ancho * 1.7) / texto.length), letra: 'codigo' },
    ],
    ...mas,
  });

const luces = (cuantas: number, encendida: number | null, resto = 0): Uint8Array =>
  Uint8Array.from({ length: cuantas }, (_, i) => (i === encendida ? 255 : resto));

/* ---- Los dos ficheros ---- */

/** El cajón: el suelo, dos paredes y un frente bajo. */
function cajon(pieza: string, centro: number, ancho: number, aparte: V3): readonly Solido[] {
  const mas = { aparte, turno: 1 } as const;
  return [
    caja(`${pieza}/suelo`, pieza, [centro, -0.5, FONDO], [ancho + 0.9, 0.5, LARGO], 'carton', mas),
    ...[-1, 1].map((lado) =>
      caja(
        `${pieza}/pared/${lado < 0 ? 'izquierda' : 'derecha'}`,
        pieza,
        [centro + lado * (ancho / 2 + 0.3), 0, FONDO],
        [0.3, 3, LARGO],
        'carton',
        mas,
      ),
    ),
    caja(
      `${pieza}/frente`,
      pieza,
      [centro, 0, FONDO + LARGO / 2 - 0.15],
      [ancho + 0.2, 1.2, 0.2],
      'carton',
      mas,
    ),
  ];
}

const CAJONES: readonly Solido[] = [
  ...cajon('banco-de-etiquetas', ETIQUETAS.centro, ETIQUETAS.mide, [-3, -2, -2]),
  ...cajon('banco-de-datos', DATOS.centro, DATOS.mide, [3, -2, -2]),
];

interface Columna {
  readonly id: string;
  readonly pieza: string;
  readonly x: number;
  readonly ancho: number;
  readonly cuantas: number;
  readonly paso: number;
  readonly aparte: V3;
}

const COLUMNAS: readonly Columna[] = [
  {
    id: 'etiquetas',
    pieza: 'banco-de-etiquetas',
    x: ETIQUETAS.primera,
    ancho: ETIQUETAS.ancho,
    cuantas: VIAS,
    paso: ETIQUETAS.paso,
    aparte: [-3, 5, -4],
  },
  {
    id: 'turnos',
    pieza: 'banco-de-etiquetas',
    x: TURNOS_X,
    ancho: 1.3,
    cuantas: 1,
    paso: 0,
    aparte: [-3, 5, -4],
  },
  {
    id: 'datos',
    pieza: 'banco-de-datos',
    x: DATOS.primera,
    ancho: DATOS.ancho,
    cuantas: VIAS,
    paso: DATOS.paso,
    aparte: [3, 5, -4],
  },
];

/**
 * Los demás conjuntos, a los dos lados del que se mira. Si no guardan nada, en su sitio solo queda el separador del
 * cajón, y así se ve de lejos que la caché está casi vacía.
 */
function cerradas({ conjunto, llena }: Guion): readonly Solido[] {
  const lados = [
    { lado: 'detras', desde: 0, cuantas: conjunto },
    { lado: 'delante', desde: conjunto + 1, cuantas: CONJUNTOS - conjunto - 1 },
  ];
  return COLUMNAS.flatMap(({ id, pieza, x, ancho, cuantas, paso, aparte }) =>
    lados.flatMap(({ lado, desde, cuantas: filas }) =>
      filas === 0
        ? []
        : [
            caja(
              llena ? `cerradas/${id}/${lado}` : `cerradas/${id}/vacias/${lado}`,
              pieza,
              [x, 0, fondoDe(desde)],
              [ancho, llena ? TARJETA.alto : TARJETA.separador, TARJETA.grueso],
              llena ? 'papel' : 'carton',
              {
                copias: {
                  cuantas: [cuantas, 1, filas],
                  paso: [paso, 0, TARJETA.paso],
                  luces: luces(cuantas * filas, null, llena && id === 'datos' ? 16 : 0),
                  edicion: 0,
                },
                aparte,
                turno: 0.9,
              },
            ),
          ],
    ),
  );
}

/** Dónde se apoya la tarjeta del conjunto que se mira. En un cajón vacío no la tapa ninguna, y no hace falta subirla. */
const alturaDe = ({ abierta, historia }: Estado): number =>
  abierta && GUIONES[historia].llena ? TARJETA.sube : 0;

function tarjetaDeEtiquetas(estado: Estado, guion: Guion): readonly Solido[] {
  const { conjunto, via: elegida, etiquetas, sucias, pedida, acierta } = guion;
  const [y, z] = [alturaDe(estado), fondoDe(conjunto)];
  const cara = z + TARJETA.grueso / 2;
  const entradas = rango(VIAS).flatMap((via): Solido[] => {
    const x = etiquetaX(via);
    const nueva = estado.repuesta && via === elegida;
    const coincide = estado.comparando && acierta && via === elegida;
    const mia = via === elegida;
    return [
      caja(
        `entrada/${String(via)}`,
        'entrada',
        [x, y, z],
        [ETIQUETAS.ancho, TARJETA.alto, TARJETA.grueso],
        'papel',
        {
          aparte: [-3, 9, 4],
          turno: 0.6,
        },
      ),
      pegado(
        `etiqueta-guardada/${String(via)}`,
        mia ? 'etiqueta-elegida' : 'etiqueta-guardada',
        [x - 0.3, y + 2, cara],
        3.7,
        1.05,
        nueva ? pedida.etiqueta : (etiquetas[via] ?? ''),
        { giro: DE_LADO, luz: coincide || nueva ? 0.6 : 0, aparte: [-3, 9, 8], turno: 0.4 },
      ),
      pegado(`bit-de-valido/${String(via)}`, 'bit-de-valido', [x + 0.54, y + 2.9, cara], 0.58, 1.2, '1', {
        aparte: [-3, 9, 11],
        turno: 0.3,
      }),
      pegado(
        `bit-de-sucio/${String(via)}`,
        'bit-de-sucio',
        [x + 0.54, y + 1.2, cara],
        0.58,
        1.2,
        sucias.includes(via) ? '1' : '0',
        {
          luz: mia && estado.saliente === 'sucio' ? 1 : 0,
          tono: -0.2,
          aparte: [-3, 9, 14],
          turno: 0.2,
        },
      ),
    ];
  });
  const senalada = estado.saliente === null ? null : elegida;
  return [
    caja(
      'fila-de-etiquetas/liston',
      'fila-de-etiquetas',
      [ETIQUETAS.centro + 0.05, y + TARJETA.alto, z],
      [ETIQUETAS.mide - 0.4, 0.2, TARJETA.grueso],
      'carton',
      { luz: estado.cable ? 0.15 : 0, aparte: [-3, 9, 2], turno: 0.7 },
    ),
    ...entradas,
    caja('turnos/tarjeta', 'turnos', [TURNOS_X, y, z], [1.3, TARJETA.alto, TARJETA.grueso], 'papel', {
      tono: -0.25,
      aparte: [-3, 9, 4],
      turno: 0.5,
    }),
    caja('turnos/marcas', 'turnos', [TURNOS_X, y + 0.25, cara + 0.05], [0.9, 0.3, 0.1], 'estaño', {
      copias: {
        cuantas: [1, VIAS, 1],
        paso: [0, 0.45, 0],
        luces: luces(VIAS, senalada),
        edicion: senalada === null ? 0 : senalada + 1,
      },
      aparte: [-3, 9, 8],
      turno: 0.4,
    }),
  ];
}

/** Los 64 bytes de una línea, en cuatro renglones de dieciséis. */
const lineaDe = (id: string, esquina: V3, mas: Mas): Solido =>
  caja(id, 'linea', esquina, [0.17, 0.7, 0.1], 'estaño', {
    copias: { cuantas: [16, BYTES_POR_LINEA / 16, 1], paso: [0.225, 0.9, 0] },
    ...mas,
  });

/** Donde empieza una línea, si el centro de su vía está ahí. */
const esquinaDe = ([x, y, z]: V3): V3 => [x - 7.5 * 0.225, y + 0.35, z + TARJETA.grueso / 2 + 0.05];

/** El hueco de la línea nueva, o la caché de detrás mientras no ha llegado. */
function centroDeLaNueva(estado: Estado, { conjunto, via }: Guion): V3 {
  if (estado.repuesta) return [datoX(via), alturaDe(estado), fondoDe(conjunto)];
  return [DETRAS.x, estado.encontrada ? 6 : 0.6, DETRAS.z + 9];
}

function tarjetaDeDatos(estado: Estado, guion: Guion): readonly Solido[] {
  const { conjunto, via: elegida, acierta } = guion;
  const [y, z] = [alturaDe(estado), fondoDe(conjunto)];
  const vias = rango(VIAS).flatMap((via): Solido[] => {
    const x = datoX(via);
    const buena = estado.comparando && acierta && via === elegida;
    const seHaIdo = estado.repuesta && via === elegida;
    return [
      caja(`via/${String(via)}`, 'via', [x, y, z], [DATOS.ancho, TARJETA.alto, TARJETA.grueso], 'papel', {
        aparte: [3, 9, 4],
        turno: 0.6,
      }),
      ...(seHaIdo
        ? []
        : [
            lineaDe(`linea/${String(via)}`, esquinaDe([x, y, z]), {
              luz: buena ? 0.6 : 0.1,
              aparte: [3, 9, 8],
              turno: 0.4,
            }),
          ]),
    ];
  });
  return [
    caja(
      'conjunto/liston',
      'conjunto',
      [DATOS.centro, y + TARJETA.alto, z],
      [DATOS.mide - 0.4, 0.2, TARJETA.grueso],
      'carton',
      { luz: estado.cable ? 0.15 : 0, aparte: [3, 9, 2], turno: 0.7 },
    ),
    ...vias,
    ...(acierta
      ? []
      : [
          lineaDe('linea/nueva', esquinaDe(centroDeLaNueva(estado, guion)), {
            luz: estado.encontrada || estado.repuesta ? 0.6 : 0.1,
            aparte: estado.repuesta ? [3, 9, 8] : [7, 0, 0],
            turno: 0.4,
          }),
        ]),
  ];
}

/* ---- Los cuatro bytes ---- */

/** Dónde está el centro de la base de uno de los cuatro bytes, y cuánto mide allí. */
export function sitioDelByte(estado: Estado, cual: number): { readonly en: V3; readonly mide: V3 } {
  const guion = GUIONES[estado.historia];
  switch (estado.sitio) {
    case 'guardados': {
      const centro: V3 = guion.acierta
        ? [datoX(guion.via), alturaDe(estado), fondoDe(guion.conjunto)]
        : centroDeLaNueva(estado, guion);
      const [x, y, z] = esquinaDe(centro);
      // Los bytes se cuentan de izquierda a derecha y desde el renglón de arriba.
      return {
        en: [x + (guion.primerByte + cual) * 0.225, y + 3 * 0.9 - 0.05, z + 0.11],
        mide: [0.2, 0.8, 0.12],
      };
    }
    case 'en-el-selector':
      return {
        en: [datoX(guion.via) + (cual - 1.5) * 0.75, 1.4, DELANTE.primera],
        mide: [0.65, 0.4, 1.2],
      };
    case 'en-el-alineador':
      return { en: [DATOS.centro + (cual - 1.5) * 1.1, 1.1, DELANTE.segunda], mide: [0.95, 0.4, 1.7] };
    case 'en-el-registro':
      // x86 guarda el byte de menos peso primero, y en el registro ese es el de la derecha.
      return { en: [DATOS.centro + (3.5 - cual) * 1.1, 0.6, DELANTE.tercera], mide: [0.95, 0.4, 1.7] };
  }
}

function bytesPedidos(estado: Estado): readonly Solido[] {
  const { primerByte } = GUIONES[estado.historia];
  const deViaje = estado.sitio !== 'guardados';
  return rango(4).map((cual) => {
    const { en, mide } = sitioDelByte(estado, cual);
    return caja(`byte/${String(cual)}`, 'byte', en, mide, 'dato', {
      luz: 1,
      aparte: deViaje ? [4, 4, 7] : [3, 9, 12],
      turno: 0.1,
      ...(deViaje
        ? { impresos: [{ texto: String(primerByte + cual), en: [0, 0], cuerpo: 0.6, letra: 'codigo' }] }
        : {}),
    });
  });
}

/* ---- Lo que hay alrededor ---- */

function direccion({ trozo }: Estado, { pedida }: Guion): readonly Solido[] {
  const [z, sobre] = [DELANTE.tercera - 0.6, 0.4];
  const papeles = [
    { pieza: 'etiqueta', x: -24.6, ancho: 9, texto: pedida.etiqueta, tono: 0 },
    { pieza: 'indice', x: -17.8, ancho: 4.2, texto: pedida.indice, tono: -0.25 },
    { pieza: 'desplazamiento', x: -13.4, ancho: 4.2, texto: pedida.desplazamiento, tono: 0.25 },
  ];
  return [
    caja('direccion/bandeja', 'direccion', [-20, 0, z], [18.8, sobre, 3.2], 'carton', {
      luz: trozo === 'direccion' ? 0.15 : 0,
      aparte: [-3, 0, 6],
      turno: 0.2,
    }),
    ...papeles.map(({ pieza, x, ancho, texto, tono }) =>
      caja(pieza, pieza, [x, sobre, z], [ancho, 0.2, 2.4], 'papel', {
        tono,
        luz: trozo === 'direccion' || trozo === pieza ? 0.4 : 0,
        impresos: [{ texto, en: [0, 0], cuerpo: 1.2, letra: 'codigo' }],
        aparte: [-3, 3, 6],
        turno: 0.1,
      }),
    ),
  ];
}

function decodificador({ cable }: Estado, { conjunto }: Guion): readonly Solido[] {
  const encendido = cable ? conjunto : null;
  const deCadaConjunto = (id: string, x: number, largo: number, aparte: V3): Solido =>
    caja(`decodificador/${id}`, 'decodificador', [x, 2.1, fondoDe(0)], [largo, 0.14, 0.14], 'cobre', {
      copias: {
        cuantas: [1, 1, CONJUNTOS],
        paso: [0, 0, TARJETA.paso],
        luces: luces(CONJUNTOS, encendido),
        edicion: encendido === null ? 0 : encendido + 1,
      },
      aparte,
      turno: 0.8,
    });
  return [
    caja(
      'decodificador/caja',
      'decodificador',
      [-28.6, 0, FONDO],
      [5, 3, CONJUNTOS * TARJETA.paso + 0.6],
      'laca',
      {
        aparte: [-6, 0, 0],
        turno: 0.8,
      },
    ),
    rotulo('decodificador', 'decodificador', [-28.6, 3, FONDO], [4.4, 2.2], '6 bits', 1.1, {
      aparte: [-6, 0, 0],
      turno: 0.8,
    }),
    deCadaConjunto('cables', -25.1, 1.98, [-5, 0, 0]),
    deCadaConjunto('cables-del-otro-fichero', -5.975, 1.62, [0, 0, 0]),
    hilo('indice/hilo', 'indice', [-17.8, 0.6, 19.4], [-28.6, 3, 9.2], {
      arco: 3,
      luz: cable ? 0.5 : 0,
      aparte: [-5, 0, 3],
      turno: 0.5,
    }),
  ];
}

function comparacion(estado: Estado, { conjunto, via: buena, acierta, llena }: Guion): readonly Solido[] {
  const { comparando, sabido } = estado;
  const z = DELANTE.primera;
  const desde = fondoDe(conjunto) + 0.3;
  const aparte: V3 = [-3, 0, 4];
  return [
    ...rango(VIAS).flatMap((via): Solido[] => {
      const x = etiquetaX(via);
      const coincide = comparando && acierta && via === buena;
      return [
        caja(`comparadores/${String(via)}`, 'comparadores', [x, 0, z], [1.5, 1.3, 1.5], 'laca', {
          luz: coincide ? 1 : 0,
          aparte,
          turno: 0.3,
        }),
        rotulo(`comparadores/${String(via)}`, 'comparadores', [x, 1.3, z + 0.1], [1, 1], '=', 0.9, {
          luz: coincide ? 0.6 : 0,
          aparte,
          turno: 0.3,
        }),
        ...(comparando
          ? [
              hilo(
                `comparadores/hilo/${String(via)}`,
                'comparadores',
                [x, llena ? alturaDe(estado) + 0.1 : TARJETA.separador + 0.1, desde],
                [x, 1.3, z],
                {
                  // El del conjunto 0 pasa por encima de los otros 63.
                  arco: conjunto === 0 ? 2 : 0.6,
                  luz: 0.1,
                  aparte,
                  turno: 0.3,
                },
              ),
            ]
          : []),
      ];
    }),
    caja('comparadores/cable-comun', 'comparadores', [-16.2, 0, z + 1.6], [14.4, 0.25, 0.25], 'cobre', {
      luz: comparando ? 0.2 : 0,
      aparte,
      turno: 0.3,
    }),
    hilo('etiqueta/hilo', 'etiqueta', [-24.6, 0.6, 19.4], [-23.4, 0.2, z + 1.6], {
      arco: 1.2,
      luz: comparando ? 0.2 : 0,
      aparte: [-3, 0, 5],
      turno: 0.2,
    }),
    caja('acierto', 'acierto', [-5.98, 0, z], [2, 1.2, 2], 'papel', {
      luz: sabido && acierta ? 0.7 : 0,
      impresos: sabido ? [{ texto: acierta ? '1' : '0', en: [0, 0], cuerpo: 1.4, letra: 'codigo' }] : [],
      aparte: [-1, 3, 6],
      turno: 0.2,
    }),
    hilo('acierto/hilo', 'acierto', [etiquetaX(VIAS - 1) + 0.75, 0.6, z], [-6.98, 0.6, z], {
      luz: sabido && acierta ? 1 : 0,
      aparte: [-3, 0, 6],
      turno: 0.2,
    }),
  ];
}

function salida(estado: Estado, { via: elegida }: Guion): readonly Solido[] {
  const { primera, segunda, tercera } = DELANTE;
  const orden: readonly Sitio[] = ['guardados', 'en-el-selector', 'en-el-alineador', 'en-el-registro'];
  const haPasado = (sitio: Sitio): boolean => orden.indexOf(estado.sitio) >= orden.indexOf(sitio);
  return [
    caja('selector-de-via/barra', 'selector-de-via', [DATOS.centro, 0, primera], [31, 0.9, 2.2], 'laca', {
      aparte: [3, 0, 5],
      turno: 0.2,
    }),
    ...rango(VIAS).map((via) =>
      caja(
        `selector-de-via/${String(via)}`,
        'selector-de-via',
        [datoX(via), 0.9, primera],
        [3.3, 0.5, 1.6],
        'resina',
        {
          luz: via === elegida && haPasado('en-el-selector') ? 0.6 : 0,
          aparte: [3, 2, 5],
          turno: 0.1,
        },
      ),
    ),
    hilo(
      'alineador/entrada',
      'alineador',
      [datoX(elegida), 0.5, primera + 1.1],
      [DATOS.centro, 0.5, segunda - 1.2],
      {
        luz: haPasado('en-el-alineador') ? 1 : 0,
        aparte: [4, 0, 6],
        turno: 0.2,
      },
    ),
    caja('alineador/caja', 'alineador', [DATOS.centro, 0, segunda], [9, 1.1, 2.4], 'laca', {
      aparte: [4, 0, 7],
      turno: 0.1,
    }),
    hilo('desplazamiento/hilo', 'desplazamiento', [-11.3, 0.5, 20.8], [6.5, 0.5, segunda], {
      arco: 1.5,
      luz: haPasado('en-el-alineador') ? 1 : 0,
      aparte: [0, 0, 6],
      turno: 0.2,
    }),
    hilo(
      'registro/entrada',
      'registro',
      [DATOS.centro, 0.5, segunda + 1.2],
      [DATOS.centro, 0.3, tercera - 1.2],
      {
        luz: haPasado('en-el-registro') ? 1 : 0,
        aparte: [4, 0, 8],
        turno: 0.1,
      },
    ),
    caja('registro/bandeja', 'registro', [DATOS.centro, 0, tercera], [9.4, 0.5, 2.4], 'carton', {
      aparte: [4, 0, 9],
      turno: 0,
    }),
    caja('registro/casillas', 'registro', [DATOS.centro - 3.5 * 1.1, 0.5, tercera], [1, 0.1, 1.9], 'papel', {
      copias: { cuantas: [VIAS, 1, 1], paso: [1.1, 0, 0] },
      aparte: [4, 1, 9],
      turno: 0,
    }),
  ];
}

const PREDICCION: readonly Solido[] = [
  caja('prediccion-de-via', 'prediccion-de-via', [-5.98, 0, DELANTE.segunda], [2.8, 1, 2.2], 'laca', {
    aparte: [-1, 0, 6],
    turno: 0.3,
  }),
  rotulo('prediccion-de-via', 'prediccion-de-via', [-5.98, 1, DELANTE.segunda], [2.5, 1.2], '¿vía?', 0.75, {
    aparte: [-1, 0, 6],
    turno: 0.3,
  }),
  hilo('prediccion-de-via/hilo', 'prediccion-de-via', [-4.58, 0.5, DELANTE.segunda], [-3, 0.5, 13.7], {
    aparte: [1, 0, 5],
    turno: 0.3,
  }),
];

const EN_CAMINO = 24;

function detras({ apuntado, encontrada }: Estado): readonly Solido[] {
  const [x, z] = [31.6, 9];
  const aparte: V3 = [6, 0, 4];
  const tarjetas = 36;
  const lejos = { aparte: [7, 0, -3], turno: 0.7 } as const;
  return [
    caja('fallos-en-camino/bandeja', 'fallos-en-camino', [x, 0, z], [4.6, 0.4, 12.6], 'carton', {
      aparte,
      turno: 0.4,
    }),
    caja('fallos-en-camino/lista', 'fallos-en-camino', [x - 1.05, 0.4, z - 5.5], [1.9, 0.25, 0.8], 'papel', {
      copias: {
        cuantas: [2, 1, EN_CAMINO / 2],
        paso: [2.1, 0, 1],
        luces: luces(EN_CAMINO, apuntado ? 0 : null),
        edicion: apuntado ? 1 : 0,
      },
      aparte: [6, 2, 4],
      turno: 0.3,
    }),
    hilo('fallos-en-camino/hilo', 'fallos-en-camino', [x, 0.5, z - 6.3], [DETRAS.x, 0.5, DETRAS.z + 8.5], {
      luz: apuntado ? 1 : 0,
      aparte: [6, 0, 1],
      turno: 0.4,
    }),
    caja('l2/suelo', 'l2', [DETRAS.x, -0.5, DETRAS.z], [9.4, 0.5, 17], 'carton', lejos),
    ...[-1, 1].map((lado) =>
      caja(
        `l2/pared/${lado < 0 ? 'izquierda' : 'derecha'}`,
        'l2',
        [DETRAS.x + lado * 4.55, 0, DETRAS.z],
        [0.3, 4.5, 17],
        'carton',
        lejos,
      ),
    ),
    caja('l2/tarjetas', 'l2', [DETRAS.x, 0, DETRAS.z - 7.7], [8.4, 5.6, 0.24], 'papel', {
      copias: {
        cuantas: [1, 1, tarjetas],
        paso: [0, 0, 0.44],
        luces: luces(tarjetas, encontrada ? tarjetas - 1 : null, 16),
        edicion: encontrada ? 1 : 0,
      },
      ...lejos,
    }),
  ];
}

export function montaje(estado: Estado): Montaje {
  const guion = GUIONES[estado.historia];
  return {
    metros: 0.01,
    pose: { mira: [4, 1, 6], distancia: 152, grados: 12, altura: 38 },
    solidos: [
      ...CAJONES,
      ...cerradas(guion),
      ...tarjetaDeEtiquetas(estado, guion),
      ...tarjetaDeDatos(estado, guion),
      ...bytesPedidos(estado),
      ...direccion(estado, guion),
      ...decodificador(estado, guion),
      ...comparacion(estado, guion),
      ...salida(estado, guion),
      ...PREDICCION,
      ...detras(estado),
    ],
  };
}
