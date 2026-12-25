/**
 * Pregunta a GCC y a Clang cuánto mide cada lambda y si hay que pedir memoria para guardarla, y lo apunta en
 * `grabacion.json`.
 *
 *   node pruebas/memoria-que-pide-function/grabar.ts
 *
 * Los dos usan aquí la biblioteca de GCC. Las pruebas no lo ejecutan: comparan el modelo con lo apuntado.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PROGRAMA, esquemaDeGrabacion } from './observado.ts';

const carpeta = mkdtempSync(path.join(tmpdir(), 'function-'));

function preguntar(compilador: string): { nombre: string; filas: unknown[] } {
  const fuente = path.join(carpeta, 'mirar.cpp');
  const programa = path.join(carpeta, 'mirar');
  writeFileSync(fuente, PROGRAMA);
  execFileSync(compilador, ['-std=c++23', fuente, '-o', programa], { stdio: ['ignore', 'ignore', 'pipe'] });
  const lineas = execFileSync(programa, { encoding: 'utf8' }).trimEnd().split('\n');
  return {
    nombre: execFileSync(compilador, ['--version'], { encoding: 'utf8' }).split('\n')[0] ?? '',
    filas: lineas.map((linea) => linea.split(' ').map((valor) => (valor === 'null' ? null : Number(valor)))),
  };
}

try {
  const grabacion = esquemaDeGrabacion.parse({
    fecha: new Date().toISOString().slice(0, 10),
    compiladores: ['g++', 'clang++'].map(preguntar),
  });
  const destino = path.join(import.meta.dirname, 'grabacion.json');
  writeFileSync(destino, `${JSON.stringify(grabacion)}\n`);
  execFileSync('pnpm', ['exec', 'prettier', '--write', destino], { stdio: 'inherit' });
} finally {
  rmSync(carpeta, { recursive: true });
}
