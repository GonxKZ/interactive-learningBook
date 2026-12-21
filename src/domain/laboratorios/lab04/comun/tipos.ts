/**
 * Los tipos escalares de C y C++ en x86-64, con el tamaño y la alineación que les da el ABI de System V.
 * Todo lo demás (arrays, structs, uniones, clases) se calcula a partir de estos.
 */
import type { Cita } from '#dominio/compartido/identificadores.ts';

export interface Escalar {
  /** Como se escribe en C23 y en C++. */
  readonly nombre: string;
  readonly bytes: number;
  readonly alineacion: number;
  /** Bits que admite como campo de bits; 0 si no puede serlo. */
  readonly anchoMaximo: number;
  /** Bytes que guardan el valor, si no son todos: el resto es relleno del propio tipo. */
  readonly significativos?: number;
}

/**
 * Figura 3.1 del ABI, en LP64. Los anchos de los campos de bits son los de la figura 3.2; el ABI no
 * admite campos de bits de los tipos que no están allí.
 */
export const ESCALARES: readonly Escalar[] = [
  { nombre: 'bool', bytes: 1, alineacion: 1, anchoMaximo: 1 },
  { nombre: 'char', bytes: 1, alineacion: 1, anchoMaximo: 8 },
  { nombre: 'unsigned char', bytes: 1, alineacion: 1, anchoMaximo: 8 },
  { nombre: 'short', bytes: 2, alineacion: 2, anchoMaximo: 16 },
  { nombre: 'unsigned short', bytes: 2, alineacion: 2, anchoMaximo: 16 },
  { nombre: 'int', bytes: 4, alineacion: 4, anchoMaximo: 32 },
  { nombre: 'unsigned', bytes: 4, alineacion: 4, anchoMaximo: 32 },
  { nombre: 'long', bytes: 8, alineacion: 8, anchoMaximo: 64 },
  { nombre: 'unsigned long', bytes: 8, alineacion: 8, anchoMaximo: 64 },
  { nombre: 'long long', bytes: 8, alineacion: 8, anchoMaximo: 64 },
  { nombre: '__int128', bytes: 16, alineacion: 16, anchoMaximo: 0 },
  { nombre: '_Float16', bytes: 2, alineacion: 2, anchoMaximo: 0 },
  { nombre: 'float', bytes: 4, alineacion: 4, anchoMaximo: 0 },
  { nombre: 'double', bytes: 8, alineacion: 8, anchoMaximo: 0 },
  // «Although a long double requires 16 bytes of storage, only the first 10 bytes are significant.»
  { nombre: 'long double', bytes: 16, alineacion: 16, anchoMaximo: 0, significativos: 10 },
  { nombre: 'void *', bytes: 8, alineacion: 8, anchoMaximo: 0 },
];

export const FUENTE_DE_LOS_ESCALARES: Cita = {
  recurso: 'system-v-2025-amd64-psabi',
  lugar: '§3.1.2, figuras 3.1 y 3.2',
};

/** El escalar que se llama así, o `null` si no lo es. */
export function escalar(nombre: string): Escalar | null {
  return ESCALARES.find((uno) => uno.nombre === nombre) ?? null;
}
