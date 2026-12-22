/**
 * Pone miles de repartos de páginas en un proceso de verdad y compara las tablas que gasta Linux con las que cuenta
 * el instrumento.
 *
 *     node pruebas/arbol-de-tablas/comparar.ts [casos] [--guardar]
 *
 * Necesita GCC y un Linux de x86-64. Con `--guardar` deja en `evidencias/linux.json` lo que contestó, y
 * `comparacion.prueba.ts` se lo vuelve a preguntar al árbol sin necesitar nada de eso.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { casoDe, loQueDiceElArbol } from './casos.ts';

const AQUI = import.meta.dirname;
const GUARDADOS = 2000;

const escribe = (linea: string): void => {
  process.stdout.write(`${linea}\n`);
};

const casos = Number(process.argv.slice(2).find((texto) => /^\d+$/u.test(texto)) ?? 10_000);
const taller = mkdtempSync(join(tmpdir(), 'arbol-de-tablas-'));
try {
  const programa = join(taller, 'linux');
  execFileSync('gcc', [
    '-std=gnu23',
    '-O2',
    '-Wall',
    '-Wextra',
    '-Werror',
    join(AQUI, 'linux.c'),
    '-o',
    programa,
  ]);
  const semillas = Array.from({ length: casos }, (_, i) => i + 1);
  const entrada = semillas.map((semilla) => {
    const paginas = casoDe(semilla);
    return [paginas.length, ...paginas].join(' ');
  });
  const respuestas = execFileSync(programa, {
    input: `${entrada.join('\n')}\n`,
    encoding: 'utf8',
    maxBuffer: 2 ** 28,
  })
    .trimEnd()
    .split('\n')
    .map(Number);
  if (respuestas.length !== casos) throw new Error(`Faltan respuestas: ${respuestas.length} de ${casos}`);
  const distintos = semillas.filter((semilla, i) => loQueDiceElArbol(semilla) !== respuestas[i]);
  for (const semilla of distintos.slice(0, 5)) {
    escribe(
      `semilla ${semilla}: el árbol cuenta ${loQueDiceElArbol(semilla)} y Linux ${respuestas[semilla - 1] ?? '?'}`,
    );
  }
  escribe(
    `${casos} casos, ${distintos.length} distintos, de ${Math.min(...respuestas)} a ${Math.max(...respuestas)} tablas`,
  );
  if (distintos.length > 0) process.exitCode = 1;
  else if (process.argv.includes('--guardar')) {
    const evidencia = {
      procesador: cpus()[0]?.model.trim() ?? 'desconocido',
      linux: release(),
      respuestas: respuestas.slice(0, GUARDADOS).join(' '),
    };
    writeFileSync(join(AQUI, 'evidencias', 'linux.json'), `${JSON.stringify(evidencia, null, 2)}\n`);
  }
} finally {
  rmSync(taller, { recursive: true });
}
