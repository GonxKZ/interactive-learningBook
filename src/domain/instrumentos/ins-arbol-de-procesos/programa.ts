/**
 * Los programas que se pueden ejecutar, reducidos a lo que le piden al núcleo: qué leen, qué escriben y
 * cuándo acaban. Cada uno trabaja por líneas y calcula de verdad su resultado.
 */

/** En qué anda un programa cuando no le queda nada por escribir. */
type Fase = 'abrir' | 'listar' | 'leer' | 'sin-fin' | 'final';

export interface Programa {
  readonly palabras: readonly string[];
  readonly fase: Fase;
  /** El archivo que abre él mismo, si se lo han dado como argumento. */
  readonly archivo: string | null;
  readonly entrada: number;
  readonly leidas: readonly string[];
  readonly porEscribir: readonly string[];
  readonly codigo: number;
}

export type PeticionDePrograma =
  | { readonly tipo: 'open'; readonly archivo: string; readonly para: 'leer' }
  | { readonly tipo: 'readdir' }
  | { readonly tipo: 'read'; readonly fd: number }
  | { readonly tipo: 'write'; readonly fd: number; readonly lineas: readonly string[] }
  | { readonly tipo: 'exit'; readonly codigo: number };

const LECTORES = ['cat', 'grep', 'head', 'sort', 'uniq', 'wc'];
export const PROGRAMAS: readonly string[] = [...LECTORES, 'echo', 'false', 'ls', 'true', 'yes'].sort();

function faseInicial(nombre: string, archivo: string | null): Fase {
  if (nombre === 'ls') return 'listar';
  if (nombre === 'yes') return 'sin-fin';
  if (!LECTORES.includes(nombre)) return 'final';
  return archivo === null ? 'leer' : 'abrir';
}

/** El programa recién cargado, o `null` si no hay ninguno que se llame así. */
export function cargar(palabras: readonly string[]): Programa | null {
  const [nombre = '', ...argumentos] = palabras;
  if (!PROGRAMAS.includes(nombre)) return null;
  const sueltos = argumentos.filter((argumento) => !argumento.startsWith('-'));
  const archivo = LECTORES.includes(nombre) ? (sueltos[nombre === 'grep' ? 1 : 0] ?? null) : null;
  return {
    palabras,
    fase: faseInicial(nombre, archivo),
    archivo,
    entrada: 0,
    leidas: [],
    porEscribir: nombre === 'echo' ? [argumentos.join(' ')] : [],
    codigo: nombre === 'false' ? 1 : 0,
  };
}

export function pedir(programa: Programa): PeticionDePrograma {
  if (programa.porEscribir.length > 0) return { tipo: 'write', fd: 1, lineas: programa.porEscribir };
  switch (programa.fase) {
    case 'abrir':
      return { tipo: 'open', archivo: programa.archivo ?? '', para: 'leer' };
    case 'listar':
      return { tipo: 'readdir' };
    case 'leer':
      return { tipo: 'read', fd: programa.entrada };
    case 'sin-fin':
      return { tipo: 'write', fd: 1, lineas: ['y', 'y'] };
    case 'final':
      return { tipo: 'exit', codigo: programa.codigo };
  }
}

const acabarCon = (programa: Programa, porEscribir: readonly string[]): Programa => ({
  ...programa,
  leidas: [],
  porEscribir,
  fase: 'final',
});

export const alAbrir = (programa: Programa, fd: number | null): Programa =>
  fd === null ? { ...programa, fase: 'final', codigo: 1 } : { ...programa, fase: 'leer', entrada: fd };

export const alListar = (programa: Programa, nombres: readonly string[]): Programa =>
  acabarCon(programa, nombres);

/** Lo que queda por escribir después de que hayan salido las primeras `cuantas` líneas. */
export const alEscribir = (programa: Programa, cuantas: number): Programa => ({
  ...programa,
  porEscribir: programa.porEscribir.slice(cuantas),
});

/** Las líneas que pide `head`: las de `-2`, o diez si no se le dice nada. */
const cuantasQuiere = (programa: Programa): number =>
  Number(/^-(\d+)$/u.exec(programa.palabras[1] ?? '')?.[1] ?? 10);

/** Llegan unas líneas, o `null` si ya no va a llegar ninguna más. */
export function alLeer(programa: Programa, lineas: readonly string[] | null): Programa {
  const nombre = programa.palabras[0] ?? '';
  const leidas = [...programa.leidas, ...(lineas ?? [])];
  switch (nombre) {
    case 'cat':
      return lineas === null ? acabarCon(programa, []) : { ...programa, porEscribir: lineas };
    case 'grep': {
      const busca = programa.palabras[1] ?? '';
      if (lineas === null) return acabarCon(programa, []);
      return { ...programa, porEscribir: lineas.filter((linea) => linea.includes(busca)) };
    }
    case 'head': {
      const quiere = cuantasQuiere(programa);
      if (lineas === null || leidas.length >= quiere) return acabarCon(programa, leidas.slice(0, quiere));
      return { ...programa, leidas };
    }
    default:
      if (lineas !== null) return { ...programa, leidas };
      if (nombre === 'wc') return acabarCon(programa, [String(leidas.length)]);
      if (nombre === 'sort') return acabarCon(programa, [...leidas].sort());
      return acabarCon(
        programa,
        leidas.filter((linea, posicion) => linea !== leidas[posicion - 1]),
      );
  }
}
