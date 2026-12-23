/** Lo que comparten los contrastes del laboratorio 1: huellas y con qué se ha compilado y ejecutado. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

/** Huella de una lista de registros: lo que se guarda y lo que vuelve a calcular la integración continua. */
export function huella(registros: Iterable<string>): string {
  const resumen = createHash('sha256');
  for (const linea of registros) resumen.update(`${linea}\n`);
  return resumen.digest('hex');
}

/** La primera línea de `<orden> --version`. */
export const version = (orden: string): string =>
  execFileSync(orden, ['--version'], { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';

export function procesador(): string {
  const linea = readFileSync('/proc/cpuinfo', 'utf8')
    .split('\n')
    .find((texto) => texto.startsWith('model name'));
  return linea?.split(':')[1]?.trim() ?? 'desconocido';
}
