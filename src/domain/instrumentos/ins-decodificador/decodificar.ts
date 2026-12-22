import { decodificarAarch64 } from './aarch64.ts';
import { decodificarRiscv } from './riscv.ts';
import type { Isa, Lectura } from './tipos.ts';
import { decodificarX86 } from './x86.ts';

const LECTORES: Readonly<Record<Isa, (bytes: readonly number[], direccion: bigint) => Lectura>> = {
  'x86-64': decodificarX86,
  aarch64: decodificarAarch64,
  riscv64: decodificarRiscv,
};

/** Lee la primera instrucción que haya en unos bytes, como si estuvieran en esa dirección. */
export const decodificar = (isa: Isa, bytes: readonly number[], direccion: bigint): Lectura =>
  LECTORES[isa](bytes, direccion);
