/**
 * La suma de Kahan con bolas de una décima.
 *
 * El total solo sabe ir de uno en uno, y lo que llega son décimas. Al fondo, una regla lleva del total que hay al
 * siguiente, y en ella se ve en qué extremo cae la suma. Delante hay dos bandejas de diez huecos, una con lo que ha
 * llegado al total y otra con lo que se quería sumar. La diferencia entre las dos es lo que se apunta en la libreta.
 * Las cuentas las hace `src/domain/numeros/decimal.ts` con tres cifras.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { redondearDecimal } from '#dominio/numeros/decimal.ts';
import {
  CERO,
  comparar,
  escribir,
  multiplicar,
  parteEntera,
  racional,
  restar,
  sumar,
} from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';

/** Por dónde va la vuelta. En cada fase se hace una operación más. */
export const FASE = {
  empezar: 0,
  pedir: 1,
  sumar: 2,
  redondear: 3,
  comparar: 4,
  apuntar: 5,
} as const;
type Fase = (typeof FASE)[keyof typeof FASE];

export interface Estado {
  /** De 1 a 5. */
  readonly vuelta: number;
  readonly fase: Fase;
  /** Si el compilador ha dejado la libreta en el programa. */
  readonly libreta: boolean;
}

const con = (vuelta: number, fase: Fase): Estado => ({ vuelta, fase, libreta: true });
const sin = (vuelta: number, fase: Fase): Estado => ({ vuelta, fase, libreta: false });

export const VUELTAS = 5;
/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  // Empieza al final de la primera vuelta y acaba al principio de la tercera, con `t` ya en el sitio de `s`.
  'una-vuelta': [
    con(1, FASE.redondear),
    ...([0, 1, 2, 3, 4, 5] as const).map((fase) => con(2, fase)),
    con(3, FASE.empezar),
  ],
  'las-cinco': [1, 2, 3, 4, 5].map((vuelta) => con(vuelta, FASE.apuntar)),
  'sin-libreta': [
    sin(1, FASE.comparar),
    sin(1, FASE.apuntar),
    sin(2, FASE.pedir),
    sin(2, FASE.sumar),
    sin(VUELTAS, FASE.redondear),
  ],
};
export const REPOSO = con(2, FASE.apuntar);

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso(PASOS[suRecorrido(PASOS, recorrido)] ?? [], paso)) satisfies EstadoDelPaso<Estado>;

const CIFRAS = 3;
const SUMANDO = racional(4n, 10n);
const PRINCIPIO = racional(100n);
const redondo = (valor: Racional): Racional => redondearDecimal(valor, CIFRAS);

export interface Vuelta {
  /** El total y la libreta con los que empieza. */
  readonly s: Racional;
  readonly debe: Racional;
  readonly y: Racional;
  readonly exacta: Racional;
  readonly t: Racional;
  readonly llegado: Racional;
  /** Lo que se apunta al final. */
  readonly c: Racional;
}

/** Lo que pasa en una vuelta, contando desde la primera. */
export function cuentaDe(vuelta: number, libreta: boolean): Vuelta {
  const anterior = vuelta === 1 ? null : cuentaDe(vuelta - 1, libreta);
  const [s, debe] = [anterior?.t ?? PRINCIPIO, anterior?.c ?? CERO];
  const y = redondo(restar(SUMANDO, debe));
  const exacta = sumar(s, y);
  const t = redondo(exacta);
  // Al simplificar, el compilador pone `y` donde el programa decía `t − s`.
  const llegado = libreta ? redondo(restar(t, s)) : y;
  return { s, debe, y, exacta, t, llegado, c: redondo(restar(llegado, y)) };
}

const escrito = (valor: Racional): string => escribir(valor, 4);
const decimas = (valor: Racional): number => {
  const { n } = multiplicar(valor, racional(10n));
  return Number(n);
};

/* ---- Medidas, en centímetros de papel ---- */

const Z = { totales: -9.4, regla: -5.6, exacta: -3.2, llegado: 0, y: 2.8, abajo: 7.6 } as const;
const HUECOS = 10;
const PASO = 0.95;
const BOLA = 0.78;
const BANDEJA = 0.3;
const xDelHueco = (cual: number): number => (cual - (HUECOS - 1) / 2) * PASO;
const REGLA = { medio: 7.5, alto: 0.3 } as const;
const X_DEL_LETRERO = -9.2;

interface Bolas {
  readonly id: string;
  readonly pieza: string;
  readonly cuantas: number;
  readonly caben: number;
  readonly en: V3;
  readonly material: 'dato' | 'laca';
  /** Las que sobran van apagadas, para que no se confundan con las que faltan. */
  readonly apagadas?: boolean;
  readonly sube: number;
  readonly turno: number;
}

/** Una bola por décima. La que no está se queda encogida en el fondo de su hueco. */
const bolas = ({
  id,
  pieza,
  cuantas,
  caben,
  en: [x, y, z],
  material,
  apagadas = false,
  sube,
  turno,
}: Bolas): readonly Solido[] =>
  Array.from({ length: caben }, (_, cual): Solido => {
    const esta = cual < cuantas;
    const lado = esta ? BOLA : 0.08;
    return {
      id: `${id}-${String(cual)}`,
      pieza,
      forma: 'esfera',
      en: [x + cual * PASO, y, z],
      mide: [lado, lado, lado],
      material,
      luz: esta && !apagadas ? 0.8 : 0,
      aparte: [0, sube, 0],
      turno: turno + 0.004 * cual,
    };
  });

const letrero = (
  id: string,
  pieza: string,
  en: V3,
  ancho: number,
  texto: string,
  luz: number,
  turno: number,
): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en,
  mide: [ancho, 0.22, 1.9],
  material: 'papel',
  luz,
  aparte: [0, 1.2, 0],
  turno,
  impresos: [
    { texto, en: [0, 0], cuerpo: Math.min(1, (0.92 * ancho) / (0.6 * texto.length)), letra: 'codigo' },
  ],
});

const bandeja = (id: string, pieza: string, z: number, sube: number, turno: number): Solido => ({
  id,
  pieza,
  forma: 'caja',
  en: [0, 0, z],
  mide: [HUECOS * PASO + 0.4, BANDEJA, 1.5],
  material: 'carton',
  aparte: [0, sube, 0],
  turno,
});

/** Un hilo que solo está tendido mientras lo que lleva es verdad. Si no, se queda recogido en su principio. */
const hilo = (id: string, pieza: string, en: V3, hasta: V3, tendido: boolean, arco = 0.9): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta: tendido ? hasta : [en[0], en[1] + 0.01, en[2]],
  radio: tendido ? 0.07 : 0.001,
  arco: tendido ? arco : 0,
  material: 'cobre',
  luz: tendido ? 1 : 0,
  // Al despiezar sube como las fichas que une.
  aparte: [0, 1.2, 0],
});

function losTotales({ s, t }: Vuelta, fase: Fase): readonly Solido[] {
  const redondeada = fase >= FASE.redondear;
  return [
    {
      ...letrero(
        'total-de-antes',
        's',
        [-REGLA.medio, 0, Z.totales],
        7,
        `s = ${escrito(s)}`,
        fase === FASE.empezar ? 0.8 : 0.2,
        0.7,
      ),
      material: 'cobre',
    },
    {
      ...letrero(
        'total-nuevo',
        't',
        [REGLA.medio, 0, Z.totales],
        7,
        redondeada ? `t = ${escrito(t)}` : 't',
        redondeada ? 0.8 : 0,
        0.74,
      ),
      material: 'cobre',
    },
  ];
}

/** Dónde está la bola en la regla: al principio, en la suma exacta o ya en el vecino que ha salido. */
function xDeLaBola({ s, exacta, t }: Vuelta, fase: Fase): number {
  const abajo = racional(parteEntera(s));
  const parte = decimas(restar(exacta, abajo)) / 10;
  const lugar = fase >= FASE.redondear ? (comparar(t, abajo) === 0 ? 0 : 1) : fase >= FASE.sumar ? parte : 0;
  return -REGLA.medio + lugar * 2 * REGLA.medio;
}

/** Del total que hay al siguiente que existe, con la suma exacta marcada. */
function laRegla(cuenta: Vuelta, fase: Fase): readonly Solido[] {
  const { s, exacta } = cuenta;
  const abajo = racional(parteEntera(s));
  const arriba = sumar(abajo, racional(1n));
  const sumada = fase >= FASE.sumar;
  const extremo = (id: string, lado: -1 | 1, valor: Racional): Solido => ({
    ...letrero(id, 'redondeo', [lado * (REGLA.medio + 2.2), 0, Z.regla], 3.4, escrito(valor), 0, 0.62),
    aparte: [lado * 0.8, 1, 0],
  });
  return [
    {
      id: 'regla',
      pieza: 'redondeo',
      forma: 'caja',
      en: [0, 0, Z.regla],
      mide: [REGLA.medio * 2 + 0.3, REGLA.alto, 1.4],
      material: 'aluminio',
      aparte: [0, 1, 0],
      turno: 0.6,
    },
    {
      id: 'marcas',
      pieza: 'redondeo',
      forma: 'caja',
      en: [-REGLA.medio, REGLA.alto, Z.regla + 0.4],
      mide: [0.07, 0.05, 0.4],
      material: 'tungsteno',
      copias: { cuantas: [HUECOS + 1, 1, 1], paso: [(2 * REGLA.medio) / HUECOS, 0, 0] },
      aparte: [0, 1, 0],
      turno: 0.6,
    },
    extremo('vecino-de-abajo', -1, abajo),
    extremo('vecino-de-arriba', 1, arriba),
    {
      id: 'bola-de-la-suma',
      pieza: 'redondeo',
      forma: 'esfera',
      en: [xDeLaBola(cuenta, fase), REGLA.alto + 0.05, Z.regla - 0.1],
      mide: [0.9, 0.9, 0.9],
      material: 'dato',
      luz: sumada ? 1 : 0,
      aparte: [0, 2.4, 0],
      turno: 0.56,
    },
    letrero(
      'suma-exacta',
      'redondeo',
      [0, 0, Z.exacta],
      10.4,
      sumada ? `${escrito(s)} + ${escrito(restar(exacta, s))} = ${escrito(exacta)}` : 's + y',
      sumada ? 0.4 : 0,
      0.64,
    ),
  ];
}

function lasBandejas({ y, llegado }: Vuelta, { fase, libreta }: Estado): readonly Solido[] {
  const [pedido, comparado] = [fase >= FASE.pedir, fase >= FASE.comparar];
  const suelo = (z: number): V3 => [xDelHueco(0), BANDEJA, z];
  return [
    bandeja('bandeja-de-lo-llegado', 'llegado', Z.llegado, 0.9, 0.4),
    ...bolas({
      id: 'llegada',
      pieza: 'llegado',
      cuantas: comparado ? decimas(llegado) : 0,
      caben: HUECOS,
      en: suelo(Z.llegado),
      material: 'dato',
      sube: 1.7,
      turno: 0.36,
    }),
    letrero(
      'letrero-de-lo-llegado',
      'llegado',
      [X_DEL_LETRERO, 0, Z.llegado],
      6.6,
      comparado ? `${libreta ? 't − s' : 'y'} = ${escrito(llegado)}` : 't − s',
      comparado ? 0.5 : 0,
      0.42,
    ),
    bandeja('bandeja-de-y', 'y', Z.y, 0.6, 0.26),
    ...bolas({
      id: 'pedida',
      pieza: 'y',
      cuantas: pedido ? decimas(y) : 0,
      caben: HUECOS,
      en: suelo(Z.y),
      material: 'dato',
      sube: 1.4,
      turno: 0.22,
    }),
    letrero(
      'letrero-de-y',
      'y',
      [X_DEL_LETRERO, 0, Z.y],
      6.6,
      pedido ? `y = ${escrito(y)}` : 'y',
      pedido ? 0.5 : 0,
      0.28,
    ),
  ];
}

const X_SUMANDO = -7.4;
const EL_SUMANDO: readonly Solido[] = [
  {
    id: 'cuenco-del-sumando',
    pieza: 'sumando',
    forma: 'caja',
    en: [X_SUMANDO, 0, Z.abajo],
    mide: [4.6, BANDEJA, 1.5],
    material: 'carton',
    tono: 0.4,
    aparte: [-0.6, 0.6, 0],
    turno: 0.02,
  },
  ...bolas({
    id: 'decima',
    pieza: 'sumando',
    cuantas: decimas(SUMANDO),
    caben: decimas(SUMANDO),
    en: [X_SUMANDO - 1.5 * PASO, BANDEJA, Z.abajo],
    material: 'dato',
    sube: 1.4,
    turno: 0,
  }),
  letrero(
    'letrero-del-sumando',
    'sumando',
    [X_SUMANDO, 0, Z.abajo + 2],
    5.4,
    `x = ${escrito(SUMANDO)}`,
    0.2,
    0.04,
  ),
];

/** Las hojas de la libreta: lo que faltó, encendido, y lo que sobró, apagado. */
function laLibreta({ debe, c }: Vuelta, { fase, libreta }: Estado): readonly Solido[] {
  const valor = fase >= FASE.apuntar ? c : debe;
  const cuantas = Math.abs(decimas(valor));
  const [falta, sobra] = [valor.n < 0n, valor.n > 0n];
  const x = 6.4;
  const texto = !libreta ? 'borrada' : falta ? 'faltan' : sobra ? 'sobran' : 'nada';
  const hoja = { pieza: 'c', caben: 5, sube: 1.6, turno: 0.12 } as const;
  return [
    {
      id: 'libreta',
      pieza: 'c',
      forma: 'caja',
      en: [x, 0, Z.abajo + 0.8],
      mide: [11.4, BANDEJA, 4.6],
      material: libreta ? 'laca' : 'carton',
      aparte: [0.8, 0.4, 0],
      turno: 0.14,
    },
    ...bolas({
      ...hoja,
      id: 'falta',
      cuantas: falta ? cuantas : 0,
      en: [x - 5 * PASO, BANDEJA + 0.12, Z.abajo - 0.2],
      material: 'dato',
    }),
    ...bolas({
      ...hoja,
      id: 'sobra',
      cuantas: sobra ? cuantas : 0,
      en: [x + 0.9 * PASO, BANDEJA + 0.12, Z.abajo - 0.2],
      material: 'laca',
      apagadas: true,
    }),
    {
      id: 'hoja',
      pieza: 'c',
      forma: 'caja',
      en: [x, BANDEJA, Z.abajo + 0.8],
      mide: [10.8, 0.1, 4],
      material: 'papel',
      tono: libreta ? 0 : -0.8,
      aparte: [0.8, 0.8, 0],
      turno: 0.13,
      impresos: [
        { texto: `c = ${escrito(valor)}`, en: [-2.2, 1.2], cuerpo: 0.95, letra: 'codigo' },
        { texto, en: [3, 1.2], cuerpo: 0.8 },
      ],
    },
  ];
}

const FIN_DE_LA_BANDEJA = (HUECOS * PASO + 0.4) / 2;

/**
 * Hasta comparar, los hilos cuentan de dónde sale `y`. Al apuntar, la libreta ya tiene otro valor y esa cuenta no
 * casaría: se recogen, y salen los dos que cuentan de dónde sale el apunte.
 */
const losHilos = (cuenta: Vuelta, { fase, libreta }: Estado): readonly Solido[] => [
  hilo(
    'hilo-del-sumando',
    'sumando',
    [X_SUMANDO, BANDEJA, Z.abajo - 0.8],
    [xDelHueco(1), BANDEJA, Z.y + 0.75],
    fase >= FASE.pedir && fase < FASE.apuntar,
  ),
  hilo(
    'hilo-de-la-libreta',
    'c',
    [3.4, BANDEJA, Z.abajo - 1.5],
    [xDelHueco(6), BANDEJA, Z.y + 0.75],
    libreta && fase >= FASE.pedir && fase < FASE.apuntar,
  ),
  hilo(
    'hilo-de-lo-llegado',
    'llegado',
    [FIN_DE_LA_BANDEJA, BANDEJA, Z.llegado],
    [8.4, BANDEJA, Z.abajo - 1.5],
    libreta && fase === FASE.apuntar,
  ),
  hilo(
    'hilo-de-lo-pedido',
    'y',
    [FIN_DE_LA_BANDEJA, BANDEJA, Z.y],
    [6, BANDEJA, Z.abajo - 1.5],
    libreta && fase === FASE.apuntar,
    0.6,
  ),
  hilo(
    'hilo-de-antes',
    's',
    [-REGLA.medio, 0.22, Z.totales + 0.95],
    [-REGLA.medio, REGLA.alto, Z.regla - 0.7],
    fase >= FASE.sumar,
    0.5,
  ),
  hilo(
    'hilo-del-nuevo',
    't',
    [xDeLaBola(cuenta, fase), REGLA.alto, Z.regla - 0.7],
    [REGLA.medio, 0.22, Z.totales + 0.95],
    fase >= FASE.redondear,
    0.5,
  ),
];

export function montaje(estado: Estado = REPOSO): Montaje {
  const cuenta = cuentaDe(estado.vuelta, estado.libreta);
  return {
    metros: 0.01,
    pose: { mira: [0, 0, 0], distancia: 56, grados: -10, altura: 48 },
    solidos: [
      ...losTotales(cuenta, estado.fase),
      ...laRegla(cuenta, estado.fase),
      ...lasBandejas(cuenta, estado),
      ...EL_SUMANDO,
      ...laLibreta(cuenta, estado),
      ...losHilos(cuenta, estado),
    ],
  };
}
