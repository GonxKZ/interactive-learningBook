/**
 * La memoria de datos: palabras de 32 bits a partir de `DIRECCION_DE_LOS_DATOS`, con los bytes de cada
 * palabra de menor a mayor peso, como en RISC-V (riscv-2026-isa-spec, apartado 2.1.6, pág. 37).
 *
 * Se guarda en páginas de 64 palabras. Escribir copia solo la página que cambia, así que dos estados
 * seguidos comparten casi toda la memoria. Un acceso que no está alineado a su tamaño se considera un
 * fallo: la norma deja a cada máquina elegir si lo resuelve o lo detiene, y aquí se detiene.
 */

/** Donde empieza la memoria de datos, justo detrás de los 4 KiB de la de instrucciones. */
export const DIRECCION_DE_LOS_DATOS = 0x2000;

/** El tamaño mayor que admite la memoria de datos: 1 MiB. */
export const MAXIMO_DE_BYTES = 2 ** 20;

const PALABRAS_POR_PAGINA = 64;

export type Ancho = 1 | 2 | 4;

export interface Memoria {
  readonly bytes: number;
  readonly paginas: readonly (readonly number[])[];
}

/** Por qué no se puede hacer un acceso: no está alineado a su tamaño o cae fuera de la memoria. */
export type FalloDeAcceso = 'desalineado' | 'fuera';

export function crearMemoria(bytes: number, palabras: readonly number[] = []): Memoria {
  const total = Math.min(Math.max(Math.ceil(bytes / 4), 0), MAXIMO_DE_BYTES / 4);
  const paginas: number[][] = [];
  for (let inicio = 0; inicio < total; inicio += PALABRAS_POR_PAGINA) {
    const pagina: number[] = [];
    for (let indice = inicio; indice < Math.min(inicio + PALABRAS_POR_PAGINA, total); indice += 1) {
      pagina.push((palabras[indice] ?? 0) | 0);
    }
    paginas.push(pagina);
  }
  return { bytes: total * 4, paginas };
}

export function falloDeAcceso(memoria: Memoria, direccion: number, ancho: Ancho): FalloDeAcceso | null {
  if (direccion % ancho !== 0) return 'desalineado';
  const desplazamiento = direccion - DIRECCION_DE_LOS_DATOS;
  return desplazamiento < 0 || desplazamiento + ancho > memoria.bytes ? 'fuera' : null;
}

const indiceDe = (direccion: number): number => (direccion - DIRECCION_DE_LOS_DATOS) >>> 2;

/** La dirección de la palabra a la que pertenece un byte. */
export const palabraDe = (direccion: number): number => (direccion & ~3) >>> 0;

const PALABRAS_AL_EMPEZAR = 8;
const PALABRAS_VISIBLES = 16;

/** Las palabras que se enseñan antes de empezar: las primeras que tienen datos. */
export const primerasPalabras = ({ bytes }: Memoria, datos: readonly number[] = []): readonly number[] =>
  Array.from(
    { length: Math.min(datos.length, PALABRAS_AL_EMPEZAR, bytes / 4) },
    (_, indice) => DIRECCION_DE_LOS_DATOS + 4 * indice,
  );

/** Añade a las palabras que se enseñan la que se acaba de tocar, mientras quede sitio. */
export function recordarPalabra(palabras: readonly number[], direccion: number): readonly number[] {
  const palabra = palabraDe(direccion);
  if (palabras.includes(palabra) || palabras.length >= PALABRAS_VISIBLES) return palabras;
  return [...palabras, palabra].toSorted((a, b) => a - b);
}

/** La palabra entera en la que cae `direccion`, con signo. */
export function palabraEn(memoria: Memoria, direccion: number): number {
  const indice = indiceDe(direccion);
  return memoria.paginas[Math.floor(indice / PALABRAS_POR_PAGINA)]?.[indice % PALABRAS_POR_PAGINA] ?? 0;
}

const mascara = (ancho: Ancho): number => (ancho === 4 ? -1 : (1 << (8 * ancho)) - 1);

/** Lee `ancho` bytes alineados. Con `conSigno`, extiende el bit de más peso; si no, rellena con ceros. */
export function leer(memoria: Memoria, direccion: number, ancho: Ancho, conSigno: boolean): number {
  const desplazamiento = 8 * (direccion % 4);
  const valor = (palabraEn(memoria, direccion) >>> desplazamiento) & mascara(ancho);
  const sobrante = 32 - 8 * ancho;
  return conSigno ? (valor << sobrante) >> sobrante : valor;
}

/** Escribe los `ancho` bytes de menos peso de `valor` en una dirección alineada que exista. */
export function escribir(memoria: Memoria, direccion: number, ancho: Ancho, valor: number): Memoria {
  const indice = indiceDe(direccion);
  const numeroDePagina = Math.floor(indice / PALABRAS_POR_PAGINA);
  const desplazamiento = 8 * (direccion % 4);
  const mascaraEnSitio = mascara(ancho) << desplazamiento;
  const anterior = palabraEn(memoria, direccion);
  const nueva = (anterior & ~mascaraEnSitio) | ((valor << desplazamiento) & mascaraEnSitio);
  const paginas = memoria.paginas.map((pagina, numero) =>
    numero === numeroDePagina
      ? pagina.map((palabra, posicion) => (posicion === indice % PALABRAS_POR_PAGINA ? nueva : palabra))
      : pagina,
  );
  return { bytes: memoria.bytes, paginas };
}
