/**
 * Siete lenguajes y lo que hace cada uno con el tipo de una pila. Lo de seis de ellos está comparado con sus
 * compiladores en `pruebas/tabla-de-genericos`; lo de C# sale del artículo de quienes hicieron los genéricos de .NET.
 */

export const LENGUAJES = ['c', 'cpp', 'rust', 'csharp', 'java', 'typescript', 'python'] as const;
export type Lenguaje = (typeof LENGUAJES)[number];

export const TIPOS = ['entero', 'decimal', 'texto', 'persona'] as const;
export type Tipo = (typeof TIPOS)[number];

/** Cuánto se comprueba lo que hay dentro de la pila antes de que nadie la use. */
export type Mirada = 'nada' | 'a-medias' | 'todo';

/** Para cuántos tipos sirve la misma función. */
type Reparto = 'uno' | 'los-de-clase' | 'cualquiera';

/** Dónde acaba el tipo cuando el programa está en marcha. */
export type Rastro = 'en-el-codigo' | 'en-la-pila' | 'en-una-nota' | 'en-ningun-sitio';

/** Qué le pasa a un texto que se mete en una pila de números. */
export type Aduana = 'no-pasa' | 'pasa-con-aviso' | 'pasa';

interface Datos {
  readonly nombre: string;
  readonly tipos: Readonly<Record<Tipo, string>>;
  readonly mirada: Mirada;
  readonly reparto: Reparto;
  /** Lo que pone donde iba el tipo, si la función no es de uno solo. */
  readonly enSuLugar: string | null;
  readonly rastro: Rastro;
  readonly aduana: Aduana;
}

export const DE: Readonly<Record<Lenguaje, Datos>> = {
  c: {
    nombre: 'C',
    tipos: { entero: 'int', decimal: 'double', texto: 'char*', persona: 'Persona' },
    mirada: 'nada',
    reparto: 'uno',
    enSuLugar: null,
    rastro: 'en-el-codigo',
    aduana: 'no-pasa',
  },
  cpp: {
    nombre: 'C++',
    tipos: { entero: 'int', decimal: 'double', texto: 'string', persona: 'Persona' },
    mirada: 'a-medias',
    reparto: 'uno',
    enSuLugar: null,
    rastro: 'en-el-codigo',
    aduana: 'no-pasa',
  },
  rust: {
    nombre: 'Rust',
    tipos: { entero: 'i32', decimal: 'f64', texto: 'String', persona: 'Persona' },
    mirada: 'todo',
    reparto: 'uno',
    enSuLugar: null,
    rastro: 'en-el-codigo',
    aduana: 'no-pasa',
  },
  csharp: {
    nombre: 'C#',
    tipos: { entero: 'int', decimal: 'double', texto: 'string', persona: 'Persona' },
    mirada: 'todo',
    reparto: 'los-de-clase',
    enSuLugar: 'clase',
    rastro: 'en-la-pila',
    aduana: 'no-pasa',
  },
  java: {
    nombre: 'Java',
    tipos: { entero: 'Integer', decimal: 'Double', texto: 'String', persona: 'Persona' },
    mirada: 'todo',
    reparto: 'cualquiera',
    enSuLugar: 'Object',
    rastro: 'en-ningun-sitio',
    aduana: 'no-pasa',
  },
  typescript: {
    nombre: 'TypeScript',
    tipos: { entero: 'number', decimal: 'number', texto: 'string', persona: 'Persona' },
    mirada: 'todo',
    reparto: 'cualquiera',
    enSuLugar: null,
    rastro: 'en-ningun-sitio',
    aduana: 'pasa-con-aviso',
  },
  python: {
    nombre: 'Python',
    tipos: { entero: 'int', decimal: 'float', texto: 'str', persona: 'Persona' },
    mirada: 'nada',
    reparto: 'cualquiera',
    enSuLugar: 'T',
    rastro: 'en-una-nota',
    aduana: 'pasa',
  },
};

export type Pareja = readonly [Tipo, Tipo];

const esDeClase = (tipo: Tipo): boolean => tipo === 'texto' || tipo === 'persona';
export const esNumero = (tipo: Tipo): boolean => !esDeClase(tipo);

/** Una función por cada tipo distinto, una para todas las clases, o una para todo. */
export function funcionesPara(lenguaje: Lenguaje, [primero, segundo]: Pareja): 1 | 2 {
  const { reparto, tipos } = DE[lenguaje];
  if (tipos[primero] === tipos[segundo] || reparto === 'cualquiera') return 1;
  return reparto === 'los-de-clase' && esDeClase(primero) && esDeClase(segundo) ? 1 : 2;
}

/** Si la función que se hace para ese tipo es solo suya, y lo lleva escrito. */
export function llevaElTipo(lenguaje: Lenguaje, tipo: Tipo): boolean {
  const { reparto } = DE[lenguaje];
  return reparto === 'uno' || (reparto === 'los-de-clase' && !esDeClase(tipo));
}

/** El tipo de la pareja que es de clase, si el otro es un número. */
export function laDeClase([primero, segundo]: Pareja): Tipo | null {
  if (esDeClase(primero) === esDeClase(segundo)) return null;
  return esDeClase(primero) ? primero : segundo;
}

export const cuales = (cumple: (datos: Datos) => boolean): readonly Lenguaje[] =>
  LENGUAJES.filter((lenguaje) => cumple(DE[lenguaje]));

/** «C», «C y Rust», «C, C++ y Rust». */
export function nombrar(lenguajes: readonly Lenguaje[]): string {
  const nombres = lenguajes.map((lenguaje) => DE[lenguaje].nombre);
  const ultimo = nombres.at(-1) ?? '';
  if (nombres.length < 2) return ultimo;
  return `${nombres.slice(0, -1).join(', ')} y ${ultimo}`;
}
