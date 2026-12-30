/**
 * Compila el bucle de Fiedler en C++, juega con él mil partidas al azar y las compara, bit a bit, con las
 * que cuenta el motor. Si coinciden todas, guarda sus huellas en `resultados.json`.
 *
 * Uso: node pruebas/lab10/bucle/generar.ts [partidas]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sha256Ascii } from '#dominio/particulas/sha256.ts';
import { contarPartida, escribirPartida, sortearPartidas } from './casos.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const OPCIONES = ['-std=c++23', '-Wall', '-Wextra', '-Werror', '-ffp-contract=off'];

function decir(linea: string): void {
  process.stdout.write(`${linea}\n`);
}

function principal(): void {
  const partidas = sortearPartidas(Number(process.argv[2] ?? 1000));
  const temporal = mkdtempSync(join(tmpdir(), 'bucle-'));
  try {
    const jugar = (optimizacion: string): readonly string[] => {
      const programa = join(temporal, `bucle${optimizacion}`);
      execFileSync('g++', [...OPCIONES, optimizacion, join(CARPETA, 'bucle.cpp'), '-o', programa]);
      const salida = execFileSync(programa, {
        input: partidas.map((una) => `${escribirPartida(una)}\n`).join(''),
        encoding: 'utf8',
        maxBuffer: 2 ** 30,
      });
      return salida.split(/(?<=^fin .*\n)/mu);
    };
    const [sinOptimizar, conO2] = [jugar('-O0'), jugar('-O2')];
    let distintas = 0;
    partidas.forEach((una, cual) => {
      const nuestra = contarPartida(una);
      if (nuestra === conO2[cual] && nuestra === sinOptimizar[cual]) return;
      distintas += 1;
      if (distintas > 3) return;
      const suyas = (conO2[cual] ?? '').split('\n');
      const lugar = nuestra.split('\n').findIndex((linea, k) => linea !== suyas[k]);
      decir(`Distinta: ${JSON.stringify(una)}`);
      decir(
        `  línea ${lugar + 1}: C++ ${suyas[lugar] ?? '(nada)'} · motor ${nuestra.split('\n')[lugar] ?? ''}`,
      );
    });
    const lineas = conO2.reduce((suma, una) => suma + una.split('\n').length - 1, 0);
    decir(`${partidas.length} partidas, ${lineas} fotogramas, pasos y dibujos, ${distintas} distintas`);
    if (distintas > 0) {
      process.exitCode = 1;
      return;
    }
    const compilador = execFileSync('g++', ['--version'], { encoding: 'utf8' }).split('\n')[0];
    const huellas = conO2.map((una) => sha256Ascii(una).slice(0, 16));
    const destino = join(CARPETA, 'resultados.json');
    writeFileSync(destino, `${JSON.stringify({ compilador, lineas, partidas: huellas })}\n`);
    execFileSync('pnpm', ['exec', 'prettier', '--write', destino], { stdio: 'inherit' });
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
