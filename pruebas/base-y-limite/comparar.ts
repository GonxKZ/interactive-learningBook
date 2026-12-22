/**
 * Pasa miles de casos por un x86 de verdad y por el motor, y cuenta en cuántos no dicen lo mismo.
 *
 *     node pruebas/base-y-limite/comparar.ts [casos] [--guardar]
 *
 * Necesita GCC y permiso para abrir /dev/kvm. Con `--guardar` deja en `evidencias/x86.json` lo que contestó
 * el procesador, y `comparacion.prueba.ts` se lo vuelve a preguntar al motor sin necesitar nada de eso.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, release, tmpdir } from 'node:os';
import { join } from 'node:path';
import { casoDe, loQueDiceElMotor, ordenPara } from './casos.ts';

const AQUI = import.meta.dirname;
const GUARDADOS = 3000;

const escribe = (linea: string): void => {
  process.stdout.write(`${linea}\n`);
};

const casos = Number(process.argv.slice(2).find((texto) => /^\d+$/u.test(texto)) ?? 30_000);
const guardar = process.argv.includes('--guardar');

const taller = mkdtempSync(join(tmpdir(), 'base-y-limite-'));
try {
  const maquina = join(taller, 'maquina');
  execFileSync('gcc', [
    '-std=gnu23',
    '-O2',
    '-Wall',
    '-Wextra',
    '-Werror',
    join(AQUI, 'maquina.c'),
    '-o',
    maquina,
  ]);
  const semillas = Array.from({ length: casos }, (_, i) => i + 1);
  const ordenes = semillas.map((semilla) => ordenPara(casoDe(semilla)));
  const respuestas = execFileSync(maquina, {
    input: `${ordenes.join('\n')}\n`,
    encoding: 'utf8',
    maxBuffer: 2 ** 28,
  })
    .trimEnd()
    .split('\n');
  if (respuestas.length !== casos) throw new Error(`Faltan respuestas: ${respuestas.length} de ${casos}`);
  const recuento = new Map<string, number>();
  let distintos = 0;
  for (const [i, semilla] of semillas.entries()) {
    const caso = casoDe(semilla);
    const respuesta = respuestas[i] ?? '';
    const clase = `${caso.esquema}: ${/^\d/u.test(respuesta) ? 'llega' : respuesta}`;
    recuento.set(clase, (recuento.get(clase) ?? 0) + 1);
    const motor = loQueDiceElMotor(caso);
    if (motor === respuesta) continue;
    distintos += 1;
    if (distintos <= 5) escribe(`semilla ${semilla}: el motor dice ${motor} y el procesador ${respuesta}`);
  }
  escribe(`${casos} casos, ${distintos} distintos`);
  for (const [clase, cuantos] of [...recuento].toSorted()) escribe(`  ${clase}: ${cuantos}`);
  if (distintos > 0) process.exitCode = 1;
  else if (guardar) {
    const evidencia = {
      procesador: cpus()[0]?.model.trim() ?? 'desconocido',
      linux: release(),
      respuestas: respuestas.slice(0, GUARDADOS),
    };
    writeFileSync(join(AQUI, 'evidencias', 'x86.json'), `${JSON.stringify(evidencia)}\n`);
  }
} finally {
  rmSync(taller, { recursive: true });
}
