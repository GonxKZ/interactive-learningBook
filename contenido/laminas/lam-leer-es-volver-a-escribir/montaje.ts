/**
 * Un vaso, el cable de su columna y el amplificador que hay al final, con el otro cable contra el que compara. El depósito
 * de cada cable tiene por dentro diez veces la base del vaso, como en la lámina del paso bajo la puerta, y la raya de cobre
 * es la mitad, 0,75 voltios. Delante van los niveles de los ocho vasos de la H, que hacen lo mismo a la vez, y una regla con
 * el tiempo.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enCuesta, letra, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Mirada = 'vaso' | 'interruptor' | 'linea' | 'referencia' | 'amplificador' | 'precarga' | 'los-ocho';

export interface Estado {
  readonly ocurre: readonly Mirada[];
  /** Voltios en el vaso, en su cable y en el de referencia. */
  readonly vaso: number;
  readonly linea: number;
  readonly referencia: number;
  readonly abierto: boolean;
  /** Lo que ha decidido el amplificador, si está encendido. */
  readonly decide?: 0 | 1;
  /** Los dos cables, juntos para quedarse a la mitad. */
  readonly juntos?: boolean;
  /** Nanosegundos desde que se abrió la fila, y `null` si aún no se ha abierto. */
  readonly hora: number | null;
  /** Los voltios de un vaso lleno y de uno vacío de la H. */
  readonly ocho: readonly [lleno: number, vacio: number];
  /** El vaso grande es el que vale 8, y lo que le pase se ve también entre los ocho. */
  readonly esElDel8?: boolean;
}

const LLENO = 1.5;
const MITAD = LLENO / 2;
const CUERPO = 1.8;
const PLACA = 0.5;
const ALTO = 6.4;
const PARED = 0.2;
/** A qué altura queda, dentro del vaso o del depósito, un nivel de 0 a 1. */
const alturaDe = (nivel: number): number => PLACA + PARED + (ALTO - 1.6 * PARED) * nivel;
/** Dónde se apoya cada fila, para que ninguna tape a la de detrás. */
const Z = { marcas: 10.4, ocho: 16.2, cifras: 18.6, regla: 23.4 } as const;
const EL_VASO = -17;
const LA_LINEA = -7.6;
const EL_AMPLIFICADOR = 1.5;
const LA_REFERENCIA = 10.6;
const decimales = new Intl.NumberFormat('es', { maximumFractionDigits: 3 });
const voltios = (cuantos: number): string => `${decimales.format(cuantos)}\u202fV`;
const enciende = ({ ocurre }: Estado, cual: Mirada): number => (ocurre.includes(cual) ? 1 : 0);

function deposito(
  id: string,
  pieza: string,
  x: number,
  [ancho, fondo]: readonly [number, number],
  voltaje: number,
): Solido {
  return {
    id,
    pieza,
    forma: 'vaso',
    en: [x, PLACA, 0],
    mide: [ancho, ALTO, fondo],
    material: 'electrodo',
    tono: 0.3,
    pared: PARED,
    lleno: voltaje / LLENO,
    corta: 'siempre',
  };
}

function interruptor(estado: Estado): readonly Solido[] {
  const { abierto } = estado;
  return [
    caja('interruptor', 'interruptor', [-13.8, PLACA + 0.9, 0], [3.1, 1.3, 5.4], 'electrodo', {
      luz: abierto ? 0.5 + enciende(estado, 'interruptor') / 2 : 0,
    }),
    // El camino, que solo está cuando el transistor deja pasar.
    caja(
      'camino',
      'interruptor',
      [-13.8, abierto ? PLACA : 0.1, 0],
      [abierto ? 4 : 1, abierto ? 0.5 : 0.05, abierto ? 2 : 1],
      'dato',
      { luz: abierto ? 1 : 0 },
    ),
  ];
}

/** Los dos inversores, uno en cada sentido. Con lo que ha decidido, si ya ha decidido. */
function amplificador(estado: Estado): readonly Solido[] {
  const { decide } = estado;
  const luz = decide === undefined ? 0 : 0.5 + enciende(estado, 'amplificador') / 2;
  const dice = (flecha: string): readonly string[] =>
    decide === undefined ? [] : [`${String(decide)} ${flecha} ${String(1 - decide)}`];
  return [
    caja('amplificador', 'amplificador', [EL_AMPLIFICADOR, PLACA, 0], [8.8, 0.6, 7.6], 'plastico'),
    ...(['→', '←'] as const).map((flecha, i) =>
      tarjeta(
        `inversor/${String(i)}`,
        'amplificador',
        [EL_AMPLIFICADOR, PLACA + 0.6, i === 0 ? 1.8 : -1.8],
        {
          renglones: dice(flecha),
          cuerpo: i === 0 ? 2.4 : 2.56,
          ancho: 8.2,
          fondo: 3,
          grosor: 1,
          material: decide === undefined ? 'carton' : 'papel',
        },
        { luz },
      ),
    ),
  ];
}

/** El puente que junta los dos cables. Mientras no se usa, está levantado. */
function precarga({ juntos = false }: Estado): readonly Solido[] {
  const luz = juntos ? 1 : 0;
  const [alto, z] = [1.1, -5.2];
  return [
    ...[-4.1, 4.1].map((lado, i) =>
      caja(
        `precarga/poste-${String(i)}`,
        'precarga',
        [EL_AMPLIFICADOR + lado, PLACA, z],
        [1.2, alto, 1.2],
        'cobre',
        { luz },
      ),
    ),
    caja(
      'precarga/puente',
      'precarga',
      [EL_AMPLIFICADOR, PLACA + alto + (juntos ? 0 : 1.7), z],
      [9.6, 0.7, 1],
      'cobre',
      { luz },
    ),
  ];
}

function medidas(estado: Estado): readonly Solido[] {
  const una = (
    pieza: string,
    nombre: string,
    x: number,
    cuanto: number,
    ancho: number,
    luz: number,
  ): Solido =>
    enCuesta(
      tarjeta(
        `marca/${pieza}`,
        pieza,
        [x, 0, Z.marcas],
        { renglones: [nombre, voltios(cuanto)], cuerpo: CUERPO, ancho, fondo: 5.2, grosor: 0.35 },
        { luz },
      ),
      35,
    );
  return [
    una('vaso', 'vaso', EL_VASO - 0.5, estado.vaso, 10, enciende(estado, 'vaso')),
    una('linea-de-bit', 'cable', LA_LINEA + 0.5, estado.linea, 10, enciende(estado, 'linea')),
    una(
      'linea-de-referencia',
      'referencia',
      LA_REFERENCIA,
      estado.referencia,
      13,
      enciende(estado, 'referencia'),
    ),
  ];
}

const LA_H = '01001000';
const PASO_DE_LOS_OCHO = 4;
const EL_DEL_8 = 4;
const MEDIDOR = 3;

/** Los ocho de la H, con lo que se leería ahora mismo de cada uno. */
function losOcho(estado: Estado): readonly Solido[] {
  const [lleno, vacio] = estado.ocho;
  const claro = lleno - vacio > MITAD;
  return Array.from(LA_H).flatMap((bit, i) => {
    const x = EL_AMPLIFICADOR - 3.5 + (i - 3.5) * PASO_DE_LOS_OCHO;
    const suyo = estado.esElDel8 === true && i === EL_DEL_8;
    const cuanto = suyo ? estado.vaso : bit === '1' ? lleno : vacio;
    const cifra = suyo ? (estado.vaso > MITAD ? '1' : '0') : bit;
    return [
      caja(`ocho/${String(i)}`, 'los-ocho', [x, 0, Z.ocho - 0.3], [2.8, MEDIDOR, 0.3], 'carton'),
      caja(
        `ocho/${String(i)}/nivel`,
        'los-ocho',
        [x, 0.1, Z.ocho],
        [2.1, Math.max(0.05, (MEDIDOR - 0.2) * (cuanto / LLENO)), 0.35],
        'dato',
        { luz: cuanto > 0 ? 1 : 0 },
      ),
      caja(
        `ocho/${String(i)}/cifra`,
        'los-ocho',
        [x, 0, Z.cifras],
        [3.6, 0.3, 2.6],
        claro ? 'papel' : 'carton',
        {
          luz: claro ? enciende(estado, 'los-ocho') * (cifra === '1' ? 1 : 0.35) : 0,
          impresos: [letra(claro ? cifra : '?', 2.4)],
        },
      ),
    ];
  });
}

const CERO = -18.4;
const POR_NANO = 0.68;
const MARCAS = [0, 13.75, 35, 48.75] as const;
const xDe = (nanos: number): number => CERO + nanos * POR_NANO;

function cronometro({ hora }: Estado): readonly Solido[] {
  return [
    caja('regla', 'cronometro', [-1.8, 0, Z.regla], [38, 0.3, 5], 'papel', {
      impresos: MARCAS.map((marca) =>
        letra(marca === 48.75 ? '48,75 ns' : decimales.format(marca), 2.1, [
          xDe(marca) + 1.8 - (marca === 48.75 ? 2.6 : 0),
          1.3,
        ]),
      ),
    }),
    ...MARCAS.map((marca, i) =>
      caja(`marca/${String(i)}`, 'cronometro', [xDe(marca), 0.3, Z.regla - 1], [0.25, 0.5, 1.6], 'resina'),
    ),
    caja(
      'rail',
      'cronometro',
      [(xDe(0) + xDe(48.75)) / 2, 0.3, Z.regla - 1],
      [xDe(48.75) - xDe(0), 0.1, 0.3],
      'resina',
    ),
    {
      id: 'ahora',
      pieza: 'cronometro',
      forma: 'esfera',
      en: hora === null ? [xDe(0), 0.02, Z.regla - 1] : [xDe(hora), 0.4, Z.regla - 1],
      mide: hora === null ? [0.2, 0.2, 0.2] : [1.3, 1.3, 1.3],
      material: 'dato',
      luz: hora === null ? 0 : 1,
    },
  ];
}

/** La raya de la mitad, por delante de los depósitos. Entre uno y otro no hay, que taparía lo que dice el amplificador. */
const mitad = (estado: Estado): readonly Solido[] =>
  [
    [EL_VASO - 1.6, LA_LINEA + 4.7],
    [LA_REFERENCIA - 4.7, LA_REFERENCIA + 4.7],
  ].map(([desde = 0, hasta = 0], i) =>
    caja(
      `mitad/${String(i)}`,
      'linea-de-referencia',
      [(desde + hasta) / 2, alturaDe(0.5) - 0.06, 0.1],
      [hasta - desde, 0.12, 0.12],
      'cobre',
      { luz: enciende(estado, 'referencia') },
    ),
  );

const solidos = (estado: Estado): readonly Solido[] => [
  caja('placa', 'amplificador', [-2.2, 0, -0.9], [36, PLACA, 10.6], 'silicio'),
  deposito('vaso', 'vaso', EL_VASO, [2.4, 2.4], estado.vaso),
  ...interruptor(estado),
  // Por dentro, 8 × 5: diez veces los 2 × 2 del vaso.
  deposito('linea', 'linea-de-bit', LA_LINEA, [8.4, 5.4], estado.linea),
  ...amplificador(estado),
  ...precarga(estado),
  deposito('referencia', 'linea-de-referencia', LA_REFERENCIA, [8.4, 5.4], estado.referencia),
  ...mitad(estado),
  ...medidas(estado),
  ...losOcho(estado),
  ...cronometro(estado),
];

/** A qué nivel se quedan el vaso y su cable al juntarse. */
const seIgualan = (vaso: number): number => (vaso + 10 * MITAD) / 11;
const [CON_UNO, CON_CERO] = [seIgualan(LLENO), seIgualan(0)];
/** Hasta dónde ha llegado el cable cuando ya se puede leer: al 90 % o al 10 %. */
const CASI = 0.9 * LLENO;
const POCO = 0.1 * LLENO;
/** Lo que pierde en 64 milésimas de segundo un vaso de los que peor aguantan. Es un ejemplo, y con él uno lleno llega. */
const SE_ESCAPA = 0.65;

const CERRADO = { linea: MITAD, referencia: MITAD, abierto: false, hora: null, ocho: [LLENO, 0] } as const;
const REPUESTO: Estado = {
  ocurre: ['vaso', 'los-ocho'],
  vaso: LLENO,
  linea: LLENO,
  referencia: 0,
  abierto: true,
  decide: 1,
  hora: 35,
  ocho: [LLENO, 0],
};
export const REPOSO: Estado = REPUESTO;
/** La cámara no se mueve en ningún caso. */
const POSE = conCamara(solidos(REPOSO), { grados: -8, altura: 34 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-7,
  pose: POSE,
  corte: { grados: 90, pasaPor: [EL_VASO, 0, 0], recorrido: 2.7, parte: 0.5 },
  solidos: solidos(estado),
});

const PASOS = {
  'era-un-uno': [
    { ...CERRADO, ocurre: ['linea', 'referencia'], vaso: LLENO },
    {
      ocurre: ['vaso', 'linea', 'interruptor'],
      vaso: CON_UNO,
      linea: CON_UNO,
      referencia: MITAD,
      abierto: true,
      hora: 4,
      ocho: [CON_UNO, CON_CERO],
    },
    {
      ocurre: ['amplificador', 'linea'],
      vaso: CASI,
      linea: CASI,
      referencia: POCO,
      abierto: true,
      decide: 1,
      hora: 13.75,
      ocho: [CASI, POCO],
    },
    REPUESTO,
  ],
  'era-un-cero': [
    {
      ocurre: ['vaso', 'linea', 'interruptor'],
      vaso: CON_CERO,
      linea: CON_CERO,
      referencia: MITAD,
      abierto: true,
      hora: 4,
      ocho: [CON_UNO, CON_CERO],
    },
    {
      ocurre: ['amplificador', 'linea'],
      vaso: POCO,
      linea: POCO,
      referencia: CASI,
      abierto: true,
      decide: 0,
      hora: 13.75,
      ocho: [CASI, POCO],
    },
    { ...REPUESTO, vaso: 0, linea: 0, referencia: LLENO, decide: 0 },
  ],
  'perdio-demasiado': [
    { ...CERRADO, ocurre: ['vaso', 'los-ocho'], vaso: 0.6, esElDel8: true },
    {
      ocurre: ['linea', 'referencia'],
      vaso: seIgualan(0.6),
      linea: seIgualan(0.6),
      referencia: MITAD,
      abierto: true,
      hora: 4,
      ocho: [CON_UNO, CON_CERO],
      esElDel8: true,
    },
    {
      ...REPUESTO,
      ocurre: ['vaso', 'amplificador', 'los-ocho'],
      vaso: 0,
      linea: 0,
      referencia: LLENO,
      decide: 0,
      esElDel8: true,
    },
  ],
  'cerrar-pronto': [
    {
      ocurre: ['interruptor', 'vaso'],
      vaso: CASI,
      linea: CASI,
      referencia: POCO,
      abierto: false,
      decide: 1,
      hora: 13.75,
      ocho: [CASI, POCO],
      esElDel8: true,
    },
    { ...CERRADO, ocurre: ['vaso', 'los-ocho'], vaso: CASI - SE_ESCAPA, ocho: [1.15, 0.1], esElDel8: true },
    {
      ...REPUESTO,
      ocurre: ['amplificador', 'vaso', 'los-ocho'],
      vaso: 0,
      linea: 0,
      referencia: LLENO,
      decide: 0,
      esElDel8: true,
    },
  ],
  'preparar-la-siguiente': [
    { ...REPUESTO, ocurre: ['interruptor', 'vaso'], abierto: false },
    { ...CERRADO, ocurre: ['precarga', 'linea', 'referencia'], vaso: LLENO, juntos: true, hora: 48.75 },
  ],
  escribir: [
    { ...REPUESTO, ocurre: ['amplificador'], esElDel8: true },
    {
      ...REPUESTO,
      ocurre: ['linea', 'amplificador', 'vaso', 'los-ocho'],
      vaso: 0,
      linea: 0,
      referencia: LLENO,
      decide: 0,
      esElDel8: true,
    },
  ],
} satisfies Record<string, readonly Estado[]>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
