/**
 * Los 120 bytes de un futuro, uno a uno, y tres plantillas de cartulina. Son siempre los mismos bytes. Lo que cambia con
 * el estado es la plantilla que se les pone encima, y es el byte 117 el que dice cuál toca. Las que no tocan están detrás,
 * en su fichero.
 *
 * De `trozo` sale una flecha que cae dentro del propio futuro, en el byte 26. Delante, lo que se le pregunta y lo que
 * contesta.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = {
  'dos-preguntas': ['sin-empezar', 'datos', 'trozo', 'estado', 'esperado', 'acabada'],
} as const;
type Pieza = (typeof RECORRIDOS)['dos-preguntas'][number] | 'en-la-espera' | 'relleno';
/** Lo que puede decir el byte del estado, con la plantilla que le toca. El 2, con pánico, comparte la del 1. */
const PLANTILLAS = { 0: 'sin-empezar', 3: 'en-la-espera', 1: 'acabada' } as const;
type Numero = keyof typeof PLANTILLAS;

export interface Estado {
  readonly numero: Numero;
  /** La plantilla que está puesta sobre los bytes. Mientras la función corre no hay ninguna. */
  readonly puesta: Numero | null;
  /** Lo que ya está escrito. */
  readonly escrito: readonly ('datos' | 'trozo')[];
  /** Lo último que se le ha preguntado o que ha contestado. */
  readonly dice: 'poll' | 'Pending' | 'Ready' | null;
  readonly toca: Pieza | null;
}
const PARADA = { numero: 3, puesta: 3, escrito: ['datos', 'trozo'], dice: 'Pending' } as const;
export const REPOSO: Estado = { ...PARADA, toca: null };
const PASOS: Readonly<Record<(typeof RECORRIDOS)['dos-preguntas'][number], Omit<Estado, 'toca'>>> = {
  'sin-empezar': { numero: 0, puesta: 0, escrito: [], dice: null },
  datos: { numero: 0, puesta: null, escrito: ['datos'], dice: 'poll' },
  trozo: { numero: 0, puesta: null, escrito: ['datos', 'trozo'], dice: 'poll' },
  estado: PARADA,
  esperado: { ...PARADA, dice: 'poll' },
  acabada: { numero: 1, puesta: 1, escrito: [], dice: 'Ready' },
};
export const estadoDelPaso = ((nombre, paso) => {
  const toca = suPaso(RECORRIDOS[suRecorrido(RECORRIDOS, nombre)], paso);
  return { ...PASOS[toca], toca };
}) satisfies EstadoDelPaso<Estado>;

/* ---- Los bytes ---- */

const COLUMNAS = 40;
const FILAS = 3;
const PASO = 1.3;
const LADO = 1;
const SUELO = 0.8;
const Z = 1.6;
/** Lo que levanta un byte con algo escrito, y uno en el que todavía no hay nada. */
const ALTO = { escrito: 0.95, vacio: 0.3 } as const;

/** El centro de un byte, por su número dentro del futuro. */
const enElByte = (byte: number): V3 => [
  ((byte % COLUMNAS) - (COLUMNAS - 1) / 2) * PASO,
  SUELO,
  Z + (Math.floor(byte / COLUMNAS) - (FILAS - 1) / 2) * PASO,
];
const DIRECCION = 0;
const LONGITUD = 8;
const DATOS = 16;
const ESPERADO = 116;
const ESTADO = 117;
const RELLENO = 118;
/** `trozo` empieza en el décimo de los cien, que está en el byte 26. */
const EL_DECIMO = DATOS + 10;

interface Tramo {
  readonly desde: number;
  readonly cuantos: number;
}
/** Unos cuantos bytes seguidos de una misma fila, como una sola barra. */
const barra = (
  id: string,
  pieza: Pieza,
  { desde, cuantos }: Tramo,
  {
    alto,
    material,
    texto,
    cuerpo = 1,
    ...mas
  }: { alto: number; material: Material; texto?: string; cuerpo?: number } & Mas,
): Solido => {
  const [x, y, z] = enElByte(desde);
  return caja(
    id,
    pieza,
    [x + ((cuantos - 1) * PASO) / 2, y, z],
    [cuantos * PASO - (PASO - LADO), alto, LADO],
    material,
    { ...mas, impresos: texto === undefined ? [] : [letra(texto, cuerpo)] },
  );
};

/** Los cien sietes, en los tramos que dejan las filas. Falta el décimo, que va suelto porque a él llega la flecha. */
const TRAMOS_DE_DATOS = [
  { desde: DATOS, cuantos: COLUMNAS - DATOS },
  { desde: COLUMNAS, cuantos: COLUMNAS },
  { desde: 2 * COLUMNAS, cuantos: ESPERADO - 2 * COLUMNAS },
] as const;

function bytes({ numero, escrito, toca }: Estado): readonly Solido[] {
  const hayDatos = escrito.includes('datos');
  const hayTrozo = escrito.includes('trozo');
  const alto = (hay: boolean): number => (hay ? ALTO.escrito : ALTO.vacio);
  const luz = (pieza: Pieza): number => (toca === pieza ? 1 : 0);
  const [xDecimo, yDecimo, zDecimo] = enElByte(EL_DECIMO);
  const [xDireccion, yDireccion, zDireccion] = enElByte(DIRECCION);
  return [
    barra(
      'direccion',
      'trozo',
      { desde: DIRECCION, cuantos: 8 },
      {
        alto: alto(hayTrozo),
        material: hayTrozo ? 'cobre' : 'aluminio',
        luz: luz('trozo'),
        ...(hayTrozo && { texto: 'dirección' }),
      },
    ),
    barra(
      'longitud',
      'trozo',
      { desde: LONGITUD, cuantos: 8 },
      {
        alto: alto(hayTrozo),
        material: hayTrozo ? 'cobre' : 'aluminio',
        luz: luz('trozo'),
        ...(hayTrozo && { texto: '10' }),
      },
    ),
    ...TRAMOS_DE_DATOS.map(({ desde, cuantos }): Solido => ({
      id: `datos-${String(desde)}`,
      pieza: 'datos',
      forma: 'caja',
      en: enElByte(desde),
      mide: [LADO, alto(hayDatos), LADO],
      material: hayDatos ? 'papel' : 'aluminio',
      luz: luz('datos') * 0.8,
      copias: {
        cuantas: [cuantos, 1, 1],
        paso: [PASO, 1, 1],
        ...(desde === DATOS && { menos: [EL_DECIMO - DATOS, 0, 0] as const }),
      },
    })),
    barra(
      'el-decimo',
      'datos',
      { desde: EL_DECIMO, cuantos: 1 },
      {
        alto: alto(hayDatos),
        material: hayDatos ? 'oro' : 'aluminio',
        luz: toca === 'datos' || toca === 'trozo' ? 1 : 0,
        ...(hayTrozo && { texto: '7' }),
      },
    ),
    barra(
      'la-espera',
      'esperado',
      { desde: ESPERADO, cuantos: 1 },
      {
        alto: alto(numero === 3),
        material: numero === 3 ? 'electrodo' : 'aluminio',
        luz: luz('esperado'),
      },
    ),
    barra(
      'el-numero',
      'estado',
      { desde: ESTADO, cuantos: 1 },
      {
        alto: ALTO.escrito,
        material: 'estaño',
        texto: String(numero),
        luz: luz('estado'),
      },
    ),
    barra('relleno', 'relleno', { desde: RELLENO, cuantos: 2 }, { alto: ALTO.vacio, material: 'plastico' }),
    ...flecha(
      'trozo-apunta',
      'trozo',
      [xDireccion + 3.5 * PASO, yDireccion + ALTO.escrito, zDireccion - 0.42],
      [xDecimo, yDecimo + ALTO.escrito, zDecimo - 0.42],
      { arco: 4.4, radio: 0.17, tendida: hayTrozo },
      { luz: luz('trozo') },
    ),
  ].map((solido): Solido => ({ aparte: [0, 1.2, 0], ...solido }));
}

/* ---- Las plantillas ---- */

type Punto = readonly [x: number, z: number];
/** Lo que se ve por encima de los bytes, para el nombre de la plantilla, y lo que sobra por los otros tres lados. */
const MARGEN = { detras: 2.7, delante: 0.75, lado: 0.75 } as const;
const MEDIO = [(COLUMNAS * PASO) / 2, (FILAS * PASO) / 2] as const;
const [X0, X1] = [-MEDIO[0] - MARGEN.lado, MEDIO[0] + MARGEN.lado];
const [Z0, Z1] = [-MEDIO[1] - MARGEN.detras, MEDIO[1] + MARGEN.delante];
const CONTORNO: readonly Punto[] = [
  [X0, Z0],
  [X1, Z0],
  [X1, Z1],
  [X0, Z1],
];
/** Media ventana: medio byte y un poco de aire, para que el byte asome sin rozar. */
const AIRE = LADO / 2 + 0.07;
/** Las esquinas de una ventana sobre unos bytes, en el plano de la plantilla, cuyo centro es el de la memoria. */
const deLaPlantilla = (byte: number): Punto => {
  const [x, , z] = enElByte(byte);
  return [x, z - Z];
};
function ventana({ desde, cuantos }: Tramo): readonly Punto[] {
  const [x0, z] = deLaPlantilla(desde);
  const [x1] = deLaPlantilla(desde + cuantos - 1);
  return [
    [x0 - AIRE, z - AIRE],
    [x1 + AIRE, z - AIRE],
    [x1 + AIRE, z + AIRE],
    [x0 - AIRE, z + AIRE],
  ];
}
/** La de `datos` no es un rectángulo: empieza a mitad de la primera fila y acaba a mitad de la última. */
function ventanaDeDatos(): readonly Punto[] {
  const [desdeX, z0] = deLaPlantilla(DATOS);
  const [izquierda, z1] = deLaPlantilla(COLUMNAS);
  const [derecha, z2] = deLaPlantilla(2 * COLUMNAS - 1);
  const [hastaX, z3] = deLaPlantilla(ESPERADO - 1);
  return [
    [desdeX - AIRE, z0 - AIRE],
    [derecha + AIRE, z0 - AIRE],
    [derecha + AIRE, z2 + AIRE],
    [hastaX + AIRE, z2 + AIRE],
    [hastaX + AIRE, z3 + AIRE],
    [izquierda - AIRE, z3 + AIRE],
    [izquierda - AIRE, z1 - AIRE],
    [desdeX - AIRE, z1 - AIRE],
  ];
}
const DEL_ESTADO = ventana({ desde: ESTADO, cuantos: 1 });

const CUERPO = 1.85;
/** Donde cae la flecha del byte del estado, que es quien elige la plantilla. El título acaba justo antes. */
const ELEGIDA = enElByte(ESTADO)[0] + 2.4;
const titulo = (texto: string, corrido = 0): Impreso =>
  letra(texto, CUERPO, [ELEGIDA - 1 - corrido - anchoDeLetra(texto, CUERPO) / 2, Z0 + 1.2], {
    letra: 'interfaz',
  });
/** Se lee cuando la plantilla está puesta. De pie en el fichero, la caja lo taparía a medias. */
const NADA = letra('no guarda nada', CUERPO, [0, 0.9], { letra: 'interfaz', tinta: 'acento' });
const DIBUJOS: Readonly<
  Record<Numero, { readonly huecos: readonly (readonly Punto[])[]; readonly impresos: readonly Impreso[] }>
> = {
  0: { huecos: [DEL_ESTADO], impresos: [titulo('0 · sin empezar')] },
  3: {
    huecos: [
      ventana({ desde: DIRECCION, cuantos: 16 }),
      ventanaDeDatos(),
      ventana({ desde: ESPERADO, cuantos: 1 }),
      DEL_ESTADO,
      ventana({ desde: RELLENO, cuantos: 2 }),
    ],
    impresos: [titulo('3 · en el await')],
  },
  1: {
    huecos: [DEL_ESTADO],
    impresos: [titulo('1 · acabada'), titulo('2 · con pánico', anchoDeLetra('1 · acabada', CUERPO) + 2)],
  },
};

/** El orden en el fichero, de delante atrás. La que está puesta deja libre su ranura. */
const EN_EL_FICHERO: readonly Numero[] = [0, 3, 1];
const FICHERO = { delante: -4, alto: 1.6, entre: 1.2, sube: 2 } as const;
const DE_PIE = 76;

/** Dónde está una plantilla: tumbada sobre los bytes, o de pie en su ranura, con el borde de abajo metido en la caja. */
function sitioDe(cual: Numero, puesta: Numero | null): { readonly en: V3; readonly giro: V3 } {
  // La que enseña los bytes los deja asomar. Las otras dos se posan encima.
  if (cual === puesta)
    return { en: [0, SUELO + (cual === 3 ? 0.4 : ALTO.escrito + 0.1), Z], giro: [0, 0, 0] };
  const i = EN_EL_FICHERO.indexOf(cual);
  const g = (DE_PIE * Math.PI) / 180;
  const abajo = 0.2 + i * FICHERO.sube;
  const z = FICHERO.delante - i * FICHERO.entre;
  return { en: [0, abajo + Z1 * Math.sin(g), z - Z1 * Math.cos(g)], giro: [DE_PIE, 0, 0] };
}

const plantillas = ({ puesta, toca }: Estado): readonly Solido[] =>
  EN_EL_FICHERO.map((cual): Solido => {
    const pieza = PLANTILLAS[cual];
    const { huecos, impresos } = DIBUJOS[cual];
    const cuentaQueNada = cual === puesta && cual !== 3;
    return {
      id: `plantilla-${String(cual)}`,
      pieza,
      forma: 'hoja',
      ...sitioDe(cual, puesta),
      grosor: 0.12,
      hoja: { contorno: CONTORNO, huecos, impresos: cuentaQueNada ? [...impresos, NADA] : impresos },
      material: 'papel',
      tono: cual === puesta ? 0 : -0.1,
      luz: toca === pieza ? 0.55 : 0,
      aparte: cual === puesta ? [0, 4, 0] : [0, 1.5, 0],
    };
  });

/* ---- Lo de alrededor ---- */

const ANCHO = COLUMNAS * PASO;
/** Donde acaba la bandeja por delante. */
const DELANTE = Z + (FILAS * PASO) / 2 + 1.4;
const FONDO = DELANTE - (Z + Z0 - 0.3);
const fijo: readonly Solido[] = [
  caja('bandeja', 'futuro', [-1.1, 0, DELANTE - FONDO / 2], [ANCHO + 5.8, SUELO, FONDO], 'laca', {
    canto: 0.2,
  }),
  // En qué byte empieza cada fila.
  ...Array.from({ length: FILAS }, (_, i) => {
    const [x, , z] = enElByte(i * COLUMNAS);
    return tarjeta(
      `fila-${String(i)}`,
      'futuro',
      [x - 2.6, SUELO, z],
      { renglones: [String(i * COLUMNAS)], cuerpo: 0.9, ancho: 1.9, fondo: 1.1, grosor: 0.15 },
      { aparte: [0, 0, 0] },
    );
  }),
  // El fichero de detrás, con una ranura para cada plantilla.
  ...EN_EL_FICHERO.map((cual, i) =>
    caja(
      `ranura-${String(cual)}`,
      null,
      [0, 0, FICHERO.delante - i * FICHERO.entre],
      [ANCHO + 3.4, FICHERO.alto + i * FICHERO.sube, FICHERO.entre - 0.1],
      'carton',
      { tono: -0.12 * i, canto: 0.12 },
    ),
  ),
];

/** El byte del estado y la plantilla que manda poner. */
function manda({ numero, puesta, toca }: Estado): readonly Solido[] {
  const [x, y, z] = enElByte(ESTADO);
  return flecha(
    'el-estado-manda',
    'estado',
    [x, y + ALTO.escrito, z - 0.45],
    [ELEGIDA, SUELO + 0.6, Z + Z0 + 1.6],
    { arco: 1.8, radio: 0.13, tendida: puesta === numero, material: 'estaño' },
    { luz: toca === 'estado' ? 1 : 0, aparte: [0, 1.2, 0] },
  );
}

/** La pregunta entra por el byte del estado, o va derecha a quien se está esperando. La respuesta hace el camino contrario. */
function pregunta({ dice, toca }: Estado): readonly Solido[] {
  const [x, y, z] = enElByte(toca === 'esperado' ? ESPERADO : ESTADO);
  const enElFuturo: V3 = [x, y + 0.7, z + LADO / 2];
  // Mientras no se le ha preguntado nada, la tarjeta espera debajo de la bandeja.
  const donde: V3 = [
    enElByte(ESTADO)[0] - 5.6,
    dice === null ? 0.1 : 0,
    DELANTE + (dice === null ? -1.6 : 1.9),
  ];
  const enLaTarjeta: V3 = [donde[0] + 4.6, 0.6, donde[2]];
  const entra = dice === 'poll';
  // Es lo que pasa en cada paso. En reposo no pasa nada, y no luce.
  const viva = toca !== null && dice !== null ? 1 : 0;
  return [
    tarjeta(
      'pregunta',
      'futuro',
      donde,
      { renglones: dice === null ? [] : [dice], cuerpo: 1.6, ancho: 9.2, fondo: 2.6, grosor: 0.5 },
      { luz: viva * 0.25, aparte: [0, 0, 1] },
    ),
    ...flecha(
      'va-y-viene',
      'futuro',
      entra ? enLaTarjeta : enElFuturo,
      entra ? enElFuturo : enLaTarjeta,
      { arco: 1, radio: 0.13, tendida: dice !== null },
      { luz: viva * 0.6, aparte: [0, 0, 1] },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...fijo,
  ...bytes(estado),
  ...plantillas(estado),
  ...manda(estado),
  ...pregunta(estado),
];

const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 40 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
