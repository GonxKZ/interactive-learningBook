/** Los casos del contraste de la mesa `texto`, y lo que dice el motor de cada uno. */
import {
  codificar,
  leerTodo,
  type Codificacion,
  type Leido,
  type Lectura,
  type Motivo,
} from '#dominio/laboratorios/lab01/texto/codigos.ts';
import { crearSorteo } from '../comun/sorteo.ts';

const enHex = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');

/* Escribir ---------------------------------------------------------------------------------------- */

const TODAS: readonly Codificacion[] = ['utf-8', 'utf-16-le', 'latin-1'];
export const PUNTOS = 0x11_0000;

/** Los bytes de un punto en las tres codificaciones, o «-» donde no se puede escribir. */
export const escritoEnElMotor = (punto: number): string =>
  TODAS.map((codificacion) => {
    const bytes = codificar(punto, codificacion);
    return bytes === null ? '-' : enHex(bytes);
  }).join(' ');

export function* todosLosPuntos(): Generator<number> {
  for (let punto = 0; punto < PUNTOS; punto += 1) yield punto;
}

/* Leer -------------------------------------------------------------------------------------------- */

export interface Caso {
  readonly codificacion: 'utf-8' | 'utf-16-le';
  readonly bytes: readonly number[];
}

export const entradaDeLectura = ({ codificacion, bytes }: Caso): string =>
  `${codificacion} ${enHex(bytes)}`.trimEnd();
export const soloBytes = ({ bytes }: Caso): string => enHex(bytes);

/** El segundo byte decide casi todo: se prueban todos detrás de cada primero, con seis terceros distintos. */
const TERCEROS = [0x00, 0x7f, 0x80, 0xbf, 0xc0, 0xff];

function* sistematicos(): Generator<Caso> {
  for (let a = 0; a < 256; a += 1) {
    yield { codificacion: 'utf-8', bytes: [a] };
    for (let b = 0; b < 256; b += 1) {
      yield { codificacion: 'utf-8', bytes: [a, b] };
      if (a >= 0xe0) for (const c of TERCEROS) yield { codificacion: 'utf-8', bytes: [a, b, c, 0x80] };
      yield { codificacion: 'utf-16-le', bytes: [a, b, b, a] };
      yield { codificacion: 'utf-16-le', bytes: [0x3d, 0xd8, a, b] };
    }
  }
}

/** Letras de verdad, escritas y después estropeadas: un byte cambiado, uno quitado o el final cortado. */
export function* alAzar(semilla: bigint, cuantos: number): Generator<Caso> {
  const sorteo = crearSorteo(semilla);
  const hasta = (tope: number): number => Number(sorteo() % BigInt(tope));
  const TOPES = [0x80, 0x800, 0x1_0000, PUNTOS];
  for (let i = 0; i < cuantos; i += 1) {
    const codificacion = hasta(3) === 0 ? 'utf-16-le' : 'utf-8';
    let bytes: readonly number[] = Array.from({ length: 1 + hasta(6) }, () =>
      hasta(8) === 0
        ? [hasta(256)]
        : (codificar(hasta(TOPES[hasta(TOPES.length)] ?? PUNTOS), codificacion) ?? [hasta(256)]),
    ).flat();
    const donde = hasta(bytes.length);
    switch (hasta(4)) {
      case 0:
        bytes = bytes.with(donde, hasta(256));
        break;
      case 1:
        bytes = bytes.toSpliced(donde, 1);
        break;
      case 2:
        bytes = bytes.slice(0, donde);
        break;
      default:
        break;
    }
    yield { codificacion, bytes };
  }
}

export function* lecturas(semilla: bigint, cuantas: number): Generator<Caso> {
  yield* sistematicos();
  yield* alAzar(semilla, cuantas);
}

/** La razón que da CPython para cada motivo del motor, que distingue más. */
const RAZONES: Readonly<Record<Motivo, string>> = {
  'continuacion-suelta': 'p',
  'primero-imposible': 'p',
  'falta-continuacion': 's',
  sobrelarga: 's',
  sustituto: 's',
  'fuera-de-rango': 's',
  cortada: 'f',
  'sustituto-suelto': 'u',
  'mas-alla-del-final': '',
};

const contar = ({ punto, motivo, desde, hasta }: Leido): string =>
  punto === null ? `!${desde}-${hasta}${motivo === null ? '' : RAZONES[motivo]}` : punto.toString(16);

export const leidoEnElMotor = ({ codificacion, bytes }: Caso, lectura: Lectura = 'comprobando'): string =>
  leerTodo(bytes, codificacion, lectura).map(contar).join(' ');
