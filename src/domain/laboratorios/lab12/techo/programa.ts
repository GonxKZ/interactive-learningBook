/**
 * Los programas de la mesa `techo`: qué cuentas hace cada uno, cuántos bytes necesita para hacerlas y por
 * dónde le llegan.
 *
 * Son los mismos que ejecuta en la GPU `pruebas/lab12/techo/techo.cu`. Hay un número finito de ellos y están
 * todos medidos, así que cada punto que se enseña es una medida.
 */

export const NOMBRES = ['cuentas', 'copia', 'escalar', 'matriz-vector', 'matriz-matriz'] as const;
export type Nombre = (typeof NOMBRES)[number];

export type Precision = 'float' | 'double';
export type Operacion = 'suma' | 'fma';
/** Dónde caben los datos que se recorren: en la L1 de cada SM, en la L2 o solo en la memoria de la tarjeta. */
export type Sitio = 'l1' | 'l2' | 'memoria';
/** Qué teselas se calculan a la vez: repartidas por toda la matriz, una fila detrás de otra, o en cuadros. */
export type Orden = 'disperso' | 'filas' | 'cuadro';

export const CUENTAS = [1, 2, 4, 8, 16, 32, 64, 128, 256] as const;
export const TESELAS = [16, 32, 64, 128] as const;

/** Bytes de la región que recorre `cuentas` según dónde se quiere que quepa. */
export const REGION: Readonly<Record<Sitio, number>> = { l1: 2 ** 16, l2: 2 ** 22, memoria: 2 ** 28 };

/** Lado de las matrices. */
export const LADO = 8192;

/**
 * Un programa con todos sus mandos. Cada nombre usa los suyos y los demás esperan: así, al volver a un
 * programa, sigue como se dejó.
 */
export interface Programa {
  readonly nombre: Nombre;
  /** `cuentas`: cuántas operaciones se hacen con cada número que llega. */
  readonly cuentas: number;
  readonly operacion: Operacion;
  readonly precision: Precision;
  readonly sitio: Sitio;
  /** `matriz-matriz`: lado de la tesela del resultado que calcula cada bloque de hilos. */
  readonly tesela: number;
  readonly orden: Orden;
}

export const TAMANO: Readonly<Record<Precision, number>> = { float: 4, double: 8 };
export const FLOP: Readonly<Record<Operacion, number>> = { suma: 1, fma: 2 };

/** De 4 en 4 bytes la L1 da la mitad que de 8 en 8. Con 16 da lo mismo que con 8. */
export type Ancho = 4 | 8;

/**
 * Lo que gasta la parte más pequeña que se repite en un programa. Los bytes se cuentan en cada sitio por el
 * que pasan: lo que viene de la memoria cruza también la L2 y la L1.
 */
export interface Gasto {
  /** Operaciones en coma flotante. */
  readonly flop: number;
  readonly memoria: number;
  readonly l2: number;
  /** Bytes que se leen de la L1 o de la memoria compartida, que son la misma memoria. */
  readonly l1: number;
  /** Los bytes que trae cada una de esas lecturas a cada hilo. */
  readonly lee: Ancho;
  readonly precision: Precision;
  readonly operacion: Operacion;
}

/** Hilos que calculan cada tesela, en un cuadrado de 16 × 16. */
export const HILOS_POR_LADO = 16;
export const SMS = 36;
/** Los bloques que caben a la vez en un SM, según CUDA. Cada bloque calcula una tesela. */
export const CABEN: Readonly<Record<number, number>> = { 16: 6, 32: 6, 64: 4, 128: 2 };
export const aLaVez = (tesela: number): number => (CABEN[tesela] ?? 1) * SMS;

const LADO_DEL_CUADRO = 6;

/** Qué tesela calcula el bloque `t`: su fila y su columna, con tantas `porLado`. Es lo que hace `techo.cu`. */
const SITIO: Readonly<Record<Orden, (t: number, porLado: number) => readonly [number, number]>> = {
  disperso: (t, porLado) => [t % porLado, (t + Math.floor(t / porLado)) % porLado],
  filas: (t, porLado) => [Math.floor(t / porLado), t % porLado],
  cuadro: (t, porLado) => {
    const cuadros = Math.floor(porLado / LADO_DEL_CUADRO);
    const cuadro = Math.floor(t / LADO_DEL_CUADRO ** 2);
    const dentro = t % LADO_DEL_CUADRO ** 2;
    return [
      Math.floor(cuadro / cuadros) * LADO_DEL_CUADRO + Math.floor(dentro / LADO_DEL_CUADRO),
      (cuadro % cuadros) * LADO_DEL_CUADRO + (dentro % LADO_DEL_CUADRO),
    ];
  },
};

/**
 * Cuántas veces se aprovecha cada byte que llega de la memoria mientras está en la L2, con las teselas que se
 * calculan a la vez. Cada una necesita un panel de A, el de su fila, y uno de B, el de su columna: los que comparten
 * dos teselas se traen una vez. Está calculado, no medido.
 */
export function aprovecha(tesela: number, orden: Orden): number {
  const [filas, columnas] = [new Set<number>(), new Set<number>()];
  for (let t = 0; t < aLaVez(tesela); t += 1) {
    const [fila, columna] = SITIO[orden](t, LADO / tesela);
    filas.add(fila);
    columnas.add(columna);
  }
  return (2 * aLaVez(tesela)) / (filas.size + columnas.size);
}

/**
 * Una multiplicación de matrices por teselas de `b × b`. Para sumar a la tesela lo que aportan una columna de A
 * y una fila de B hacen falta `2b` números, y con ellos se hacen `b²` multiplicaciones con su suma. Cada hilo
 * lleva `r × r` resultados en sus registros, con `r = b / 16`, y para ellos lee `2r` números de la compartida.
 */
function gastoDeMatrices(tesela: number, orden: Orden): Omit<Gasto, 'precision' | 'operacion'> {
  const enRegistros = tesela / HILOS_POR_LADO;
  const panel = 2 * tesela * TAMANO.float;
  return {
    flop: 2 * tesela * tesela,
    memoria: panel / aprovecha(tesela, orden),
    l2: panel,
    l1: HILOS_POR_LADO ** 2 * 2 * enRegistros * TAMANO.float,
    // Con un solo resultado por hilo no hay dos números seguidos que leer de una vez.
    lee: enRegistros === 1 ? 4 : 8,
  };
}

/** Los bytes que hacen falta, contados en cada sitio por el que pasan. */
const desde = (sitio: Sitio, bytes: number): Pick<Gasto, Sitio> => ({
  memoria: sitio === 'memoria' ? bytes : 0,
  l2: sitio === 'l1' ? 0 : bytes,
  l1: bytes,
});

export function gastoDe({ nombre, cuentas, operacion, precision, sitio, tesela, orden }: Programa): Gasto {
  const enFma = { precision: 'float', operacion: 'fma', lee: 8 } as const;
  switch (nombre) {
    case 'cuentas':
      return {
        flop: cuentas * FLOP[operacion],
        ...desde(sitio, TAMANO[precision]),
        lee: 8,
        precision,
        operacion,
      };
    case 'copia':
      return { flop: 0, ...desde('memoria', 8), ...enFma };
    case 'escalar':
      return { flop: 2, ...desde('memoria', 8), ...enFma };
    case 'matriz-vector':
      // El vector cabe en la L1 y sirve para todas las filas: de la memoria solo viene la matriz.
      return { flop: 2, ...desde('memoria', 4), l1: 8, ...enFma };
    case 'matriz-matriz':
      return { ...enFma, ...gastoDeMatrices(tesela, orden) };
  }
}

/** La clave con la que se guarda la medida de un programa: solo lo que ese programa usa. */
export function claveDe({ nombre, cuentas, operacion, precision, sitio, tesela, orden }: Programa): string {
  if (nombre === 'cuentas') return `cuentas ${precision} ${operacion} ${String(cuentas)} ${sitio}`;
  return nombre === 'matriz-matriz' ? `matriz-matriz ${String(tesela)} ${orden}` : nombre;
}

export const PROGRAMA: Programa = {
  nombre: 'cuentas',
  cuentas: 1,
  operacion: 'fma',
  precision: 'float',
  sitio: 'memoria',
  tesela: 16,
  orden: 'disperso',
};

/** Todos los programas distintos que hay. */
export const TODOS: readonly Programa[] = [
  ...(['copia', 'escalar', 'matriz-vector'] as const).map((nombre) => ({ ...PROGRAMA, nombre })),
  ...TESELAS.flatMap((tesela) =>
    (['disperso', 'filas', 'cuadro'] as const).map((orden) => ({
      ...PROGRAMA,
      nombre: 'matriz-matriz' as const,
      tesela,
      orden,
    })),
  ),
  ...(['float', 'double'] as const).flatMap((precision) =>
    (['suma', 'fma'] as const).flatMap((operacion) =>
      (['memoria', 'l2', 'l1'] as const).flatMap((sitio) =>
        CUENTAS.map((cuentas) => ({ ...PROGRAMA, precision, operacion, sitio, cuentas })),
      ),
    ),
  ),
];
