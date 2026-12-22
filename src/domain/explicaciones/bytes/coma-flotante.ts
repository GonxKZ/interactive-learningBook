/**
 * Coma flotante binaria calculada con enteros sin límite, para los cuatro formatos por igual. Escribir un
 * número es elegir el patrón más cercano y, si hay dos igual de cerca, el que acaba en 0: es lo que hace el
 * procesador si nadie le pide otra cosa.
 */
import type { Decimal } from './decimal.ts';
import type { FormatoFlotante } from './formatos.ts';

export interface Descompuesto {
  readonly clase: 'cero' | 'subnormal' | 'normal' | 'infinito' | 'nan';
  readonly negativo: boolean;
  /** El exponente tal como está escrito en sus bits, sin restarle el sesgo. */
  readonly guardado: number;
  /** Los bits de la fracción, sin el 1 que no se guarda. */
  readonly fraccion: bigint;
  /** El valor, sin signo, es `mantisa × 2^exponente`. No significa nada en el infinito ni en NaN. */
  readonly mantisa: bigint;
  readonly exponente: number;
}

/** Lo que se le suma al exponente para guardarlo sin signo. */
export const sesgoDe = ({ exponente }: FormatoFlotante): number => 2 ** (exponente - 1) - 1;
const signoDe = ({ exponente, fraccion }: FormatoFlotante) => 1n << BigInt(exponente + fraccion);
const infinitoDe = ({ exponente, fraccion }: FormatoFlotante) =>
  ((1n << BigInt(exponente)) - 1n) << BigInt(fraccion);

/** Más allá de estas potencias de diez, cualquier formato ha llegado al infinito o al cero. */
const FUERA_DE_ESCALA = 400;

/** El patrón de bits más cercano al número escrito. */
export function redondear({ negativo, cifras, escala }: Decimal, formato: FormatoFlotante): bigint {
  const signo = negativo ? signoDe(formato) : 0n;
  const infinito = infinitoDe(formato);
  const orden = cifras.toString().length + escala;
  if (cifras === 0n || orden < -FUERA_DE_ESCALA) return signo;
  if (orden > FUERA_DE_ESCALA) return signo | infinito;

  const numerador = cifras * 10n ** BigInt(Math.max(0, escala));
  const denominador = 10n ** BigInt(Math.max(0, -escala));
  const dividir = (exponente: number) => {
    const arriba = numerador << BigInt(Math.max(0, -exponente));
    const abajo = denominador << BigInt(Math.max(0, exponente));
    return { cociente: arriba / abajo, resto: arriba % abajo, abajo };
  };
  const { fraccion } = formato;
  const minimo = 1 - sesgoDe(formato) - fraccion;
  // Las longitudes en bits aciertan el exponente o se quedan una corta.
  const estimado = numerador.toString(2).length - denominador.toString(2).length - 1 - fraccion;
  let exponente = Math.max(minimo, estimado);
  let { cociente, resto, abajo } = dividir(exponente);
  if (cociente >> BigInt(fraccion + 1) > 0n) {
    exponente += 1;
    ({ cociente, resto, abajo } = dividir(exponente));
  }
  if (resto * 2n > abajo || (resto * 2n === abajo && cociente % 2n === 1n)) cociente += 1n;
  // El 1 que no se guarda cae sobre el exponente y le suma uno, y lo que se lleve el redondeo, también.
  const patron = (BigInt(exponente - minimo) << BigInt(fraccion)) + cociente;
  return signo | (patron < infinito ? patron : infinito);
}

export function decodificar(patron: bigint, formato: FormatoFlotante): Descompuesto {
  const infinito = infinitoDe(formato);
  const magnitud = patron & (signoDe(formato) - 1n);
  const guardado = Number(magnitud >> BigInt(formato.fraccion));
  const fraccion = magnitud % (1n << BigInt(formato.fraccion));
  return {
    clase:
      magnitud >= infinito
        ? magnitud === infinito
          ? 'infinito'
          : 'nan'
        : guardado > 0
          ? 'normal'
          : magnitud === 0n
            ? 'cero'
            : 'subnormal',
    negativo: patron !== magnitud,
    guardado,
    fraccion,
    mantisa: guardado > 0 ? fraccion + (1n << BigInt(formato.fraccion)) : fraccion,
    exponente: Math.max(1, guardado) - sesgoDe(formato) - formato.fraccion,
  };
}

/** `0,cifras × 10^coma`, sin ceros al final. */
interface Cifras {
  readonly cifras: string;
  readonly coma: number;
}

const sinCeros = (cifras: string) => cifras.replace(/0+$/u, '');

/** Todas las cifras decimales de `mantisa × 2^exponente`. Siempre se acaban, porque el 2 divide al 10. */
function cifrasDe(mantisa: bigint, exponente: number): Cifras {
  const entera = (mantisa << BigInt(Math.max(0, exponente))) * 5n ** BigInt(Math.max(0, -exponente));
  const todas = entera.toString();
  return { cifras: sinCeros(todas), coma: todas.length + Math.min(0, exponente) };
}

/** Como lo escribe JavaScript: con `e` solo lo muy grande y lo muy pequeño. */
function escribir({ cifras, coma }: Cifras, corte: '' | '…' = ''): string {
  const cortado = corte !== '' && coma > cifras.length;
  if (coma > 21 || coma < -5 || cortado) {
    const resto = cifras.slice(1);
    const orden = coma - 1;
    return `${cifras.slice(0, 1)}${resto === '' ? '' : `.${resto}`}${corte}e${orden < 0 ? '' : '+'}${orden}`;
  }
  if (coma <= 0) return `0.${'0'.repeat(-coma)}${cifras}${corte}`;
  const decimales = cifras.slice(coma);
  return `${cifras.slice(0, coma).padEnd(coma, '0')}${decimales === '' ? '' : `.${decimales}`}${corte}`;
}

/** El número con las cifras justas para volver al mismo patrón. Si hay empate entre dos, el que acaba en par. */
export function corto(patron: bigint, formato: FormatoFlotante): string {
  const { clase, negativo, mantisa, exponente } = decodificar(patron, formato);
  if (clase === 'nan') return 'NaN';
  const signo = negativo ? '-' : '';
  if (clase === 'infinito') return `${signo}Infinity`;
  if (clase === 'cero') return `${signo}0`;
  const { cifras, coma } = cifrasDe(mantisa, exponente);
  const magnitud = patron & (signoDe(formato) - 1n);
  for (let cuantas = 1; ; cuantas += 1) {
    const cabeza = BigInt(cifras.slice(0, cuantas));
    const cola = cifras.slice(cuantas);
    const sube = cola > '5' || (cola === '5' && cabeza % 2n === 1n);
    const redondeadas = sube ? cabeza + 1n : cabeza;
    const escala = coma - cuantas;
    if (redondear({ negativo: false, cifras: redondeadas, escala }, formato) === magnitud) {
      const escritas = redondeadas.toString();
      return signo + escribir({ cifras: sinCeros(escritas), coma: escala + escritas.length });
    }
  }
}

/** `mantisa × 2^exponente` con todas sus cifras. Si pasan de `maximo`, se corta y se añade «…». */
export function exacto(mantisa: bigint, exponente: number, maximo: number): string {
  if (mantisa === 0n) return '0';
  const { cifras, coma } = cifrasDe(mantisa, exponente);
  return cifras.length > maximo
    ? escribir({ cifras: cifras.slice(0, maximo), coma }, '…')
    : escribir({ cifras, coma });
}

/**
 * El siguiente (1) o el anterior (−1) de los números que tienen patrón, o `null` si no hay más. El −0 y el 0
 * ocupan el mismo sitio.
 */
export function vecino(patron: bigint, formato: FormatoFlotante, sentido: 1 | -1): bigint | null {
  const signo = signoDe(formato);
  const magnitud = patron & (signo - 1n);
  const infinito = infinitoDe(formato);
  const lugar = (patron === magnitud ? magnitud : -magnitud) + BigInt(sentido);
  if (magnitud > infinito || lugar > infinito || -lugar > infinito) return null;
  return lugar < 0n ? signo | -lugar : lugar;
}
