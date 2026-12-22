/**
 * Los casos del contraste de la mesa `enteros`, iguales en la máquina que los ejecuta y en la integración
 * continua, que solo vuelve a calcular el motor. Todo sale de una semilla: con la misma semilla y el
 * mismo número de muestras, la misma lista.
 */
import { leer } from '#dominio/laboratorios/lab01/comun/bits.ts';
import {
  convertir,
  evaluarBinaria,
  evaluarUnaria,
  tipoC,
  type TipoC,
} from '#dominio/laboratorios/lab01/enteros/lenguaje.ts';
import {
  INSTRUCCIONES,
  type Banderas,
  type Ejecucion,
  type Instruccion,
} from '#dominio/laboratorios/lab01/enteros/maquina.ts';

export const ANCHURAS = [8, 16, 32, 64] as const;
export type Anchura = (typeof ANCHURAS)[number];

const M64 = (1n << 64n) - 1n;

/** splitmix64: pocas líneas, fácil de copiar a otro lenguaje y con buena mezcla para muestrear. */
export function crearSorteo(semilla: bigint): () => bigint {
  let estado = semilla & M64;
  return () => {
    estado = (estado + 0x9e37_79b9_7f4a_7c15n) & M64;
    let z = estado;
    z = ((z ^ (z >> 30n)) * 0xbf58_476d_1ce4_e5b9n) & M64;
    z = ((z ^ (z >> 27n)) * 0x94d0_49bb_1331_11ebn) & M64;
    return z ^ (z >> 31n);
  };
}

export interface CasoDeMaquina {
  readonly instruccion: Instruccion;
  readonly anchura: Anchura;
  /** Anchura de destino de MOVSX y MOVZX; en las demás, la misma. */
  readonly hasta: Anchura;
  readonly a: bigint;
  readonly b: bigint;
  /** CF, OF, SF y ZF antes de la instrucción, en los bits 0 a 3. */
  readonly antes: number;
}

export interface GrupoDeMaquina {
  readonly instruccion: Instruccion;
  readonly anchura: Anchura;
  readonly hasta: Anchura;
  readonly casos: readonly CasoDeMaquina[];
}

export function banderasDe(bits: number): Banderas {
  const bit = (posicion: number): 0 | 1 => (((bits >> posicion) & 1) === 1 ? 1 : 0);
  return { cf: bit(0), of: bit(1), sf: bit(2), zf: bit(3) };
}

/** Valores frontera de n bits: los extremos de las dos lecturas, sus vecinos y unos cuantos patrones. */
export function fronteras(anchura: Anchura): readonly bigint[] {
  const n = BigInt(anchura);
  const todos = (1n << n) - 1n;
  const minimo = 1n << (n - 1n);
  const mitad = 1n << (n / 2n);
  const alternos = todos / 3n;
  return [
    0n,
    1n,
    2n,
    3n,
    minimo - 2n,
    minimo - 1n,
    minimo,
    minimo + 1n,
    todos - 1n,
    todos,
    alternos,
    alternos << 1n,
    mitad - 1n,
    mitad,
  ];
}

const UNARIAS: ReadonlySet<Instruccion> = new Set(['neg', 'not', 'movsx', 'movzx']);
const CON_CUENTA: ReadonlySet<Instruccion> = new Set(['shl', 'shr', 'sar', 'rol', 'ror']);

function destinos(instruccion: Instruccion, anchura: Anchura): readonly Anchura[] {
  if (instruccion !== 'movsx' && instruccion !== 'movzx') return [anchura];
  return ANCHURAS.filter((hasta) => hasta > anchura);
}

/**
 * Un número de n bits al azar. La mitad de las veces, uniforme; la otra mitad, con una longitud al azar,
 * y a veces cambiado de signo, para que salgan divisores pequeños y productos que caben.
 */
function sortearValor(sorteo: () => bigint, anchura: Anchura): bigint {
  const n = BigInt(anchura);
  const todos = (1n << n) - 1n;
  const bruto = sorteo() & todos;
  const forma = sorteo();
  if ((forma & 1n) === 0n) return bruto;
  const corto = bruto >> ((forma >> 1n) % n);
  return (forma & 4n) === 0n ? corto : -corto & todos;
}

/**
 * `completos`: con 8 bits, todos los pares; con más, los valores frontera y las muestras. `al-azar`: solo
 * las muestras de 16, 32 y 64 bits, para repetir el contraste por tandas sin volver a pasar por lo mismo.
 */
export type QueCasos = 'completos' | 'al-azar';

const anchurasDe = (cuales: QueCasos): readonly Anchura[] =>
  cuales === 'completos' ? ANCHURAS : ANCHURAS.filter((anchura) => anchura !== 8);

/**
 * Todos los grupos, uno detrás de otro para no tenerlos todos en memoria: con 8 bits, todos los pares (o
 * los 256 valores por las 16 combinaciones de banderas, si la instrucción solo tiene un operando); con 16,
 * 32 y 64, los pares de valores frontera y `muestras` pares al azar.
 */
export function* gruposDeMaquina(
  semilla: bigint,
  muestras: number,
  cuales: QueCasos = 'completos',
): Generator<GrupoDeMaquina> {
  const sorteo = crearSorteo(semilla);
  const antes = (): number => Number(sorteo() & 15n);
  for (const instruccion of INSTRUCCIONES) {
    for (const anchura of anchurasDe(cuales)) {
      for (const hasta of destinos(instruccion, anchura)) {
        const casos: CasoDeMaquina[] = [];
        const anadir = (a: bigint, b: bigint): void => {
          casos.push({ instruccion, anchura, hasta, a, b, antes: antes() });
        };
        const unaria = UNARIAS.has(instruccion);
        const cuentas = CON_CUENTA.has(instruccion);
        if (anchura === 8) {
          for (let a = 0n; a < 256n; a += 1n) {
            if (unaria)
              for (let bits = 0; bits < 16; bits += 1)
                casos.push({ instruccion, anchura, hasta, a, b: 0n, antes: bits });
            else for (let b = 0n; b < 256n; b += 1n) anadir(a, b);
          }
        } else {
          const bordes = cuales === 'completos' ? fronteras(anchura) : [];
          const segundos = cuentas
            ? [...Array.from({ length: 2 * anchura + 2 }, (_, k) => BigInt(k)), 255n]
            : bordes;
          for (const a of bordes) for (const b of unaria ? [0n] : segundos) anadir(a, b);
          for (let k = 0; k < muestras; k += 1) {
            anadir(
              sortearValor(sorteo, anchura),
              unaria ? 0n : cuentas ? sorteo() & 255n : sortearValor(sorteo, anchura),
            );
          }
        }
        yield { instruccion, anchura, hasta, casos };
      }
    }
  }
}

const LETRA = { 0: '0', 1: '1', indefinida: 'x' } as const;

/** Una línea por caso, la misma venga del motor o de la CPU: así se pueden comparar y resumir. */
export function registro({ resultado, alto, banderas, excepcion }: Ejecucion): string {
  const hex = (valor: bigint | null): string => (valor === null ? '-' : valor.toString(16));
  const { cf, of, sf, zf } = banderas;
  return `${hex(resultado)} ${hex(alto)} ${LETRA[cf]}${LETRA[of]}${LETRA[sf]}${LETRA[zf]} ${excepcion ? 1 : 0}`;
}

/* ------------------------------------------------------------------------------------------------ */
/* Lo que dice C                                                                                    */
/* ------------------------------------------------------------------------------------------------ */

export const OPERADORES_C = [
  '+',
  '-',
  '*',
  '/',
  '%',
  '<<',
  '>>',
  '&',
  '|',
  '^',
  '<',
  'neg',
  'not',
  'cast',
] as const;
export type OperadorDeContraste = (typeof OPERADORES_C)[number];

const SIGNOS = ['con-signo', 'sin-signo'] as const;
export const TIPOS: readonly TipoC[] = ANCHURAS.flatMap((anchura) =>
  SIGNOS.map((signo) => tipoC(anchura, signo)),
);

/** El número con el que `lenguaje.c` conoce cada tipo: 0 `signed char`, 1 `unsigned char`… 7 `unsigned long`. */
export function indiceDeTipo(tipo: TipoC): number {
  return TIPOS.findIndex(({ nombre }) => nombre === tipo.nombre);
}

export interface CasoDeLenguaje {
  readonly operador: OperadorDeContraste;
  readonly tipoA: TipoC;
  /** En «cast», el tipo al que se convierte A. */
  readonly tipoB: TipoC;
  /** Patrones de bits, que `lenguaje.c` copia tal cual en las variables. */
  readonly a: bigint;
  readonly b: bigint;
}

export interface GrupoDeLenguaje {
  readonly operador: OperadorDeContraste;
  readonly tipoA: TipoC;
  readonly tipoB: TipoC;
  readonly casos: readonly CasoDeLenguaje[];
}

function* paresDeTipos(operador: OperadorDeContraste): Generator<readonly [TipoC, TipoC]> {
  for (const tipoA of TIPOS) {
    for (const tipoB of TIPOS) {
      const valido =
        operador === 'cast'
          ? tipoA.nombre !== tipoB.nombre
          : operador === 'neg' || operador === 'not'
            ? tipoA.nombre === tipoB.nombre
            : tipoA.anchura === tipoB.anchura;
      if (valido) yield [tipoA, tipoB];
    }
  }
}

/**
 * Con 8 bits, todos los pares de patrones (o los 256, si solo hay un operando); con más, los pares de
 * valores frontera y `muestras` pares al azar. En los desplazamientos, la mitad de las cuentas al azar
 * son pequeñas, porque con una cuenta cualquiera de 32 bits casi todo sería comportamiento indefinido.
 */
export function* gruposDeLenguaje(
  semilla: bigint,
  muestras: number,
  cuales: QueCasos = 'completos',
): Generator<GrupoDeLenguaje> {
  const sorteo = crearSorteo(semilla);
  for (const operador of OPERADORES_C) {
    for (const [tipoA, tipoB] of paresDeTipos(operador)) {
      if (!anchurasDe(cuales).includes(tipoA.anchura)) continue;
      const unario = operador === 'neg' || operador === 'not' || operador === 'cast';
      const casos: CasoDeLenguaje[] = [];
      const anadir = (a: bigint, b: bigint): void => {
        casos.push({ operador, tipoA, tipoB, a, b });
      };
      const anchura = tipoA.anchura;
      if (anchura === 8) {
        for (let a = 0n; a < 256n; a += 1n) {
          if (unario) anadir(a, 0n);
          else for (let b = 0n; b < 256n; b += 1n) anadir(a, b);
        }
      } else {
        const bordes = cuales === 'completos' ? fronteras(anchura) : [];
        for (const a of bordes) for (const b of unario ? [0n] : bordes) anadir(a, b);
        for (let k = 0; k < muestras; k += 1) {
          const a = sortearValor(sorteo, anchura);
          const desplazamiento = operador === '<<' || operador === '>>';
          const cuentaPequena = desplazamiento && (sorteo() & 1n) === 0n;
          const b = unario
            ? 0n
            : cuentaPequena
              ? sorteo() % BigInt(2 * anchura + 2)
              : sortearValor(sorteo, anchura);
          anadir(a, b);
        }
      }
      yield { operador, tipoA, tipoB, casos };
    }
  }
}

const nombreEnC = (tipo: TipoC): string => tipo.nombre.replace(' ', '-');

/** La línea que escribiría `lenguaje.c` si C hiciera lo que dice el motor. */
export function registroDeLenguaje({ operador, tipoA, tipoB, a, b }: CasoDeLenguaje): string {
  const x = { tipo: tipoA, valor: leer(a, tipoA.anchura, tipoA.signo) };
  const y = { tipo: tipoB, valor: leer(b, tipoB.anchura, tipoB.signo) };
  if (operador === 'cast') return `${nombreEnC(tipoB)} ${convertir(x.valor, tipoB).valor}`;
  const evaluacion =
    operador === 'neg'
      ? evaluarUnaria('-', x)
      : operador === 'not'
        ? evaluarUnaria('~', x)
        : evaluarBinaria(operador, x, y);
  if (evaluacion.valor === null) return 'UB';
  return `${nombreEnC(evaluacion.tipo)} ${evaluacion.valor} ${convertir(evaluacion.valor, tipoA).valor}`;
}
