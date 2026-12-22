/**
 * Contrasta el modelo de glibc de la mesa `asignadores` con el `malloc` de esta máquina: las mismas
 * operaciones en los dos, y después de cada una se comparan la posición del bloque, los bytes que se
 * pueden usar, hasta dónde llega el montón y cuántas de sus páginas están en memoria física. En las
 * primeras historias se cuentan además, con `strace`, las llamadas al sistema de cada clase.
 *
 * Uso: node pruebas/lab04/asignadores/medir.ts [historias]
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { escribirHistoria, generarHistoria, llamadasDe, predecir } from './historias.ts';

const SEMILLA = 4425;
const HISTORIAS = Number(process.argv[2] ?? 20_000);
const OPERACIONES = 200;
/** Las primeras se guardan enteras, para que la integración continua las repita sin compilar nada. */
const GUARDADAS = 30;
/** A cuántas se les cuentan las llamadas al sistema. */
const VIGILADAS = 300;

const primeraLinea = (orden: string, args: readonly string[]): string =>
  execFileSync(orden, args, { encoding: 'utf8' }).trim().split('\n')[0] ?? '';

/** Cuántas llamadas al sistema de cada clase hace cada historia, según `strace`. */
function contarLlamadas(programa: string, entrada: string): readonly string[] {
  const { stderr } = spawnSync(
    'strace',
    ['-f', '-qq', '-e', 'trace=brk,mmap,munmap,mremap,madvise,exit_group', programa, 'callado'],
    { input: entrada, encoding: 'utf8', maxBuffer: 2 ** 30 },
  );
  // Cada historia es un proceso hijo, y sus líneas empiezan por su número. Las del padre no llevan ninguno.
  const porProceso = new Map<string, Record<string, number>>();
  for (const [, hijo = '', cual = ''] of stderr.matchAll(/^\[pid +(\d+)\] (\w+)\(/gmu)) {
    const suyas = porProceso.get(hijo) ?? {};
    porProceso.set(hijo, { ...suyas, [cual]: (suyas[cual] ?? 0) + 1 });
  }
  return [...porProceso.values()].map((suyas) =>
    ['brk', 'mmap', 'munmap', 'mremap', 'madvise'].map((cual) => suyas[cual] ?? 0).join(','),
  );
}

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

  const vigiladas = historias.slice(0, VIGILADAS);
  const llamadas = contarLlamadas(
    programa,
    vigiladas.map((historia) => `${escribirHistoria(historia)}\n`).join(''),
  );
  let distintas = 0;
  vigiladas.forEach((historia, indice) => {
    if (llamadasDe(historia) === llamadas[indice]) return;
    distintas += 1;
    process.stderr.write(`Historia ${indice}: modelo=${llamadasDe(historia)} strace=${llamadas[indice]}\n`);
  });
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
    vigiladas: vigiladas.length,
    glibc: primeraLinea('ldd', ['--version']),
    medidas: medidas.slice(0, GUARDADAS),
    llamadas: llamadas.slice(0, GUARDADAS),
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
