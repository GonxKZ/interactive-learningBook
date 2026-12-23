/**
 * Compila `turnos.c`, lo ejecuta en esta máquina y guarda lo que ha contado en `resultados.json`.
 *
 * Uso:
 *   node pruebas/lab02/coherencia/turnos/generar.ts [sumas por hilo]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const cuenta = z.int().nonnegative();

/** Lo que cuenta una ejecución del programa. */
export const ejecucion = z.object({
  sumas: cuenta,
  /** Veces que la línea ha pasado al otro núcleo. */
  cambios: cuenta,
  /** Rachas de una suma, de dos, de tres, de cuatro y de cinco o más. */
  rachas: z.array(cuenta),
  /** Las primeras rachas, por orden. */
  muestra: z.array(cuenta),
});

/** Parejas de núcleos físicos distintos: dos hilos de un mismo núcleo comparten la caché, y la línea no viaja. */
const PAREJAS = [
  [3, 5],
  [2, 4],
  [1, 6],
] as const;
const REPETICIONES = 5;

const procesador = (): string =>
  /^model name\s*: (.+)$/mu.exec(readFileSync('/proc/cpuinfo', 'utf8'))?.[1]?.trim() ?? 'desconocido';

const comparten = (cpu: number): string =>
  readFileSync(`/sys/devices/system/cpu/cpu${cpu}/topology/thread_siblings_list`, 'utf8').trim();

function principal(): void {
  const carpeta = dirname(fileURLToPath(import.meta.url));
  const sumasPorHilo = Number(process.argv[2] ?? 2_000_000);
  const temporal = mkdtempSync(join(tmpdir(), 'estratos-turnos-'));
  try {
    const binario = join(temporal, 'turnos');
    execFileSync('gcc', ['-std=c23', '-O2', '-pthread', join(carpeta, 'turnos.c'), '-o', binario]);
    const ejecutar = (modo: 'juntos' | 'separados', [uno, otro]: readonly [number, number]) => {
      if (comparten(uno) === comparten(otro)) throw new Error(`${uno} y ${otro} son el mismo núcleo`);
      const salida = execFileSync(binario, [String(uno), String(otro), String(sumasPorHilo), modo], {
        encoding: 'utf8',
      });
      return ejecucion.parse(JSON.parse(salida));
    };
    const varias = (modo: 'juntos' | 'separados') =>
      PAREJAS.flatMap((nucleos) =>
        Array.from({ length: REPETICIONES }, () => ({ nucleos, ...ejecutar(modo, nucleos) })),
      );
    const resultado = {
      procesador: procesador(),
      compilador: execFileSync('gcc', ['--version'], { encoding: 'utf8' }).split('\n')[0],
      sumasPorHilo,
      juntos: varias('juntos'),
      separados: varias('separados'),
    };
    writeFileSync(join(carpeta, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`, 'utf8');
    for (const { nucleos, sumas, cambios, rachas } of resultado.juntos) {
      process.stdout.write(
        `${nucleos.join(' y ')}: ${sumas} sumas, ${cambios} cambios, rachas ${rachas.join(' ')}\n`,
      );
    }
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
