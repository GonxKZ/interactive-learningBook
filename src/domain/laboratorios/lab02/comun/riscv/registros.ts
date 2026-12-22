/**
 * Los dos bancos de registros de RISC-V y sus nombres: `x0`…`x31` para los enteros, `f0`…`f31` para
 * los de coma flotante, y el nombre que les pone el convenio de llamada (`a0`, `sp`, `fa0`).
 *
 * Fuente: riscv-2026-isa-spec, capítulo 2 (los 32 registros enteros) y capítulo 6 (los 32 de coma
 * flotante); los nombres del convenio, berkeley-2026-cs61c-riscv-card.
 */

/** `x` es el banco de los enteros; `f`, el de coma flotante. */
export type Banco = 'x' | 'f';

const ENTEROS = [
  'zero',
  'ra',
  'sp',
  'gp',
  'tp',
  't0',
  't1',
  't2',
  's0',
  's1',
  'a0',
  'a1',
  'a2',
  'a3',
  'a4',
  'a5',
  'a6',
  'a7',
  's2',
  's3',
  's4',
  's5',
  's6',
  's7',
  's8',
  's9',
  's10',
  's11',
  't3',
  't4',
  't5',
  't6',
] as const;

const FLOTANTES = [
  'ft0',
  'ft1',
  'ft2',
  'ft3',
  'ft4',
  'ft5',
  'ft6',
  'ft7',
  'fs0',
  'fs1',
  'fa0',
  'fa1',
  'fa2',
  'fa3',
  'fa4',
  'fa5',
  'fa6',
  'fa7',
  'fs2',
  'fs3',
  'fs4',
  'fs5',
  'fs6',
  'fs7',
  'fs8',
  'fs9',
  'fs10',
  'fs11',
  'ft8',
  'ft9',
  'ft10',
  'ft11',
] as const;

const NOMBRES: Readonly<Record<Banco, readonly string[]>> = { x: ENTEROS, f: FLOTANTES };

/** El número de un registro por cualquiera de sus nombres; `null` si no es de ese banco. */
export function registroDe(banco: Banco, nombre: string): number | null {
  const minusculas = nombre.toLowerCase();
  if (banco === 'x' && minusculas === 'fp') return 8;
  const porNumero = new RegExp(`^${banco}(0|[1-9][0-9]?)$`, 'u').exec(minusculas);
  if (porNumero !== null) {
    const numero = Number(porNumero[1]);
    return numero < 32 ? numero : null;
  }
  const indice = NOMBRES[banco].indexOf(minusculas);
  return indice === -1 ? null : indice;
}

/** El nombre del convenio de llamada del registro `numero` (de 0 a 31). */
export function nombreDe(banco: Banco, numero: number): string {
  return NOMBRES[banco][numero] ?? `${banco}${String(numero)}`;
}
