/** De caracteres a bytes y de bytes a caracteres, en UTF-8 y en Latin-1. */
import { escribirMarcado } from '#dominio/texto/marcado.ts';

export interface Caracter {
  readonly texto: string;
  /** Lugar de su primer byte. */
  readonly desde: number;
  readonly cuantos: number;
}

export interface Descodificado {
  readonly caracteres: readonly Caracter[];
  /** Dónde empieza lo primero que no es un carácter, y por qué. Desde ahí ya no se lee nada. */
  readonly error: { readonly lugar: number; readonly motivo: string } | null;
}

const CONTINUACION = 0x80;
const SUSTITUTO = 0xfffd;
const esSustituto = (punto: number): boolean => punto >= 0xd800 && punto <= 0xdfff;
const esDeContinuacion = (byte: number | undefined): byte is number =>
  byte !== undefined && byte >= CONTINUACION && byte < 0xc0;

const cuantosBytes = (punto: number): number =>
  punto < 0x80 ? 1 : punto < 0x800 ? 2 : punto < 0x1_0000 ? 3 : 4;

function codificarPunto(punto: number): readonly number[] {
  const cuantos = cuantosBytes(punto);
  if (cuantos === 1) return [punto];
  const seguidos: number[] = [];
  let queda = punto;
  for (let i = 1; i < cuantos; i += 1) {
    seguidos.unshift(CONTINUACION + (queda % 64));
    queda = Math.floor(queda / 64);
  }
  // Tantos unos por la izquierda como bytes: c0, e0 o f0.
  return [256 - 2 ** (8 - cuantos) + queda, ...seguidos];
}

export function codificar(texto: string): readonly number[] {
  return Array.from(texto).flatMap((caracter) => {
    const punto = caracter.codePointAt(0) ?? SUSTITUTO;
    return codificarPunto(esSustituto(punto) ? SUSTITUTO : punto);
  });
}

const DEMASIADO_LARGA = 'daría una forma más larga de lo necesario';
const DEMASIADO_GRANDE = 'pasa de U+10FFFF, el último punto de código';

/** Cuántos bytes anuncia el primero, o por qué no puede ser el primero. */
function loQueAnuncia(byte: number): number | string {
  if (byte < CONTINUACION) return 1;
  if (byte < 0xc0) return 'es de continuación y no hay ningún carácter empezado';
  if (byte < 0xc2) return DEMASIADO_LARGA;
  if (byte < 0xe0) return 2;
  if (byte < 0xf0) return 3;
  if (byte < 0xf5) return 4;
  return byte < 0xf8 ? DEMASIADO_GRANDE : 'no empieza ningún carácter';
}

/** Por qué no vale un punto de código que ha salido de tantos bytes, o `null` si vale. */
function reparo(punto: number, cuantos: number): string | null {
  if (punto > 0x10_ffff) return DEMASIADO_GRANDE;
  if (cuantosBytes(punto) < cuantos) return DEMASIADO_LARGA;
  return esSustituto(punto) ? 'daría medio par sustituto, que no es un carácter' : null;
}

export function descodificar(bytes: readonly number[]): Descodificado {
  const caracteres: Caracter[] = [];
  let desde = 0;
  for (let primero = bytes[0]; primero !== undefined; primero = bytes[desde]) {
    const parar = (motivo: string): Descodificado => ({ caracteres, error: { lugar: desde, motivo } });
    const cuantos = loQueAnuncia(primero);
    if (typeof cuantos === 'string') return parar(cuantos);
    const seguidos = bytes.slice(desde + 1, desde + cuantos).filter(esDeContinuacion);
    if (seguidos.length < cuantos - 1) {
      return parar(`empieza un carácter de ${cuantos} bytes y le faltan bytes detrás`);
    }
    const suyos = cuantos === 1 ? primero : primero % 2 ** (7 - cuantos);
    const punto = seguidos.reduce((valor, byte) => valor * 64 + (byte % 64), suyos);
    const motivo = reparo(punto, cuantos);
    if (motivo !== null) return parar(motivo);
    caracteres.push({ texto: String.fromCodePoint(punto), desde, cuantos });
    desde += cuantos;
  }
  return { caracteres, error: null };
}

/** En Latin-1 cada byte es el punto de código que tiene su mismo número. */
export const deLatin1 = (bytes: readonly number[]): string => String.fromCodePoint(...bytes);

/** Los bytes de un texto en Latin-1, o `null` si tiene algo que Latin-1 no sabe escribir. */
export function enLatin1(texto: string): readonly number[] | null {
  const puntos = Array.from(texto, (caracter) => caracter.codePointAt(0) ?? SUSTITUTO);
  return puntos.every((punto) => punto <= 0xff) ? puntos : null;
}

export function puntoDe(caracter: string): string {
  const punto = caracter.codePointAt(0) ?? SUSTITUTO;
  return `U+${punto.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Los códigos de control, por su número: en Latin-1 hay 65 bytes que no tienen dibujo. */
const conControles = (texto: string): string =>
  texto.replace(/\p{Cc}/gu, (control) => `‹${(control.codePointAt(0) ?? 0).toString(16).padStart(2, '0')}›`);

/** Un texto listo para enseñarse, con los signos que el libro leería como marcas protegidos. */
export const visible = (texto: string): string =>
  escribirMarcado([{ clase: 'texto', texto: conControles(texto) }]);

/** Un carácter solo en su casilla: el espacio se ve, y un acento suelto se apoya en un círculo. */
export function unaLetra(texto: string): string {
  if (texto === ' ') return '␣';
  return /^\p{M}/u.test(texto) ? `◌${texto}` : conControles(texto);
}
