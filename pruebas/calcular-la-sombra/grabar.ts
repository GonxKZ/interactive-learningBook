/**
 * Compila el sondeo con GCC y con Clang, comprueba que los dos contestan lo mismo y guarda la respuesta.
 *
 *     node pruebas/calcular-la-sombra/grabar.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARCHIVO } from './observado.ts';

const FUENTE = fileURLToPath(new URL('sondeo.c', import.meta.url));
const OPCIONES = ['-std=c23', '-O0', '-w', '-fsanitize=address'];

const carpeta = mkdtempSync(join(tmpdir(), 'estratos-sombra-'));
const preguntar = (compilador: string): string => {
  const programa = join(carpeta, compilador);
  execFileSync(compilador, [...OPCIONES, FUENTE, '-o', programa]);
  return execFileSync(programa, {
    encoding: 'utf8',
    env: { ASAN_OPTIONS: 'symbolize=0:detect_leaks=0' },
    stdio: ['ignore', 'pipe', 'ignore'],
  });
};
const version = (compilador: string): string =>
  execFileSync(compilador, ['--version'], { encoding: 'utf8' }).split('\n')[0] ?? compilador;

try {
  const respuesta = preguntar('gcc');
  if (preguntar('clang') !== respuesta) throw new Error('GCC y Clang no contestan lo mismo');
  writeFileSync(ARCHIVO, `# ${version('gcc')}\n# ${version('clang')}\n${respuesta}`);
  process.stdout.write(`Guardadas ${String(respuesta.trimEnd().split('\n').length)} respuestas.\n`);
} finally {
  rmSync(carpeta, { recursive: true });
}
