/**
 * Pregunta a la JVM a dónde va la llamada de un bucle y qué dos interfaces le deja preparadas, y lo guarda en
 * `reparto.json`. La CI lo compara con la mesa sin necesidad de tener Java.
 *
 *     node pruebas/lab06/llamar-sin-saber-a-quien/medir-reparto.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const carpeta = mkdtempSync(join(tmpdir(), 'lab06-reparto-'));
const correr = (orden: string, ...argumentos: readonly string[]): string =>
  execFileSync('nice', ['-n', '10', orden, ...argumentos], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
const programa = fileURLToPath(new URL('programas/Reparto.java', import.meta.url));

correr('javac', '-nowarn', '-XDignore.symbol.file', '-d', carpeta, programa);
const salida = correr(
  'java',
  '-Xmx1g',
  '-XX:CompileCommand=quiet',
  '-XX:CompileCommand=dontinline,Reparto::sumar',
  '-XX:CompileCommand=dontinline,Reparto::restar',
  '-cp',
  carpeta,
  'Reparto',
);
rmSync(carpeta, { recursive: true });
writeFileSync(new URL('reparto.json', import.meta.url), salida);
process.stdout.write(salida);
