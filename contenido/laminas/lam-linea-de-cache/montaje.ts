/**
 * La L1 y la L2 a la misma escala, y uno de los 64 conjuntos visto con lupa.
 *
 * Cada cuadrito de las dos cachés es una línea de 64 bytes: 512 en la L1, arriba a la izquierda, y 16 384 en la L2,
 * delante. Así se ve lo pequeña que es la primera. El índice levanta una columna de la L1, y el tablero de en medio
 * enseña lo que hay en ella: ocho vías, cada una con su microetiqueta y sus 64 bytes. Los ocho bytes que pide la carga
 * son siempre los mismos ocho, y por eso se les ve viajar hasta el registro.
 *
 * La guía de AMD no dice cuántos bits tiene una microetiqueta, así que aquí es un dibujo de cuatro clavijas, y lo que
 * importa es si dos dibujos son iguales.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export const CONJUNTOS = 64;
export const VIAS = 8;
export const BYTES_POR_LINEA = 64;
/** 1 MiB en líneas de 64 bytes. */
export const LINEAS_DE_LA_L2 = [256, 64] as const;
/** Lo que cabe en el camino de la L2 a la L1 de una vez. */
export const POR_TANDA = 32;
const PEDIDOS = 8;

/** Los doce bits bajos de la dirección que se busca: el conjunto 41 y el byte 24. */
export const INDICE = '101001';
export const DESPLAZAMIENTO = '011000';
const CONJUNTO = Number.parseInt(INDICE, 2);
const PRIMER_BYTE = Number.parseInt(DESPLAZAMIENTO, 2);

export interface Estado {
  readonly historia: 'acierto' | 'fallo';
  /** Si el índice ha elegido ya el conjunto. */
  readonly elegido: boolean;
  /** Dónde está el resumen de la dirección que se busca. */
  readonly resumen: 'direccion' | 'comparando' | 'en-la-via';
  /** Si se ha apartado la vía que coincide. */
  readonly leida: boolean;
  readonly senalados: boolean;
  readonly enElRegistro: boolean;
  /** La línea que falta en la L1: sin pedir, contestada por la L2, a medio llegar o en su vía. */
  readonly linea: 'sin-pedir' | 'encontrada' | 'llegando' | 'puesta';
  readonly recorrido: string | null;
  readonly paso: number;
}

/** El conjunto 41 abierto, con la línea que se busca en una de sus vías. */
export const REPOSO: Estado = {
  historia: 'acierto',
  elegido: true,
  resumen: 'direccion',
  leida: false,
  senalados: false,
  enElRegistro: false,
  linea: 'sin-pedir',
  recorrido: null,
  paso: 0,
};

type Cambio = Partial<Omit<Estado, 'recorrido' | 'paso'>>;
/** Qué cambia en cada paso de cada recorrido. Lo que no se dice sigue como estaba. */
const CAMBIOS = {
  acierto: [
    { elegido: false },
    { elegido: true },
    { resumen: 'comparando' },
    { resumen: 'en-la-via', leida: true },
    { senalados: true },
    { enElRegistro: true },
  ],
  fallo: [
    { historia: 'fallo', resumen: 'comparando' },
    { linea: 'encontrada' },
    { linea: 'llegando' },
    { linea: 'puesta', resumen: 'en-la-via' },
  ],
} as const satisfies Readonly<Record<string, readonly Cambio[]>>;

function enOrden(recorrido: keyof typeof CAMBIOS): readonly Estado[] {
  const cambios: readonly Cambio[] = CAMBIOS[recorrido];
  return cambios.map((_, paso) => ({
    ...REPOSO,
    ...cambios.slice(0, paso + 1).reduce<Cambio>((todo, uno) => ({ ...todo, ...uno }), {}),
    recorrido,
    paso,
  }));
}
const PASOS: Readonly<Record<keyof typeof CAMBIOS, readonly Estado[]>> = {
  acierto: enOrden('acierto'),
  fallo: enOrden('fallo'),
};

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas ---- */

/** El lado de una línea en las dos cachés. Es el mismo en las dos para poder compararlas. */
const LINEA = 0.2;
/** Lo que está unido por un hilo sube lo mismo al separarse, para que ninguno se suelte. */
const VUELO = 3.2;
const JUNTO: V3 = [0, VUELO, 0];
const ENCIMA: V3 = [0, VUELO + 1.2, 0];

const L1 = { x: -18.2, z: -14.3, ancho: 17.4, fondo: 5.8, alto: 0.6 } as const;
const REJILLA_L1 = { x: L1.x - (CONJUNTOS * LINEA) / 2, z: -13.4 } as const;
const DIRECCION = { x: 9.6, z: -14.3, ancho: 35.6, fondo: 5.8, alto: 0.6 } as const;
const GRUPO = { ancho: 10.7, indice: 8.6, desplazamiento: 19.9 } as const;

const TABLERO = { x: -3.2, z: -3.6, ancho: 47.8, fondo: 14, alto: 1 } as const;
const VIA = { x: -4, ancho: 45.4, fondo: 1.26, alto: 0.4, paso: 1.38, primera: -7.9 } as const;
const BYTE = 0.6;
const PRIMERA_CELDA = -19.9;
const MICROETIQUETA = -23.6;
/** La vía de la que se habla. En el acierto tiene la línea; en el fallo, es la que la recibe. */
export const LA_VIA = 3;
const viaZ = (via: number): number => VIA.primera + via * VIA.paso;

const L2 = { x: 0, z: 14.4, ancho: 53.6, fondo: 16, alto: 0.8 } as const;
const REJILLA_L2 = { x: -(LINEAS_DE_LA_L2[0] * LINEA) / 2, z: 7.2 } as const;
/** Dónde está en la L2 la línea que se pide. Un sitio cualquiera de su rejilla. */
const EN_LA_L2: V3 = [-6.3, L2.alto, 12.1];
const CAMINO_Z = 4.9;
const REGISTRO = { x: 24.2, z: -3, ancho: 6.4, fondo: 4 } as const;

/** Cuatro clavijas subidas o bajadas. El resumen de la dirección que se busca es el primero. */
const BUSCADO = '1011';
const DIBUJOS = ['0110', '1100', '0011', '1001', '0101', '1110', '0001', '1000'] as const;
export const microetiquetaDe = (via: number, { historia, linea }: Estado): string =>
  via === LA_VIA && (historia === 'acierto' || linea === 'puesta') ? BUSCADO : (DIBUJOS[via] ?? '');

/* ---- Piezas de papel ---- */

type Resto = Partial<Pick<Solido, 'tono' | 'luz' | 'aparte' | 'turno' | 'giro' | 'impresos' | 'copias'>>;
const caja = (
  id: string,
  pieza: string | undefined,
  en: V3,
  mide: V3,
  material: Material,
  resto: Resto = {},
): Solido => ({
  id,
  ...(pieza === undefined ? {} : { pieza }),
  forma: 'caja',
  en,
  mide,
  material,
  ...resto,
});
const hilo = (
  id: string,
  pieza: string,
  [en, hasta]: readonly [V3, V3],
  {
    arco,
    tendido = true,
    luz = 0,
  }: { readonly arco: number; readonly tendido?: boolean; readonly luz?: number },
): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  // Sin tender se queda recogido en su pie, y sigue siendo el mismo cuando se tiende.
  en: tendido ? en : [en[0], en[1] - 0.5, en[2]],
  hasta: tendido ? hasta : [en[0], en[1] - 0.49, en[2]],
  radio: 0.12,
  arco: tendido ? arco : 0,
  material: 'cobre',
  luz: tendido ? luz : 0,
  aparte: JUNTO,
  turno: 0.4,
});
const codigo = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): Impreso => ({
  texto,
  en,
  cuerpo,
  letra: 'codigo',
});
const letra = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'],
  tinta: Impreso['tinta'] = 'tinta',
): Impreso => ({ texto, en, cuerpo, tinta, letra: 'interfaz' });

/** Las cuatro clavijas de un resumen, sobre su base. */
const clavijas = (
  id: string,
  pieza: string,
  dibujo: string,
  [x, y, z]: V3,
  aparte: V3,
  luz = 0,
  alta = 0.75,
): readonly Solido[] =>
  Array.from(dibujo, (una, i): Solido => ({
    id: `${id}-clavija-${String(i)}`,
    pieza,
    forma: 'cilindro',
    en: [x + (i - 1.5) * 1.1, y, z],
    mide: [0.62, una === '1' ? alta : 0.14, 0.62],
    material: una === '1' ? 'cobre' : 'estaño',
    luz,
    aparte,
    turno: 0.2,
  }));

/* ---- La dirección ---- */

function direccion({ resumen, historia, elegido, senalados, enElRegistro }: Estado): readonly Solido[] {
  const arriba = DIRECCION.alto + 0.3;
  const grupo = (
    id: 'indice' | 'desplazamiento',
    nombre: string,
    bits: string,
    activo: boolean,
  ): readonly Solido[] => [
    caja(
      `base-del-${id}`,
      id,
      [GRUPO[id], DIRECCION.alto, DIRECCION.z + 0.75],
      [GRUPO.ancho, 0.3, 4],
      'carton',
      {
        tono: 0.3,
        aparte: JUNTO,
        turno: 0.5,
        impresos: [letra(nombre, 1.2, [0, 1.25])],
      },
    ),
    ...Array.from(bits, (bit, i) =>
      caja(
        `bit-del-${id}-${String(i)}`,
        id,
        [GRUPO[id] + (i - 2.5) * 1.7, arriba, DIRECCION.z + 0.15],
        [1.5, activo ? 0.7 : 0.3, 1.9],
        'papel',
        { tono: bit === '1' ? 0.4 : 0, aparte: ENCIMA, turno: 0.25, impresos: [codigo(bit, 1.3)] },
      ),
    ),
  ];
  const enLaDireccion: V3 = [-3.4, DIRECCION.alto + 0.5, DIRECCION.z + 1.9];
  const comparando: V3 = [
    MICROETIQUETA,
    TABLERO.alto + 2.2,
    historia === 'acierto' ? viaZ(LA_VIA) : viaZ(0) - 1.6,
  ];
  const enLaVia: V3 = [MICROETIQUETA, TABLERO.alto + VIA.alto + 2, viaZ(LA_VIA)];
  const donde = resumen === 'direccion' ? enLaDireccion : resumen === 'comparando' ? comparando : enLaVia;
  return [
    caja(
      'placa-de-la-direccion',
      'direccion',
      [DIRECCION.x, 0, DIRECCION.z],
      [DIRECCION.ancho, DIRECCION.alto, DIRECCION.fondo],
      'carton',
      { impresos: [letra('dirección lineal', 1.3, [-11.6, -2.15])] },
    ),
    caja('bits-altos', 'direccion', [-3.4, DIRECCION.alto, DIRECCION.z + 0.9], [8.6, 0.5, 3.7], 'papel', {
      tono: 0.1,
      aparte: JUNTO,
      turno: 0.5,
      impresos: [letra('12 y más', 1.2, [0, -0.95])],
    }),
    ...grupo('indice', 'índice', INDICE, elegido),
    ...grupo('desplazamiento', 'desplazamiento', DESPLAZAMIENTO, senalados),
    // El resumen de la dirección sale de ella y va a compararse con los del conjunto.
    caja(
      'resumen',
      resumen === 'direccion' ? 'direccion' : 'microetiqueta',
      donde,
      [4.9, 0.25, 1.2],
      'papel',
      {
        tono: 0.5,
        luz: resumen === 'direccion' ? 0 : 0.6,
        aparte: ENCIMA,
        turno: 0.2,
      },
    ),
    ...clavijas(
      'resumen',
      resumen === 'direccion' ? 'direccion' : 'microetiqueta',
      BUSCADO,
      [donde[0], donde[1] + 0.25, donde[2]],
      ENCIMA,
      resumen === 'direccion' ? 0 : 0.6,
    ),
    hilo(
      'del-indice-al-conjunto',
      'indice',
      [
        // Por delante de los bits altos, para no tapar lo que dicen.
        [GRUPO.indice - 5, arriba, DIRECCION.z + 2.6],
        [REJILLA_L1.x + (CONJUNTO + 0.5) * LINEA, L1.alto + 1, REJILLA_L1.z + VIAS * LINEA + 0.1],
      ],
      { arco: 0.5, tendido: elegido, luz: elegido ? 0.5 : 0 },
    ),
    hilo(
      'del-desplazamiento-al-byte',
      'desplazamiento',
      [
        [GRUPO.desplazamiento - 3, arriba, DIRECCION.z + 2.4],
        [byteX(PRIMER_BYTE + 4), TABLERO.alto + 2.6, viaZ(LA_VIA) - 0.5],
      ],
      { arco: 2, tendido: senalados && !enElRegistro, luz: 0.9 },
    ),
  ];
}

/* ---- La L1 y el conjunto elegido ---- */

const byteX = (i: number): number => PRIMERA_CELDA + i * BYTE;

const laL1 = ({ elegido }: Estado): readonly Solido[] => {
  const columnaX = REJILLA_L1.x + (CONJUNTO + 0.5) * LINEA;
  const medio = REJILLA_L1.z + (VIAS * LINEA) / 2;
  return [
    caja('placa-de-la-l1', 'l1d', [L1.x, 0, L1.z], [L1.ancho, L1.alto, L1.fondo], 'carton', {
      tono: 0.1,
      impresos: [letra('L1 de datos · 32 KiB', 1.3, [0, -1.6])],
    }),
    caja(
      'lineas-de-la-l1',
      'l1d',
      [REJILLA_L1.x + LINEA / 2, L1.alto, REJILLA_L1.z + LINEA / 2],
      [LINEA * 0.8, 0.3, LINEA * 0.8],
      'cobre',
      { copias: { cuantas: [CONJUNTOS, 1, VIAS], paso: [LINEA, 0, LINEA] }, aparte: JUNTO, turno: 0.5 },
    ),
    // La columna que dice el índice.
    caja(
      'columna-elegida',
      'conjunto',
      [columnaX, L1.alto, medio],
      [LINEA * 1.3, elegido ? 1.5 : 0.2, VIAS * LINEA + 0.1],
      'papel',
      { tono: 0.4, luz: elegido ? 0.7 : 0, aparte: JUNTO, turno: 0.4 },
    ),
    // De la columna al tablero, como los bordes de una lupa.
    ...([-1, 1] as const).map((lado) =>
      hilo(
        `lupa-${lado < 0 ? 'izquierda' : 'derecha'}`,
        'conjunto',
        [
          [columnaX + lado * 0.1, L1.alto + 0.9, medio + 0.9],
          [TABLERO.x + lado * (TABLERO.ancho / 2 - 0.3), TABLERO.alto, TABLERO.z - TABLERO.fondo / 2 + 0.3],
        ],
        { arco: 0.5, tendido: elegido, luz: 0.15 },
      ),
    ),
  ];
};

/** Las líneas de una vía, en tramos: los ocho bytes que se piden van sueltos. */
function vias(estado: Estado): readonly Solido[] {
  const { historia, elegido, leida, senalados, enElRegistro, linea, resumen } = estado;
  /** Las vías están guardadas dentro del tablero hasta que se elige el conjunto. */
  const suelo = elegido ? TABLERO.alto : 0.05;
  return Array.from({ length: VIAS }, (_, via) => via).flatMap((via): readonly Solido[] => {
    const suya = via === LA_VIA;
    const y = suelo + (suya && leida ? 1.3 : 0);
    const cara = y + VIA.alto;
    const z = viaZ(via);
    const vacia = suya && historia === 'fallo' && (linea === 'llegando' || linea === 'puesta');
    const tramo = (id: string, desde: number, cuantos: number): Solido =>
      caja(
        `${id}-de-la-via-${String(via)}`,
        'datos',
        [byteX(desde), vacia ? y - 0.1 : cara, z],
        [BYTE * 0.82, 0.3, 0.92],
        'papel',
        {
          tono: 0.05 + (via % 2) * 0.2,
          luz: suya && leida && !senalados ? 0.4 : 0,
          copias: { cuantas: [cuantos, 1, 1], paso: [BYTE, 0, 0] },
          aparte: ENCIMA,
          turno: 0.2,
        },
      );
    return [
      caja(`via-${String(via)}`, 'via', [VIA.x, y, z], [VIA.ancho, VIA.alto, VIA.fondo], 'carton', {
        tono: suya && leida ? 0.4 : via % 2 === 0 ? 0 : 0.15,
        aparte: JUNTO,
        turno: 0.4,
      }),
      caja(
        `base-de-la-microetiqueta-${String(via)}`,
        'microetiqueta',
        [MICROETIQUETA, cara, z],
        [4.9, 0.12, 1.06],
        'papel',
        {
          tono: 0.2,
          aparte: ENCIMA,
          turno: 0.2,
        },
      ),
      ...clavijas(
        `microetiqueta-${String(via)}`,
        'microetiqueta',
        microetiquetaDe(via, estado),
        [MICROETIQUETA, cara + 0.12, z],
        ENCIMA,
        suya && resumen === 'en-la-via' ? 0.9 : 0,
        // Guardadas no pueden asomar por encima del tablero.
        elegido ? 0.75 : 0.2,
      ),
      ...(suya
        ? [
            tramo('antes', 0, PRIMER_BYTE),
            ...Array.from({ length: PEDIDOS }, (__, i): Solido => {
              const sube = senalados && !enElRegistro ? 0.7 : 0;
              return caja(
                `byte-${String(i)}`,
                'datos',
                enElRegistro
                  ? [REGISTRO.x + (i - 3.5) * BYTE, 1.1, REGISTRO.z + 0.7]
                  : [byteX(PRIMER_BYTE + i), (vacia ? y - 0.1 : cara) + sube, z],
                [BYTE * 0.82, 0.3, enElRegistro ? 1.4 : 0.92],
                'papel',
                { tono: 0.45, luz: senalados ? 1 : 0, aparte: ENCIMA, turno: 0.15 },
              );
            }),
            tramo('despues', PRIMER_BYTE + PEDIDOS, BYTES_POR_LINEA - PRIMER_BYTE - PEDIDOS),
          ]
        : [tramo('datos', 0, BYTES_POR_LINEA)]),
    ];
  });
}

const tablero = ({ elegido }: Estado): readonly Solido[] => {
  const cabecera = TABLERO.z - TABLERO.fondo / 2 + 0.95;
  return [
    caja(
      'tablero',
      'conjunto',
      [TABLERO.x, 0, TABLERO.z],
      [TABLERO.ancho, TABLERO.alto, TABLERO.fondo],
      'oxido',
      {
        tono: -0.1,
      },
    ),
    caja(
      'rotulo-de-las-microetiquetas',
      'microetiqueta',
      [-23, elegido ? TABLERO.alto : 0.5, cabecera],
      [7.3, 0.2, 1.4],
      'papel',
      {
        tono: 0.3,
        aparte: JUNTO,
        turno: 0.4,
        impresos: [letra('microetiqueta', 1, [0, 0])],
      },
    ),
    caja(
      'rotulo-de-los-datos',
      'datos',
      [-0.7, elegido ? TABLERO.alto : 0.5, cabecera],
      [36, 0.2, 1.4],
      'papel',
      {
        tono: 0.3,
        aparte: JUNTO,
        turno: 0.4,
        impresos: [letra('64 bytes', 1.1, [-14.6, 0])],
      },
    ),
    caja(
      'rotulo-del-conjunto',
      'conjunto',
      [12.5, elegido ? TABLERO.alto + 0.2 : 0.4, cabecera],
      [9, 0.2, 1.4],
      'papel',
      {
        tono: 0.5,
        aparte: JUNTO,
        turno: 0.4,
        impresos: [letra(`conjunto ${String(CONJUNTO)}`, 1.15, [0, 0])],
      },
    ),
  ];
};

const registro = (): readonly Solido[] => [
  caja(
    'placa-del-registro',
    undefined,
    [REGISTRO.x, 0, REGISTRO.z],
    [REGISTRO.ancho, 0.8, REGISTRO.fondo],
    'silicio',
    {
      tono: -0.1,
    },
  ),
  caja(
    'hueco-del-registro',
    undefined,
    [REGISTRO.x, 0.8, REGISTRO.z + 0.7],
    [PEDIDOS * BYTE + 0.4, 0.3, 1.8],
    'papel',
    {
      tono: -0.2,
      aparte: JUNTO,
      turno: 0.4,
    },
  ),
  caja('rotulo-del-registro', undefined, [REGISTRO.x, 0.8, REGISTRO.z - 1.15], [5.8, 0.2, 1.4], 'papel', {
    tono: 0.3,
    aparte: JUNTO,
    turno: 0.4,
    impresos: [letra('registro', 1.1, [0, 0])],
  }),
];

/* ---- La L2 y el camino ---- */

function laL2({ linea }: Estado): readonly Solido[] {
  const pedida = linea !== 'sin-pedir';
  const enLaVia = TABLERO.alto + VIA.alto;
  /** Las dos mitades de la línea: una llega antes que la otra. */
  const tanda = (cual: 0 | 1): Solido => {
    const puesta = linea === 'puesta' || (linea === 'llegando' && cual === 0);
    const enSuSitio: V3 = [byteX(cual * POR_TANDA), enLaVia, viaZ(LA_VIA)];
    const enElCamino: V3 = [byteX(0), 1.2, CAMINO_Z];
    const encima: V3 = [byteX(0), L2.alto + 1.6 + cual * 0.9, EN_LA_L2[2] - 1.6 - cual * 1.1];
    const dentro: V3 = [byteX(0), 0.2, EN_LA_L2[2]];
    return caja(
      `tanda-${String(cual + 1)}`,
      pedida && linea !== 'encontrada' ? 'l1d' : 'l2',
      puesta ? enSuSitio : linea === 'llegando' ? enElCamino : linea === 'encontrada' ? encima : dentro,
      [BYTE * 0.82, 0.32, 0.92],
      'papel',
      {
        tono: 0.4,
        luz: pedida ? 0.9 : 0,
        copias: { cuantas: [POR_TANDA, 1, 1], paso: [BYTE, 0, 0] },
        aparte: pedida ? ENCIMA : [0, 0, 0],
        turno: 0.2,
      },
    );
  };
  return [
    caja('placa-de-la-l2', 'l2', [L2.x, 0, L2.z], [L2.ancho, L2.alto, L2.fondo], 'resina', {
      tono: 0.1,
      impresos: [letra('L2 · 1 MiB', 2, [-19.4, 6.65], 'claro')],
    }),
    caja(
      'lineas-de-la-l2',
      'l2',
      [REJILLA_L2.x + LINEA / 2, L2.alto, REJILLA_L2.z + LINEA / 2],
      [LINEA * 0.8, 0.3, LINEA * 0.8],
      'cobre',
      {
        tono: -0.15,
        copias: { cuantas: [LINEAS_DE_LA_L2[0], 1, LINEAS_DE_LA_L2[1]], paso: [LINEA, 0, LINEA] },
        aparte: JUNTO,
        turno: 0.6,
      },
    ),
    caja('la-linea-en-la-l2', 'l2', EN_LA_L2, pedida ? [0.5, 1.5, 0.5] : [LINEA, 0.32, LINEA], 'papel', {
      luz: pedida ? 1 : 0,
      aparte: JUNTO,
      turno: 0.4,
    }),
    // Treinta y dos carriles, uno por byte.
    caja('camino-de-la-l2', 'l2', [byteX(0), 0.5, CAMINO_Z], [BYTE * 0.5, 0.2, 3.6], 'oro', {
      copias: { cuantas: [POR_TANDA, 1, 1], paso: [BYTE, 0, 0] },
      luz: linea === 'llegando' ? 0.8 : 0,
      aparte: JUNTO,
      turno: 0.5,
    }),
    caja('rotulo-del-camino', 'l2', [4.6, 0, CAMINO_Z], [9, 0.5, 2.2], 'carton', {
      tono: 0.3,
      aparte: JUNTO,
      turno: 0.5,
      impresos: [letra('32 bytes', 1.8, [0, 0])],
    }),
    tanda(0),
    tanda(1),
  ];
}

/** La pieza de la que se habla lleva la luz entera, y las que ya se han visto, un rastro. */
function luces({ recorrido, paso }: Estado): ReadonlyMap<string, number> {
  const pasos = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos.slice(0, paso + 1) ?? [];
  return new Map(pasos.map(({ pieza }, lugar) => [pieza, lugar === paso ? 0.8 : 0.12]));
}

/** Con ocho vías iguales, solo se enciende del todo la que se lee. */
const DE_OTRA_VIA = new RegExp(`(?:via|microetiqueta)-(?!${String(LA_VIA)})\\d`);

export function montaje(estado: Estado): Montaje {
  const luz = luces(estado);
  const conLuz = (uno: Solido): Solido => {
    const suya = uno.pieza === undefined ? undefined : luz.get(uno.pieza);
    if (suya === undefined) return uno;
    const compara = estado.resumen === 'comparando' && uno.pieza === 'microetiqueta';
    const parte = DE_OTRA_VIA.test(uno.id) && !compara ? 0.15 : 1;
    return { ...uno, luz: Math.max(suya * parte, uno.luz ?? 0) };
  };
  return {
    metros: 0.01,
    pose: { mira: [0, 0, 2.4], distancia: 116, grados: -12, altura: 52 },
    solidos: [
      ...direccion(estado),
      ...laL1(estado),
      ...tablero(estado),
      ...vias(estado),
      ...registro(),
      ...laL2(estado),
    ].map(conLuz),
  };
}
