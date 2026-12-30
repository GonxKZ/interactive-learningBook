/**
 * La memoria son ocho celdas seguidas, y las listas van saltando por ella: de cada celda sale por detrás un hilo a la
 * siguiente, y por delante, otro al átomo. Al fondo está en grande la celda de la que se habla, con un vaso por bit, lleno
 * si es un 1.
 *
 * Los registros y FREE están justo detrás de las celdas a las que apuntan.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, flechaConCodos, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Las direcciones van en octal, con cinco cifras. La memoria empieza aquí. */
const PRIMERA = 0o77660;
const enOctal = (direccion: number): string => direccion.toString(8).padStart(5, '0');
/** Dónde está cada celda en la memoria, y dónde, la ficha de cada átomo. */
const CELDA = { a: 0, c: 1, b: 2, d: 3 } as const;
type DeLista = keyof typeof CELDA;
const FICHA: Readonly<Record<DeLista, number>> = { a: 0o1241, c: 0o1352, b: 0o1306, d: 0o1427 };
/** Cada ficha se pone delante de la celda que la usa al principio. */
const FICHAS = (['a', 'c', 'b', 'd'] as const).map((cual) => ({
  cual,
  sitio: CELDA[cual],
  direccion: FICHA[cual],
}));
const CUANTAS = 8;
const donde = (cual: number): number => PRIMERA + cual;

interface Palabra {
  readonly decremento: number;
  readonly direccion: number;
  /** El signo, que es el primer bit. */
  readonly marca?: boolean;
}
const LISTA: Readonly<Record<DeLista, Palabra>> = {
  a: { decremento: donde(CELDA.b), direccion: FICHA.a },
  b: { decremento: donde(CELDA.c), direccion: FICHA.b },
  c: { decremento: 0, direccion: FICHA.c },
  d: { decremento: donde(CELDA.b), direccion: FICHA.d },
};

export interface Estado {
  readonly memoria: readonly Palabra[];
  readonly free: number;
  /** Lo que hay en los dos registros base que se usan. */
  readonly base: readonly [number, number];
  /** Cuál se ve en grande. */
  readonly grande: number;
  /** Cuántas señalan a cada una, si se llevara la cuenta: la de A, la de C, la de B y la de D. Las que sobran no la llevan. */
  readonly cuentas?: readonly (number | null)[];
  readonly habla?: string;
  /** Los hilos encendidos, por su `id`. */
  readonly luces?: readonly string[];
}

/** Las que sobran, enganchadas unas a otras en el orden en que se dan. */
const enganchar = (cuales: readonly number[]): ReadonlyMap<number, Palabra> =>
  new Map(
    cuales.map((cual, i) => {
      const siguiente = cuales[i + 1];
      return [cual, { decremento: siguiente === undefined ? 0 : donde(siguiente), direccion: 0 }];
    }),
  );
function memoria(usadas: Partial<Record<DeLista, Palabra>>, libres: readonly number[]): readonly Palabra[] {
  const sueltas = enganchar(libres);
  const deLaLista = new Map<number, Palabra>(
    Object.entries(usadas).map(([cual, palabra]) => [
      cual === 'a' ? CELDA.a : cual === 'b' ? CELDA.b : cual === 'c' ? CELDA.c : CELDA.d,
      palabra,
    ]),
  );
  return Array.from(
    { length: CUANTAS },
    (_, cual) => deLaLista.get(cual) ?? sueltas.get(cual) ?? { decremento: 0, direccion: 0 },
  );
}

const { a, b, c, d } = LISTA;
const LIBRES = [4, 5, 6, 7] as const;
export const REPOSO: Estado = {
  memoria: memoria({ a, b, c, d }, LIBRES),
  free: donde(4),
  base: [donde(CELDA.a), donde(CELDA.d)],
  grande: CELDA.d,
};

/** Antes del `cons`, la de D es la primera de las que sobran. */
const SIN_D: Estado = {
  memoria: memoria({ a, b, c }, [CELDA.d, ...LIBRES]),
  free: donde(CELDA.d),
  base: [donde(CELDA.a), 0],
  grande: CELDA.d,
};
const con = (nueva: Palabra): Estado => ({
  ...SIN_D,
  memoria: memoria({ a, b, c, d: nueva }, LIBRES),
  free: donde(4),
});

/** No queda ninguna: las cuatro últimas son de otra lista, con otros átomos que no se dibujan. */
const LLENA = memoria({ a, b, c, d }, LIBRES).map((palabra, cual) =>
  cual < 4 ? palabra : { ...palabra, direccion: 0o1475 + cual * 0o32 },
);
const conMarca = (palabras: readonly Palabra[], cuales: readonly number[]): readonly Palabra[] =>
  palabras.map((palabra, cual) => (cuales.includes(cual) ? { ...palabra, marca: true } : palabra));
/** Con la primera lista suelta, a lo que se llega es a lo que cuelga de la de D. */
const DE_D = [CELDA.d, CELDA.b, CELDA.c] as const;
const SUELTA: Estado = { ...REPOSO, base: [0, donde(CELDA.d)], grande: CELDA.a };
/** Quien recorre la memoria va del final al principio, y lo último que devuelve queda delante. */
const devueltas = (cuales: readonly number[], palabras: readonly Palabra[]): readonly Palabra[] => {
  const sueltas = enganchar(cuales);
  return palabras.map((palabra, cual) => sueltas.get(cual) ?? palabra);
};
const TODAS = Array.from({ length: CUANTAS }, (_, cual) => cual);

/** La última de `(A B C)` lleva a la primera. */
const EN_CIRCULO: Estado = {
  memoria: memoria({ a, b, c: { ...c, decremento: donde(CELDA.a) } }, [CELDA.d, ...LIBRES]),
  free: donde(CELDA.d),
  base: [donde(CELDA.a), 0],
  grande: CELDA.c,
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'llegar-a-la-c': [
    {
      ...SIN_D,
      base: [donde(CELDA.a), donde(CELDA.a)],
      grande: CELDA.a,
      habla: 'registros-base',
      luces: ['base-0', 'base-1'],
    },
    {
      ...SIN_D,
      base: [donde(CELDA.a), donde(CELDA.b)],
      grande: CELDA.a,
      habla: 'decremento',
      luces: [`sigue-${String(CELDA.a)}`, 'base-1'],
    },
    {
      ...SIN_D,
      base: [donde(CELDA.a), donde(CELDA.c)],
      grande: CELDA.b,
      habla: 'celda-b',
      luces: [`sigue-${String(CELDA.b)}`, 'base-1'],
    },
    {
      ...SIN_D,
      base: [donde(CELDA.a), donde(CELDA.c)],
      grande: CELDA.c,
      habla: 'direccion',
      luces: [`atomo-${String(CELDA.c)}`],
    },
  ],
  'un-cons': [
    { ...SIN_D, habla: 'free', luces: ['free'] },
    { ...con({ decremento: donde(4), direccion: 0 }), habla: 'libres', luces: ['free'] },
    {
      ...con({ decremento: donde(4), direccion: FICHA.d }),
      habla: 'direccion',
      luces: [`atomo-${String(CELDA.d)}`],
    },
    { ...con(d), habla: 'decremento', luces: [`sigue-${String(CELDA.d)}`] },
    {
      ...REPOSO,
      habla: 'celda-d',
      luces: ['base-1', `sigue-${String(CELDA.d)}`, `sigue-${String(CELDA.b)}`],
    },
  ],
  'una-lista-dentro': [
    {
      ...con({ decremento: donde(4), direccion: donde(CELDA.a) }),
      habla: 'direccion',
      luces: [`dentro-${String(CELDA.d)}`],
    },
    {
      ...con({ decremento: 0, direccion: donde(CELDA.a) }),
      base: [donde(CELDA.a), donde(CELDA.d)],
      habla: 'celda-d',
      luces: ['base-1', `dentro-${String(CELDA.d)}`],
    },
  ],
  'otra-b-delante': [
    { ...SIN_D, base: [donde(CELDA.a), FICHA.b], habla: 'atomos' },
    {
      ...con({ decremento: donde(4), direccion: FICHA.b }),
      base: [donde(CELDA.a), FICHA.b],
      habla: 'direccion',
      luces: [`atomo-${String(CELDA.d)}`, `atomo-${String(CELDA.b)}`],
    },
    {
      ...con({ ...d, direccion: FICHA.b }),
      base: [donde(CELDA.a), donde(CELDA.d)],
      habla: 'celda-d',
      luces: ['base-1', `sigue-${String(CELDA.d)}`, `atomo-${String(CELDA.d)}`, `atomo-${String(CELDA.b)}`],
    },
    {
      ...con({ ...d, direccion: FICHA.b }),
      base: [FICHA.b, FICHA.b],
      habla: 'registros-base',
      luces: [`atomo-${String(CELDA.d)}`, `atomo-${String(CELDA.b)}`],
    },
  ],
  'a-mano': [
    { ...REPOSO, base: [0, donde(CELDA.d)], grande: CELDA.b, habla: 'registros-base', luces: ['base-1'] },
    {
      memoria: memoria({ d }, [CELDA.c, CELDA.b, CELDA.a, ...LIBRES]),
      free: donde(CELDA.c),
      base: [0, donde(CELDA.d)],
      grande: CELDA.b,
      habla: 'libres',
      luces: ['free', `sigue-${String(CELDA.c)}`, `sigue-${String(CELDA.b)}`, `sigue-${String(CELDA.a)}`],
    },
    {
      memoria: memoria(
        {
          b: { decremento: donde(CELDA.c), direccion: FICHA.a },
          c: { decremento: 0, direccion: FICHA.a },
          d,
        },
        [CELDA.a, ...LIBRES],
      ),
      free: donde(CELDA.a),
      base: [donde(CELDA.b), donde(CELDA.d)],
      grande: CELDA.b,
      habla: 'free',
      luces: ['base-0', `atomo-${String(CELDA.b)}`, `atomo-${String(CELDA.c)}`],
    },
    {
      memoria: memoria(
        {
          b: { decremento: donde(CELDA.c), direccion: FICHA.a },
          c: { decremento: 0, direccion: FICHA.a },
          d,
        },
        [CELDA.a, ...LIBRES],
      ),
      free: donde(CELDA.a),
      base: [donde(CELDA.b), donde(CELDA.d)],
      grande: CELDA.d,
      habla: 'celda-d',
      luces: ['base-1', `sigue-${String(CELDA.d)}`, `sigue-${String(CELDA.b)}`],
    },
  ],
  'llevar-la-cuenta': [
    {
      ...REPOSO,
      grande: CELDA.b,
      cuentas: [1, 1, 2, 1],
      habla: 'etiqueta',
      luces: [`sigue-${String(CELDA.a)}`, `sigue-${String(CELDA.d)}`],
    },
    {
      memoria: memoria({ b, c, d }, [CELDA.a, ...LIBRES]),
      free: donde(CELDA.a),
      base: [0, donde(CELDA.d)],
      grande: CELDA.a,
      cuentas: [0, 1, 2, 1],
      habla: 'celda-a',
      luces: ['free'],
    },
    {
      memoria: memoria({ b, c, d }, [CELDA.a, ...LIBRES]),
      free: donde(CELDA.a),
      base: [0, donde(CELDA.d)],
      grande: CELDA.b,
      cuentas: [null, 1, 1, 1],
      habla: 'celda-b',
      luces: [`sigue-${String(CELDA.d)}`],
    },
  ],
  'un-ciclo': [
    { ...SUELTA, habla: 'registros-base' },
    { ...SUELTA, memoria: LLENA, free: 0, habla: 'free' },
    {
      ...SUELTA,
      memoria: conMarca(LLENA, [CELDA.d]),
      free: 0,
      grande: CELDA.d,
      habla: 'celda-d',
      luces: ['base-1'],
    },
    {
      ...SUELTA,
      memoria: conMarca(LLENA, DE_D),
      free: 0,
      grande: CELDA.c,
      habla: 'celda-c',
      luces: [`sigue-${String(CELDA.d)}`, `sigue-${String(CELDA.b)}`],
    },
    {
      ...SUELTA,
      memoria: devueltas(LIBRES, conMarca(LLENA, DE_D)),
      free: donde(4),
      grande: 4,
      habla: 'libres',
      luces: ['free', 'sigue-4', 'sigue-5', 'sigue-6'],
    },
    {
      ...SUELTA,
      memoria: memoria({ b, c, d }, [CELDA.a, ...LIBRES]),
      free: donde(CELDA.a),
      grande: CELDA.a,
      habla: 'celda-a',
      luces: ['free', `sigue-${String(CELDA.a)}`],
    },
  ],
  'casi-todo-en-uso': [
    {
      memoria: LLENA,
      free: 0,
      base: [donde(4), donde(CELDA.d)],
      grande: CELDA.a,
      habla: 'registros-base',
      luces: ['base-0', 'base-1'],
    },
    {
      memoria: conMarca(LLENA, [...DE_D, ...LIBRES]),
      free: 0,
      base: [donde(4), donde(CELDA.d)],
      grande: CELDA.d,
      habla: 'prefijo',
    },
    {
      memoria: devueltas([CELDA.a], LLENA),
      free: donde(CELDA.a),
      base: [donde(4), donde(CELDA.d)],
      grande: CELDA.a,
      habla: 'libres',
      luces: ['free'],
    },
    {
      memoria: LLENA.map((palabra, cual) =>
        cual === CELDA.a ? { decremento: donde(4), direccion: FICHA.a } : palabra,
      ),
      free: 0,
      base: [donde(CELDA.a), donde(CELDA.d)],
      grande: CELDA.a,
      habla: 'free',
      luces: ['base-0', `sigue-${String(CELDA.a)}`],
    },
  ],
  'la-ultima-a-la-primera': [
    { ...EN_CIRCULO, habla: 'celda-c', luces: [`sigue-${String(CELDA.c)}`] },
    {
      ...EN_CIRCULO,
      base: [donde(CELDA.a), donde(CELDA.a)],
      grande: CELDA.a,
      habla: 'registros-base',
      luces: ['base-1', `sigue-${String(CELDA.a)}`, `sigue-${String(CELDA.b)}`, `sigue-${String(CELDA.c)}`],
    },
    {
      ...EN_CIRCULO,
      memoria: conMarca(EN_CIRCULO.memoria, [CELDA.a, CELDA.b, CELDA.c]),
      grande: CELDA.a,
      habla: 'prefijo',
      luces: [`sigue-${String(CELDA.c)}`],
    },
    {
      memoria: memoria({}, TODAS),
      free: donde(CELDA.a),
      base: [0, 0],
      grande: CELDA.a,
      habla: 'libres',
      luces: ['free', ...TODAS.map((cual) => `sigue-${String(cual)}`)],
    },
  ],
};

export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const PASO = 6;
const xDe = (cual: number): number => (cual - (CUANTAS - 1) / 2) * PASO;
/** De atrás adelante: la palabra en grande, los registros, las celdas, el paso de los hilos y las fichas. */
const Z = { palabra: -9.6, registros: -4.1, celdas: 1.5, paso: 4.6, fichas: 7.6 } as const;
const SUBE: Mas = { aparte: [0, 0.8, 0.8], turno: 0.3 };

type Luz = (id: string) => number;

/* — Una palabra en grande ————————————————————————————————————————————————————————— */

const BIT = 1.16;
const ENTRE_CAMPOS = 0.75;
/** Los cuatro campos, de izquierda a derecha, con los bits que tienen. */
const CAMPOS = [
  { id: 'prefijo', bits: 3 },
  { id: 'decremento', bits: 15 },
  { id: 'etiqueta', bits: 3 },
  { id: 'direccion', bits: 15 },
] as const;
const ANCHO_DE_LA_PALABRA = 36 * BIT + 3 * ENTRE_CAMPOS;

function palabra({ memoria: palabras, grande, cuentas = [] }: Estado, luz: Luz): readonly Solido[] {
  const { decremento, direccion, marca = false } = palabras[grande] ?? { decremento: 0, direccion: 0 };
  const vale = {
    prefijo: marca ? 0o4 : 0,
    decremento,
    etiqueta: cuentas[grande] ?? 0,
    direccion,
  } as const;
  let desde = 1.9 - ANCHO_DE_LA_PALABRA / 2;
  return [
    caja('palabra', 'palabra', [0, 0, Z.palabra - 0.25], [ANCHO_DE_LA_PALABRA + 5.4, SUELO, 6.7], 'carton', {
      luz: luz('palabra') * 0.5,
    }),
    // De qué celda es.
    caja(
      'de-quien',
      'palabra',
      [-ANCHO_DE_LA_PALABRA / 2 - 0.6, SUELO, Z.palabra + 1.5],
      [3.7, 0.3, 1.9],
      'papel',
      {
        ...SUBE,
        impresos: [letra(enOctal(donde(grande)), 1.4)],
      },
    ),
    ...CAMPOS.flatMap(({ id, bits }): readonly Solido[] => {
      const x0 = desde;
      desde += bits * BIT + ENTRE_CAMPOS;
      const centro = x0 + (bits * BIT) / 2;
      const nombre = {
        prefijo: 'prefijo',
        decremento: 'decremento',
        etiqueta: 'etiqueta',
        direccion: 'dirección',
      }[id];
      const suya = luz(id);
      return [
        caja(`campo-${id}`, id, [centro, SUELO, Z.palabra + 0.55], [bits * BIT + 0.3, 0.12, 3.9], 'carton', {
          tono: 0.3,
          luz: suya * 0.5,
        }),
        caja(
          `nombre-${id}`,
          null,
          [centro, SUELO, Z.palabra - 2.55],
          [anchoDeLetra(nombre, 1.3), 0.02, 1.3],
          'carton',
          { impresos: [letra(nombre, 1.3, [0, 0], { letra: 'interfaz' })] },
        ),
        // Un vaso por bit, el de más valor a la izquierda. Son oscuros porque la luz de las cifras los tiñe, y si fueran
        // claros no se vería cuáles están llenos.
        ...Array.from({ length: bits }, (_, i): Solido => {
          const uno = Math.floor(vale[id] / 2 ** (bits - 1 - i)) % 2 === 1;
          return {
            id: `bit-${id}-${String(i)}`,
            pieza: id,
            forma: 'vaso',
            en: [x0 + (i + 0.5) * BIT, SUELO + 0.12, Z.palabra - 0.45],
            mide: [1, 0.6, 1],
            pared: 0.12,
            lleno: uno ? 1 : 0,
            material: 'plastico',
            ...SUBE,
          };
        }),
        // Cada tres bits, una cifra en octal.
        ...Array.from({ length: bits / 3 }, (_, i): Solido => {
          const cifra = Math.floor(vale[id] / 8 ** (bits / 3 - 1 - i)) % 8;
          return caja(
            `cifra-${id}-${String(i)}`,
            id,
            [x0 + (i + 0.5) * 3 * BIT, SUELO + 0.12, Z.palabra + 1.5],
            [3 * BIT - 0.2, 0.25, 1.6],
            'papel',
            { ...SUBE, luz: suya, impresos: [letra(String(cifra), 1.5)] },
          );
        }),
      ];
    }),
  ];
}

/* — La memoria ——————————————————————————————————————————————————————————————————— */

const PIEZA_DE: readonly string[] = ['celda-a', 'celda-c', 'celda-b', 'celda-d'];
const piezaDe = (cual: number): string => PIEZA_DE[cual] ?? 'libres';

function celdas({ memoria: palabras, cuentas = [] }: Estado, luz: Luz): readonly Solido[] {
  return palabras.flatMap(({ decremento, direccion, marca = false }, cual): readonly Solido[] => {
    const [x, pieza, cuenta] = [xDe(cual), piezaDe(cual), cuentas[cual] ?? null];
    const suya = luz(pieza);
    const mitad = (id: string, vale: number, dx: number): Solido =>
      caja(`${id}-${String(cual)}`, pieza, [x + dx, SUELO + 0.5, Z.celdas], [2.35, 0.3, 1.9], 'papel', {
        ...SUBE,
        luz: suya,
        // En una que sobra, la dirección no dice nada.
        impresos: vale === 0 && id === 'direccion' ? [] : [letra(vale === 0 ? 'NIL' : enOctal(vale), 1)],
      });
    return [
      caja(`celda-${String(cual)}`, pieza, [x, SUELO, Z.celdas], [PASO - 0.25, 0.5, 2.5], 'carton', {
        tono: cual % 2 === 0 ? 0.1 : -0.1,
        luz: suya * 0.5,
      }),
      // Debajo de la mitad izquierda: de la otra sale el hilo que va al átomo.
      caja(`sitio-${String(cual)}`, null, [x - 1, 0, Z.celdas + 1.95], [3.6, 0.42, 1.1], 'carton', {
        // Va con su celda, que al separarse le pasaría por encima.
        ...SUBE,
        impresos: [letra(enOctal(donde(cual)), 0.95)],
      }),
      // A la derecha del hilo que baja al átomo.
      ...(cuenta === null
        ? []
        : [
            caja(
              `cuenta-${String(cual)}`,
              'etiqueta',
              [x + 2.35, 0, Z.celdas + 1.95],
              [0.95, 0.42, 1.1],
              'papel',
              {
                ...SUBE,
                luz: Math.max(suya, luz('etiqueta')),
                impresos: [letra(String(cuenta), 0.95)],
              },
            ),
          ]),
      // El signo, que aquí es la marca. Es del prefijo, como los tres vasos de la grande.
      {
        id: `signo-${String(cual)}`,
        pieza: 'prefijo',
        forma: 'vaso',
        en: [x - 2.45, SUELO + 0.5, Z.celdas],
        mide: [0.62, 0.4, 0.62],
        pared: 0.09,
        lleno: marca ? 1 : 0,
        material: 'plastico',
        luz: marca ? 1 : 0,
        ...SUBE,
      },
      mitad('decremento', decremento, -0.8),
      mitad('direccion', direccion, 1.65),
    ];
  });
}

/**
 * Por detrás, a la siguiente. Por delante, al átomo, o a la primera celda de otra lista. Los de delante bajan entre dos
 * direcciones y se cruzan ya pasadas, para no tapar ninguna.
 */
function hilos({ memoria: palabras, luces = [] }: Estado): readonly Solido[] {
  const luz = (id: string): number => (luces.includes(id) ? 1 : 0);
  const radio = (id: string): number => (luces.includes(id) ? 0.12 : 0.07);
  const y = SUELO + 0.6;
  return palabras.flatMap(({ decremento, direccion }, cual): readonly Solido[] => {
    const [x, pieza] = [xDe(cual), piezaDe(cual)];
    const siguiente = decremento - PRIMERA;
    const ficha = FICHAS.find((una) => una.direccion === direccion);
    const baja: readonly V3[] = [
      [x + 1.65, y, Z.celdas + 1],
      [x + 1.65, 0.3, Z.paso],
    ];
    const llega = xDe(direccion - PRIMERA) + 2.5;

    const salto = Math.abs(siguiente - cual);
    return [
      ...(decremento === 0
        ? []
        : flecha(
            `sigue-${String(cual)}`,
            pieza,
            [x - 0.8, y, Z.celdas - 1.05],
            [xDe(siguiente) + (siguiente > cual ? -1.9 : 1.9), y, Z.celdas - 1.15],
            { arco: 0.7 + salto * 0.55, radio: radio(`sigue-${String(cual)}`) },
            { luz: luz(`sigue-${String(cual)}`) },
          )),
      ...(direccion < PRIMERA
        ? []
        : flechaConCodos(
            `dentro-${String(cual)}`,
            pieza,
            [...baja, [llega, 0.3, Z.paso], [llega, y, Z.celdas + 1.15]],
            { radio: radio(`dentro-${String(cual)}`) },
            { luz: luz(`dentro-${String(cual)}`) },
          )),
      ...(ficha === undefined
        ? []
        : flechaConCodos(
            `atomo-${String(cual)}`,
            pieza,
            [...baja, [xDe(ficha.sitio) + 1.2, SUELO + 0.5, Z.fichas - 1.3]],
            { radio: radio(`atomo-${String(cual)}`) },
            { luz: luz(`atomo-${String(cual)}`) },
          )),
    ];
  });
}

/* — Lo que hay alrededor —————————————————————————————————————————————————————————— */

function registros({ free, base, luces = [] }: Estado, luz: Luz): readonly Solido[] {
  const casilla = (id: string, pieza: string, x: number, vale: number): readonly Solido[] => {
    const encendido = luces.includes(id);
    return [
      caja(`${id}/casilla`, pieza, [x, SUELO, Z.registros], [3.5, 0.4, 1.9], 'papel', {
        ...SUBE,
        luz: luz(pieza),
        impresos: [letra(enOctal(vale), 1.3)],
      }),
      // A la ficha de un átomo no se le pone hilo: pasaría por encima de toda la memoria.
      ...(vale < PRIMERA
        ? []
        : flecha(
            id,
            pieza,
            [x, SUELO + 0.2, Z.registros + 0.95],
            [xDe(vale - PRIMERA), SUELO + 0.6, Z.celdas - 1.15],
            { arco: 0.5, radio: encendido ? 0.12 : 0.07 },
            { luz: encendido ? 1 : 0 },
          )),
    ];
  };
  const [x0, x1] = [xDe(CELDA.a), xDe(CELDA.d)];
  const rotulo = (id: string, texto: string, x: number): Solido =>
    caja(id, null, [x, SUELO, Z.registros], [anchoDeLetra(texto, 1.2), 0.02, 1.4], 'carton', {
      impresos: [letra(texto, 1.2, [0, 0], { letra: 'interfaz' })],
    });
  return [
    caja(
      'mesa-de-registros',
      'registros-base',
      [(x0 + x1) / 2, 0, Z.registros],
      [x1 - x0 + 4.4, SUELO, 2.6],
      'carton',
    ),
    rotulo('rotulo-de-registros', 'registros base', (x0 + x1) / 2),
    ...casilla('base-0', 'registros-base', x0, base[0]),
    ...casilla('base-1', 'registros-base', x1, base[1]),
    caja('mesa-de-free', 'free', [xDe(4) + 2.1, 0, Z.registros], [8.6, SUELO, 2.6], 'carton'),
    rotulo('rotulo-de-free', 'FREE', xDe(4) + 4.2),
    ...casilla('free', 'free', xDe(4), free),
  ];
}

const fichas = (luz: Luz): readonly Solido[] =>
  FICHAS.map(({ cual, sitio, direccion }) =>
    caja(`ficha-${cual}`, 'atomos', [xDe(sitio) + 0.4, 0, Z.fichas], [4.6, 0.9, 2.7], 'papel', {
      aparte: [0, 0.6, 0],
      turno: 0.6,
      luz: luz('atomos'),
      impresos: [letra(cual.toUpperCase(), 2.2, [-1.1, 0]), letra(enOctal(direccion), 0.95, [0.95, 0.2])],
    }),
  );

function todos(estado: Estado): readonly Solido[] {
  const luz: Luz = (id) => (estado.habla === id ? 1 : 0);
  return [
    ...palabra(estado, luz),
    ...registros(estado, luz),
    caja('memoria', null, [0, 0, Z.celdas], [CUANTAS * PASO + 0.6, SUELO, 3], 'carton', { tono: -0.25 }),
    ...celdas(estado, luz),
    ...hilos(estado),
    ...fichas(luz),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -3, altura: 54 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
