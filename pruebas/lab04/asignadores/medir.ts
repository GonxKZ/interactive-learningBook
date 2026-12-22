/**
 * Contrasta el modelo de glibc de la mesa `asignadores` con el `malloc` de esta máquina: las mismas
 * operaciones en los dos, y después de cada una se comparan la posición del bloque, los bytes que se
 * pueden usar, hasta dónde llega el montón y cuántas de sus páginas están en memoria física.
 *
 * Uso: node pruebas/lab04/asignadores/medir.ts [historias]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escribirHistoria, generarHistoria, predecir } from './historias.ts';

const SEMILLA = 4425;
const HISTORIAS = Number(process.argv[2] ?? 20_000);
const OPERACIONES = 200;
/** Las primeras se guardan enteras, para que la integración continua las repita sin compilar nada. */
const GUARDADAS = 30;

const primeraLinea = (orden: string, args: readonly string[]): string =>
  execFileSync(orden, args, { encoding: 'utf8' }).trim().split('\n')[0] ?? '';

const carpeta = mkdtempSync(join(tmpdir(), 'lab04-asignadores-'));
try {
  const programa = join(carpeta, 'ejecutar');
  execFileSync('gcc', [
    '-O1',
    '-Wall',
    fileURLToPath(new URL('ejecutar.c', import.meta.url)),
    '-o',
    programa,
  ]);
  const historias = Array.from({ length: HISTORIAS }, (_, indice) =>
    generarHistoria(SEMILLA + indice, OPERACIONES),
  );
  const medidas = execFileSync(programa, {
    input: historias.map((historia) => `${escribirHistoria(historia)}\n`).join(''),
    encoding: 'utf8',
    maxBuffer: 2 ** 30,
  })
    .trimEnd()
    .split('\n');

  let distintas = 0;
  historias.forEach((historia, indice) => {
    const medida = medidas[indice]?.split(' ') ?? [];
    const modelo = predecir(historia);
    const primera = modelo.findIndex((una, paso) => una !== medida[paso]);
    if (primera < 0) return;
    distintas += 1;
    if (distintas <= 5) {
      process.stderr.write(
        `Historia ${indice}, operación ${primera}: modelo=${modelo[primera]} real=${medida[primera]}\n` +
          `  ${escribirHistoria(historia.slice(0, primera + 1))}\n`,
      );
    }
  });

  const resumen = {
    semilla: SEMILLA,
    historias: HISTORIAS,
    operaciones: OPERACIONES,
    distintas,
    glibc: primeraLinea('ldd', ['--version']),
    medidas: medidas.slice(0, GUARDADAS),
  };
  if (distintas === 0) {
    writeFileSync(new URL('contraste.json', import.meta.url), `${JSON.stringify(resumen, null, 2)}\n`);
  } else process.exitCode = 1;
  process.stdout.write(
    `${HISTORIAS} historias de ${OPERACIONES} operaciones · distintas=${distintas} · ${resumen.glibc}\n`,
  );
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}
