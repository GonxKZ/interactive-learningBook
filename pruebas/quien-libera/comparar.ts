/**
 * Compara el instrumento de quién libera con AddressSanitizer y LeakSanitizer, y guarda lo que han dicho.
 *
 *   node pruebas/quien-libera/comparar.ts
 *
 * `comparacion.prueba.ts` vuelve a ejecutar el motor y exige que siga de acuerdo con lo guardado, sin
 * necesidad de compilador. En `evidencias/comparacion.jsonl`, detrás de la versión, hay una línea por escena y
 * camino con lo que dio cada colocación, en orden.
 */
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cuantasColocaciones, enUnProgramaDeC, programas, trozosPorTamano } from './casos.ts';
import type { Programa } from './casos.ts';

const OPCIONES = ['-std=c23', '-g', '-O0', '-fsanitize=address'];

function lanzar(orden: string, argumentos: readonly string[]): { estado: number | null; errores: string } {
  const { status, stderr, error } = spawnSync(orden, argumentos, { encoding: 'utf8' });
  if (error !== undefined) throw error;
  return { estado: status, errores: stderr };
}

/** Lo que dicen los detectores, con las mismas palabras que usa el motor. */
function traducir(errores: string, estado: number | null, programa: Programa): string {
  if (errores.includes('attempting double-free')) return 'doble';
  if (errores.includes('heap-use-after-free')) return 'uso';
  const nombres = trozosPorTamano(programa.configuracion);
  const perdidos = [...errores.matchAll(/leak of (\d+) byte/gu)].map(([, bytes]) => {
    const nombre = nombres.get(Number(bytes));
    if (nombre === undefined) throw new Error(`Se han perdido ${bytes ?? '?'} bytes que no son de nadie`);
    return nombre;
  });
  if (perdidos.length > 0) return `pierde ${perdidos.toSorted().join(' ')}`;
  if (errores !== '' || estado === null) throw new Error(`No se entiende la salida: ${errores}`);
  return 'limpio';
}

const carpeta = await mkdtemp(join(tmpdir(), 'quien-libera-'));
try {
  const lineas: unknown[] = [
    {
      gcc: spawnSync('gcc', ['--version'], { encoding: 'utf8' }).stdout.split('\n')[0],
      orden: OPCIONES.join(' '),
    },
  ];
  for (const programa of programas) {
    const { escena, falla } = programa;
    const fuente = join(carpeta, `${escena}.c`);
    const ejecutable = join(carpeta, escena);
    await writeFile(fuente, enUnProgramaDeC(programa));
    const { estado, errores } = lanzar('gcc', [...OPCIONES, '-Wall', '-Wextra', '-o', ejecutable, fuente]);
    if (estado !== 0) throw new Error(errores);
    const segunElDetector = Array.from({ length: cuantasColocaciones(programa) }, (_, colocacion) => {
      const resultado = lanzar(ejecutable, [String(colocacion), falla ? '1' : '0']);
      return traducir(resultado.errores, resultado.estado, programa);
    });
    lineas.push({ escena, falla, segunElDetector });
  }
  await writeFile(
    join(import.meta.dirname, 'evidencias', 'comparacion.jsonl'),
    `${lineas.map((linea) => JSON.stringify(linea)).join('\n')}\n`,
  );
  process.stdout.write(`${programas.length} programas con todas sus colocaciones\n`);
} finally {
  await rm(carpeta, { recursive: true, force: true });
}
