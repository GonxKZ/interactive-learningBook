/**
 * Compila con GCC y con Clang cada programa que se puede elegir en la escena libre, y guarda si compila y, si no,
 * dónde está el primer error y qué dice.
 *
 *   node pruebas/texto-y-tiempo/elegir.ts
 *
 * `elecciones.prueba.ts` compara lo guardado con lo que dice el motor, sin compiladores.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ELECCIONES, programaElegido } from '#dominio/instrumentos/ins-texto-y-tiempo/programas.ts';
import { fuenteDe, huellaDe } from './comparar.ts';
import { versiones } from './oraculo.ts';

/** Línea y mensaje del primer error, o `null` si compila. */
export type PrimerError = readonly [linea: number, mensaje: string] | null;

function compilar(compilador: string, archivo: string, norma: string): PrimerError {
  const { status, stderr } = spawnSync(compilador, [norma, '-w', '-fsyntax-only', archivo], {
    encoding: 'utf8',
    env: { ...process.env, LC_ALL: 'C' },
  });
  if (status === 0) return null;
  const [, linea, mensaje] = /:(\d+):\d+: error: (.*)/u.exec(stderr) ?? [];
  if (linea === undefined || mensaje === undefined) throw new Error(`No entiendo a ${compilador}: ${stderr}`);
  return [Number(linea), mensaje];
}

const carpeta = mkdtempSync(join(tmpdir(), 'elegir-'));
try {
  const programas = ELECCIONES.map((eleccion) => {
    const fuente = fuenteDe(programaElegido(eleccion));
    const enC = eleccion.lenguaje === 'c';
    const archivo = join(carpeta, enC ? 'x.c' : 'x.cpp');
    writeFileSync(archivo, fuente);
    const norma = enC ? '-std=c23' : '-std=c++23';
    return {
      huella: huellaDe(fuente),
      gcc: compilar(enC ? 'gcc' : 'g++', archivo, norma),
      clang: compilar(enC ? 'clang' : 'clang++', archivo, norma),
    };
  });
  const lineas = programas.map((programa) => `    ${JSON.stringify(programa)}`).join(',\n');
  const compiladores = JSON.stringify(await versiones());
  writeFileSync(
    new URL('evidencias/elecciones.json', import.meta.url),
    `{\n  "compiladores": ${compiladores},\n  "programas": [\n${lineas}\n  ]\n}\n`,
  );
  process.stdout.write(
    `${programas.length} programas; compilan ${programas.filter(({ gcc }) => gcc === null).length}\n`,
  );
} finally {
  rmSync(carpeta, { recursive: true });
}
