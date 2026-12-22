/**
 * El modelo de partículas del libro.
 *
 * Escribe los mismos bits que `ejemplos/particulas/modelo/particulas.c` para la misma semilla, el mismo
 * número de partículas y los mismos pasos. Las reglas están en `docs/guias/componentes/particulas.md`.
 *
 * Aquí manda que se lea: cada paso devuelve una caja nueva. Para mover miles de partículas sin crear
 * objetos está `bufer.ts`, que hace las mismas cuentas.
 */
import { crearAzar, tirarReal, type Azar, type Tirada } from '#dominio/azar/azar.ts';
import { f32, hexDeFloat } from './binario32.ts';
import { sha256Ascii } from './sha256.ts';

const DOS_A_LA_24 = 2 ** 24;
/** El mismo tope que pone el programa en C. */
const MAXIMO_DE_PASOS = 1_000_000_000;

export const CONSTANTES_P = {
  /** Partículas por unidad de superficie. Con más partículas crece la caja, y cada una sigue teniendo las mismas vecinas. */
  DENSIDAD: 4,
  /** Lo fuerte que se empujan dos partículas. */
  RIGIDEZ: 64,
  /** Aceleración hacia abajo. */
  GRAVEDAD: 1,
  /** Lo que dura un paso. Es 2⁻⁷, así que multiplicar por él es exacto. */
  DT: 1 / 128,
  /** Dos partículas se empujan si están a menos de esta distancia. Es también el lado de una celda. */
  RADIO_DE_CORTE: 1,
  /** Hasta 2²⁴, pasar el número de partículas a `float` es exacto. */
  MAXIMO: DOS_A_LA_24,
} as const;

/** Una partícula. Los cuatro números son `float`: valores que `Math.fround` deja como están. */
export interface Particula {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
}

/** Las partículas repartidas en celdas de lado 1. Se numeran por filas, desde abajo a la izquierda. */
export interface Rejilla<P extends Particula = Particula> {
  readonly celdasPorLado: number;
  /** La celda de cada partícula, en el orden en que estaban antes de repartirlas. */
  readonly celdaDeParticula: readonly number[];
  /** Cuántas partículas hay en cada celda. */
  readonly histograma: readonly number[];
  /** Las partículas de la celda `c` van de `ordenadas[inicio[c]]` a `ordenadas[inicio[c + 1] - 1]`. */
  readonly inicio: readonly number[];
  /** Las partículas, celda tras celda. */
  readonly ordenadas: readonly P[];
}

export interface EstadoCaja {
  readonly cuantas: number;
  /** La caja es el cuadrado [0, lado] × [0, lado]. */
  readonly lado: number;
  readonly celdasPorLado: number;
  readonly semilla: number;
  readonly paso: number;
  readonly particulas: readonly Particula[];
  /** La rejilla con la que se ha calculado el último paso, o `null` si no se ha dado ninguno. */
  readonly rejilla: Rejilla | null;
}

/** El lado de la caja: `sqrtf((float)cuantas / 4.0f)`. */
export function ladoDeCaja(cuantas: number): number {
  return f32(Math.sqrt(cuantas / CONSTANTES_P.DENSIDAD));
}

/**
 * Celdas por lado de la rejilla. Miden 1, salvo la última, que llega hasta la pared. Así, las
 * partículas que empujan a una están siempre en su celda o en las ocho de alrededor.
 */
export function celdasPorLadoDe(lado: number): number {
  return Math.max(1, Math.trunc(lado));
}

export function celdaDe(x: number, y: number, celdasPorLado: number): number {
  const acotar = (coordenada: number): number =>
    Math.min(celdasPorLado - 1, Math.max(0, Math.trunc(coordenada)));
  return acotar(y) * celdasPorLado + acotar(x);
}

/**
 * Las celdas donde puede haber vecinas de una partícula de `celda`, ella incluida: hasta nueve, por filas
 * de abajo arriba y, en cada fila, de izquierda a derecha.
 *
 * El orden forma parte del modelo. Sumar los mismos `float` en otro orden da otros bits.
 */
export function celdasVecinas(celda: number, celdasPorLado: number): readonly number[] {
  const columna = celda % celdasPorLado;
  const fila = (celda - columna) / celdasPorLado;
  const alrededor = (centro: number): readonly number[] =>
    [centro - 1, centro, centro + 1].filter((n) => n >= 0 && n < celdasPorLado);
  return alrededor(fila).flatMap((y) => alrededor(columna).map((x) => y * celdasPorLado + x));
}

/** Un `float` en [0, 1) con los 24 bits altos del generador, como `(float)(mulberry32() >> 8) / 2²⁴` en C. */
export function uniforme(azar: Azar): Tirada<number> {
  const { valor, azar: siguiente } = tirarReal(azar);
  return { valor: Math.floor(valor * DOS_A_LA_24) / DOS_A_LA_24, azar: siguiente };
}

function comprobarEntero(nombre: string, valor: number, minimo: number, maximo: number): void {
  if (!Number.isInteger(valor) || valor < minimo || valor > maximo) {
    throw new RangeError(`${nombre} tiene que ser un entero de ${minimo} a ${maximo}, y es ${valor}`);
  }
}

/** Llena la caja: cuatro números por partícula, en el orden x, y, vx, vy. */
export function crearEstadoInicial(cuantas: number, semilla: number): EstadoCaja {
  comprobarEntero('El número de partículas', cuantas, 1, CONSTANTES_P.MAXIMO);
  comprobarEntero('La semilla', semilla, 0, 2 ** 32 - 1);
  const lado = ladoDeCaja(cuantas);
  const particulas: Particula[] = [];
  let azar = crearAzar(semilla);
  for (let id = 0; id < cuantas; id += 1) {
    const x = uniforme(azar);
    const y = uniforme(x.azar);
    const vx = uniforme(y.azar);
    const vy = uniforme(vx.azar);
    azar = vy.azar;
    particulas.push({
      id,
      x: f32(x.valor * lado),
      y: f32(y.valor * lado),
      vx: f32(vx.valor - 0.5),
      vy: f32(vy.valor - 0.5),
    });
  }
  return {
    cuantas,
    lado,
    celdasPorLado: celdasPorLadoDe(lado),
    semilla,
    paso: 0,
    particulas,
    rejilla: null,
  };
}

/**
 * Reparte las partículas en sus celdas sin cambiar el orden de las que caen en la misma.
 *
 * En C se cuenta, se acumula y se reparte sobre un solo array. Aquí cada celda es una lista, y juntarlas
 * todas al final da el mismo resultado.
 */
export function ordenarPorCeldas<P extends Particula>(
  particulas: readonly P[],
  celdasPorLado: number,
): Rejilla<P> {
  const celdas = Array.from({ length: celdasPorLado * celdasPorLado }, (): P[] => []);
  const celdaDeParticula: number[] = [];
  for (const p of particulas) {
    const celda = celdaDe(p.x, p.y, celdasPorLado);
    celdaDeParticula.push(celda);
    celdas[celda]?.push(p);
  }
  const inicio = [0];
  let acumuladas = 0;
  for (const { length } of celdas) inicio.push((acumuladas += length));
  return {
    celdasPorLado,
    celdaDeParticula,
    histograma: celdas.map(({ length }) => length),
    inicio,
    ordenadas: celdas.flat(),
  };
}

export function particulasDeCelda<P extends Particula>(rejilla: Rejilla<P>, celda: number): readonly P[] {
  return rejilla.ordenadas.slice(rejilla.inicio[celda], rejilla.inicio[celda + 1]);
}

/** Lo que una partícula empuja a otra, o `null` si están demasiado lejos. */
export interface Empuje {
  readonly fx: number;
  readonly fy: number;
}

/** Lo que `b` empuja a `a`. Depende de r², así que no hace falta ninguna raíz cuadrada. */
export function empujar(a: Particula, b: Particula): Empuje | null {
  const dx = f32(a.x - b.x);
  const dy = f32(a.y - b.y);
  const r2 = f32(f32(dx * dx) + f32(dy * dy));
  // Escrito así porque una comparación con un NaN siempre es falsa, y así no empuja, como en C.
  if (!(r2 < CONSTANTES_P.RADIO_DE_CORTE)) return null;
  const w = f32(1 - r2);
  const f = f32(f32(CONSTANTES_P.RIGIDEZ * w) * w);
  return { fx: f32(f * dx), fy: f32(f * dy) };
}

export interface Fuerza<P extends Particula = Particula> extends Empuje {
  readonly sobre: P;
}

/** La fuerza sobre cada partícula, en el orden de `rejilla.ordenadas`. */
export function calcularFuerzas<P extends Particula>(rejilla: Rejilla<P>): readonly Fuerza<P>[] {
  return rejilla.histograma.flatMap((_, celda) => {
    const cercanas = celdasVecinas(celda, rejilla.celdasPorLado).flatMap((vecina) =>
      particulasDeCelda(rejilla, vecina),
    );
    return particulasDeCelda(rejilla, celda).map((sobre) => {
      let fx = 0;
      let fy = 0;
      for (const otra of cercanas) {
        const empuje = otra === sobre ? null : empujar(sobre, otra);
        if (empuje === null) continue;
        fx = f32(fx + empuje.fx);
        fy = f32(fy + empuje.fy);
      }
      return { sobre, fx, fy };
    });
  });
}

/** Una coordenada y su velocidad, después de mirar si se ha pasado de alguna pared. */
export interface Rebote {
  readonly x: number;
  readonly v: number;
  readonly reboto: boolean;
}

/**
 * Lo que se ha pasado de la pared vuelve hacia dentro, y la velocidad cambia de signo. Basta un rebote
 * mientras nadie recorra más de un lado de la caja en un solo paso.
 */
export function rebotar(x: number, v: number, lado: number): Rebote {
  let dentro = x;
  let velocidad = v;
  if (dentro < 0) {
    dentro = -dentro;
    velocidad = -velocidad;
  }
  if (dentro > lado) {
    dentro = f32(f32(lado + lado) - dentro);
    velocidad = -velocidad;
  }
  return { x: dentro, v: velocidad, reboto: dentro !== x };
}

/** Euler semiimplícito: primero la velocidad y después la posición, con la velocidad nueva. */
export function integrar({ sobre: p, fx, fy }: Fuerza, lado: number): Particula {
  const vx = f32(p.vx + f32(fx * CONSTANTES_P.DT));
  const vy = f32(p.vy + f32(f32(fy - CONSTANTES_P.GRAVEDAD) * CONSTANTES_P.DT));
  const enX = rebotar(f32(p.x + f32(vx * CONSTANTES_P.DT)), vx, lado);
  const enY = rebotar(f32(p.y + f32(vy * CONSTANTES_P.DT)), vy, lado);
  return { id: p.id, x: enX.x, y: enY.x, vx: enX.v, vy: enY.v };
}

/** Un paso: repartir en celdas, sumar las fuerzas y mover. */
export function avanzar(estado: EstadoCaja): EstadoCaja {
  const rejilla = ordenarPorCeldas(estado.particulas, estado.celdasPorLado);
  const particulas = calcularFuerzas(rejilla).map((fuerza) => integrar(fuerza, estado.lado));
  return { ...estado, paso: estado.paso + 1, particulas, rejilla };
}

export function comprobarPasos(pasos: number): void {
  comprobarEntero('El número de pasos', pasos, 0, MAXIMO_DE_PASOS);
}

/** Aplica `avanzarUno` tantas veces como pasos se pidan. */
export function repetir<Estado>(
  estado: Estado,
  pasos: number,
  avanzarUno: (estado: Estado) => Estado,
): Estado {
  comprobarPasos(pasos);
  let actual = estado;
  for (let k = 0; k < pasos; k += 1) actual = avanzarUno(actual);
  return actual;
}

export function avanzarPasos(estado: EstadoCaja, pasos: number): EstadoCaja {
  return repetir(estado, pasos, avanzar);
}

/**
 * El volcado canónico: una línea por partícula, por orden de identificador, con los bits de x, y, vx y vy
 * en hexadecimal. Dos versiones se comparan así sin redondear nada al escribir.
 */
export function volcarCanonico(particulas: readonly Particula[]): string {
  return particulas
    .toSorted((a, b) => a.id - b.id)
    .map((p) => `${[p.id, ...[p.x, p.y, p.vx, p.vy].map(hexDeFloat)].join(' ')}\n`)
    .join('');
}

/** El SHA-256 del volcado canónico. Dos cajas con la misma huella tienen los mismos bits. */
export function huellaCanonico(particulas: readonly Particula[]): string {
  return sha256Ascii(volcarCanonico(particulas));
}
