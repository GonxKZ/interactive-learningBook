/**
 * Ejecuta los programas al azar y los dirigidos con la glibc de esta máquina y guarda lo que pasa en `grabacion.json`.
 *
 *   node pruebas/errores-paso-a-paso/grabar.ts
 *
 * Hace falta GCC y glibc 2.43 en x86-64. Las pruebas no lo ejecutan: comparan el modelo con lo guardado.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { programaAlAzar } from '#dominio/instrumentos/ins-errores-paso-a-paso/_pruebas/generador.ts';
import { DIRIGIDOS } from '#dominio/instrumentos/ins-errores-paso-a-paso/_pruebas/dirigidos.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { ordenesDe } from './observado.ts';
import type { Grabacion, Observacion, Tanda } from './observado.ts';

const TANDAS = 8;
const AL_AZAR = 125;

const primeraLinea = (orden: string, ...argumentos: readonly string[]): string =>
  execFileSync(orden, argumentos, { encoding: 'utf8' }).split('\n')[0] ?? '';

/** Un programa y el número con el que se vuelve a encontrar al comparar. */
type Numerado = readonly [numero: number, programa: Programa];

function repartir(lineas: readonly string[], numeros: readonly number[]): Observacion[] {
  const observaciones: Observacion[] = [];
  let suyas: string[] = [];
  for (const linea of lineas) {
    suyas.push(linea);
    if (linea !== 'fin' && !/^(SIG|OTRA)/u.test(linea)) continue;
    observaciones.push({ programa: numeros[observaciones.length] ?? -1, lineas: suyas });
    suyas = [];
  }
  return observaciones;
}

function grabarTanda(interprete: string, primera: number): Tanda {
  const alAzar = Array.from({ length: AL_AZAR }, (_, i): Numerado => [
    primera + i,
    programaAlAzar(primera + i),
  ]);
  const todos = [...alAzar, ...DIRIGIDOS.map(({ programa }, i): Numerado => [i, programa])];
  const entrada = todos.map(([, programa]) => ordenesDe(programa)).join('\n');
  const [base = '', clave = '', ...lineas] = execFileSync(interprete, { input: entrada, encoding: 'utf8' })
    .replace(/\n$/u, '')
    .split('\n');
  const observaciones = repartir(
    lineas,
    todos.map(([numero]) => numero),
  );
  return {
    base: base.replace('base ', ''),
    clave: clave.replace('clave ', ''),
    alAzar: observaciones.slice(0, AL_AZAR),
    dirigidos: observaciones.slice(AL_AZAR),
  };
}

const carpeta = mkdtempSync(path.join(tmpdir(), 'errores-'));
try {
  const interprete = path.join(carpeta, 'interprete');
  const fuente = path.join(import.meta.dirname, 'interprete.c');
  execFileSync('gcc', ['-std=gnu17', '-O0', fuente, '-o', interprete], {
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  const grabacion: Grabacion = {
    glibc: primeraLinea('ldd', '--version').replace(/^ldd /u, ''),
    compilador: primeraLinea('gcc', '--version'),
    fecha: new Date().toISOString().slice(0, 10),
    tandas: Array.from({ length: TANDAS }, (_, i) => grabarTanda(interprete, 1 + i * AL_AZAR)),
  };
  const destino = path.join(import.meta.dirname, 'grabacion.json');
  writeFileSync(destino, `${JSON.stringify(grabacion)}\n`);
  execFileSync('pnpm', ['exec', 'prettier', '--write', destino], { stdio: 'inherit' });
  process.stdout.write(`Guardados ${String(TANDAS * (AL_AZAR + DIRIGIDOS.length))} programas.\n`);
} finally {
  rmSync(carpeta, { recursive: true });
}
