/**
 * Cinco torres de papel, una por orden de crecimiento, con una altura que se lee en la regla del fondo.
 *
 * Cada centímetro es diez veces más pasos. Con esa regla una torre no puede hacer trampas: la de `2ⁿ` se sale de
 * la página a partir de 80 datos, y lo que falta se dice con números. Los hilos que pasan por delante de las torres son
 * plazos, a mil millones de pasos por segundo. Con una máquina más rápida, los plazos suben y las torres no.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const TAMANOS = [10, 20, 50, 60, 100, 1000, 1_000_000] as const;
export const VELOCIDADES = [1, 1000] as const;

export interface Estado {
  readonly n: (typeof TAMANOS)[number];
  /** Cuántas veces más rápida es la máquina que la de mil millones de pasos por segundo. */
  readonly velocidad: (typeof VELOCIDADES)[number];
}

export const REPOSO: Estado = { n: 50, velocidad: 1 };

export const ORDENES = ['log-n', 'n', 'n-log-n', 'n-cuadrado', 'dos-elevado-a-n'] as const;
export type Orden = (typeof ORDENES)[number];

const ROTULO: Readonly<Record<Orden, string>> = {
  'log-n': 'log n',
  n: 'n',
  'n-log-n': 'n log n',
  'n-cuadrado': 'n²',
  'dos-elevado-a-n': '2ⁿ',
};

/** El logaritmo en base diez de los pasos. Es la altura, y así se puede con 2 elevado a un millón. */
export function altura(orden: Orden, n: number): number {
  switch (orden) {
    case 'log-n':
      return Math.log10(Math.log2(n));
    case 'n':
      return Math.log10(n);
    case 'n-log-n':
      return Math.log10(n) + Math.log10(Math.log2(n));
    case 'n-cuadrado':
      return 2 * Math.log10(n);
    case 'dos-elevado-a-n':
      return n * Math.log10(2);
  }
}

const PASOS_POR_SEGUNDO = 1e9;
const DIA = 24 * 60 * 60;
const SIGLO = 100 * 365.25 * DIA;

export const PLAZOS = [
  { id: 'segundo', rotulo: 'un segundo', segundos: 1 },
  { id: 'dia', rotulo: 'un día', segundos: DIA },
  { id: 'siglo', rotulo: 'un siglo', segundos: SIGLO },
] as const;

export const alturaDelPlazo = (segundos: number, velocidad: number): number =>
  Math.log10(segundos * PASOS_POR_SEGUNDO * velocidad);

/** Hasta dónde llega el papel. De ahí para arriba, la torre se corta. */
export const TECHO = 24;
const ENTRE_TORRES = 5;
const LADO = 2.6;
const FONDO_DE_LA_REGLA = -1.5;
const ANCHO = ORDENES.length * ENTRE_TORRES + 3;

/** Un letrero de pie, de cara a quien mira. Gira por su mitad, así que `en` es su centro. */
const DE_PIE: V3 = [90, 0, 0];
/** Un letrero en el suelo, recostado como el de una mesa de boda. */
const RECOSTADO: V3 = [38, 0, 0];
const SUBE = 0.75;

const xDe = (lugar: number): number => (lugar - (ORDENES.length - 1) / 2) * ENTRE_TORRES;

const PEANA: Solido = {
  id: 'peana',
  pieza: 'ordenes',
  forma: 'caja',
  en: [0, -0.6, 0],
  mide: [ANCHO, 0.6, 9],
  material: 'carton',
};

/** La regla, de pie al fondo, con una raya por centímetro y su número cada tres. */
const REGLA: readonly Solido[] = [
  {
    id: 'regla',
    pieza: 'regla',
    forma: 'caja',
    en: [0, 0, FONDO_DE_LA_REGLA],
    mide: [ANCHO, TECHO, 0.15],
    material: 'papel',
    tono: 0.3,
    aparte: [0, 0, -5],
    turno: 0,
  },
  {
    id: 'regla-rayas',
    pieza: 'regla/decena',
    forma: 'caja',
    en: [0, 1, FONDO_DE_LA_REGLA + 0.12],
    mide: [ANCHO, 0.03, 0.05],
    material: 'papel',
    tono: -0.5,
    copias: { cuantas: [1, TECHO - 1, 1], paso: [0, 1, 0] },
    aparte: [0, 0, -3.5],
    turno: 0.1,
  },
  ...Array.from({ length: TECHO / 3 }, (_, i): Solido => {
    const exponente = (i + 1) * 3;
    return {
      id: `regla-${String(exponente)}`,
      pieza: 'regla/decena',
      forma: 'caja',
      en: [-ANCHO / 2 - 2, exponente, FONDO_DE_LA_REGLA],
      giro: DE_PIE,
      mide: [3.8, 0.12, 1.6],
      material: 'papel',
      impresos: [{ texto: `10${enAlto(exponente)}`, en: [0, 0], cuerpo: 1.25, letra: 'codigo' }],
      aparte: [-2, 0, -3.5],
      turno: 0.1,
    };
  }),
];

/** Un exponente con sus cifras voladas. */
function enAlto(n: number): string {
  return String(n).replace(/\d/gu, (cifra) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.charAt(Number(cifra)));
}

/** «7,3 cm», «3 m», «3 km»: lo que mediría entera, a una escala de un centímetro por cada diez veces. */
export function medida(centimetros: number): string {
  const [valor, unidad] =
    centimetros < 100
      ? [centimetros, 'cm']
      : centimetros < 100_000
        ? [centimetros / 100, 'm']
        : [centimetros / 100_000, 'km'];
  const redondo = valor < 10 ? Math.round(valor * 10) / 10 : Math.round(valor);
  return `${String(redondo).replace('.', ',')} ${unidad}`;
}

function torre(orden: Orden, lugar: number, n: number): readonly Solido[] {
  const pieza = `ordenes/${orden}`;
  const entera = altura(orden, n);
  const cortada = entera > TECHO;
  const alto = Math.max(0.12, Math.min(entera, TECHO));
  const x = xDe(lugar);
  const comun = { pieza, aparte: [0, 0, 3 + lugar * 0.8], turno: 0.3 + 0.1 * lugar } as const;
  const letrero: readonly Impreso[] = [
    { texto: ROTULO[orden], en: [0, -0.35], cuerpo: 0.9, letra: 'codigo' },
    { texto: medida(entera), en: [0, 0.65], cuerpo: 0.55 },
  ];
  const cuerpo: Solido = {
    ...comun,
    id: `torre-${orden}`,
    forma: 'caja',
    en: [x, 0, 0],
    mide: [LADO, alto, LADO],
    material: 'papel',
    tono: lugar % 2 === 0 ? 0.1 : -0.2,
  };
  const pie: Solido = {
    ...comun,
    id: `letrero-${orden}`,
    forma: 'caja',
    en: [x, SUBE, LADO / 2 + 1.4],
    giro: RECOSTADO,
    mide: [4, 0.12, 2.2],
    material: 'papel',
    tono: 0.4,
    impresos: letrero,
  };
  if (!cortada) return [cuerpo, pie];
  // El borde roto: cuatro tiras de distinta altura donde la torre sigue y el papel no.
  const roto = [0.9, 0.35, 1.2, 0.6].map((sobra, i): Solido => ({
    ...comun,
    id: `roto-${orden}-${String(i)}`,
    forma: 'caja',
    en: [x + (i - 1.5) * (LADO / 4), TECHO, 0],
    mide: [LADO / 4, sobra, LADO],
    material: 'papel',
    tono: -0.2,
  }));
  return [cuerpo, ...roto, pie];
}

/** Los hilos van por delante de las torres, a un dedo. */
const DELANTE = LADO / 2 + 0.3;

/** Los dos listones entre los que se tensan los plazos. Suben por ellos cuando la máquina va más deprisa. */
const SOPORTES: readonly Solido[] = ([-1, 1] as const).map((lado) => ({
  id: lado === 1 ? 'soporte-derecho' : 'soporte-izquierdo',
  pieza: 'plazos',
  forma: 'caja',
  en: [lado * (ANCHO / 2 - 0.4), 0, DELANTE],
  mide: [0.4, TECHO, 0.4],
  material: 'carton',
  aparte: [0, 0, 8],
  turno: 0.8,
}));

function plazo(
  { id, rotulo, segundos }: (typeof PLAZOS)[number],
  lugar: number,
  velocidad: number,
): readonly Solido[] {
  const y = alturaDelPlazo(segundos, velocidad);
  const comun = {
    pieza: `plazos/${id}`,
    aparte: [0, 0, 8],
    turno: 0.85 + 0.05 * lugar,
  } as const;
  return [
    {
      ...comun,
      id: `plazo-${id}`,
      forma: 'hilo',
      en: [0.4 - ANCHO / 2, y, DELANTE],
      hasta: [ANCHO / 2 - 0.4, y, DELANTE],
      radio: 0.1,
      material: 'cobre',
    },
    {
      ...comun,
      id: `plazo-${id}-letrero`,
      forma: 'caja',
      en: [ANCHO / 2 + 2.3, y, DELANTE],
      giro: DE_PIE,
      mide: [4.8, 0.12, 1.4],
      material: 'papel',
      impresos: [{ texto: rotulo, en: [0, 0], cuerpo: 0.7 }],
    },
  ];
}

export function montaje({ n, velocidad }: Estado): Montaje {
  return {
    metros: 0.01,
    pose: { mira: [0.9, 10, 0], distancia: 77, grados: -20, altura: 18 },
    solidos: [
      PEANA,
      ...REGLA,
      ...ORDENES.flatMap((orden, lugar) => torre(orden, lugar, n)),
      ...SOPORTES,
      ...PLAZOS.flatMap((cual, lugar) => plazo(cual, lugar, velocidad)),
      {
        id: 'maquina',
        pieza: 'maquina',
        forma: 'caja',
        en: [ANCHO / 2 + 2.6, SUBE, 3],
        giro: RECOSTADO,
        mide: [4.6, 0.12, 2.2],
        material: 'papel',
        impresos: [
          {
            texto: velocidad === 1 ? '10⁹ pasos/s' : '10¹² pasos/s',
            en: [0, 0],
            cuerpo: 0.7,
            letra: 'codigo',
          },
        ],
      },
      {
        id: 'datos',
        pieza: 'datos',
        forma: 'caja',
        en: [-ANCHO / 2 - 2.6, SUBE, 3],
        giro: RECOSTADO,
        mide: [4.6, 0.12, 2.2],
        material: 'papel',
        luz: 0.6,
        impresos: [
          { texto: `n = ${n < 10_000 ? String(n) : '10⁶'}`, en: [0, 0], cuerpo: 0.8, letra: 'codigo' },
        ],
      },
    ],
  };
}

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-diez-a-un-millon': ([10, 100, 100, 1_000_000, 1_000_000, 1_000_000] as const).map((n) => ({
    n,
    velocidad: 1,
  })),
  'una-maquina-mil-veces-mejor': [
    { n: 1_000_000, velocidad: 1000 },
    { n: 1_000_000, velocidad: 1000 },
    { n: 1_000_000, velocidad: 1000 },
    { n: 60, velocidad: 1000 },
    { n: 1_000_000, velocidad: 1 },
  ],
};

/** En qué estado está el dibujo en cada paso de los recorridos de la lámina. */
export function estadoDelPaso(recorrido: string, paso: number): Estado {
  const estado = PASOS[recorrido]?.[paso];
  if (estado === undefined)
    throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
  return estado;
}
