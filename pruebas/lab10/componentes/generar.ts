/**
 * Da las mismas órdenes a EnTT, a Flecs y al motor, y compara dónde deja cada cosa cada uno y cuánto copia,
 * después de cada orden. Si coinciden en todos los casos, guarda sus huellas en `resultados.json`.
 *
 * Las bibliotecas no están en este repositorio. Se descargan de sus publicaciones: `entt.hpp`, de
 * `single_include/entt/` en skypjack/entt v4.0.0, y `flecs.h` y `flecs.c`, de `distr/` en SanderMertens/flecs v4.2.0.
 *
 * Uso: node pruebas/lab10/componentes/generar.ts CARPETA_DE_ENTT CARPETA_DE_FLECS [casos]
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contarCaso, escribirCaso, sortearCasos } from './casos.ts';
import type { Biblioteca } from './casos.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const huella = (texto: string | Buffer): string => createHash('sha256').update(texto).digest('hex');

function version(cabecera: string, prefijo: string): string {
  const numero = (cual: string): string =>
    new RegExp(`#define ${prefijo}_VERSION_${cual} +(\\d+)`, 'u').exec(cabecera)?.[1] ?? '?';
  return ['MAJOR', 'MINOR', 'PATCH'].map(numero).join('.');
}

function decir(linea: string): void {
  process.stdout.write(`${linea}\n`);
}

function principal(): void {
  const [, , deEntt = '', deFlecs = '', cuantos = '1000'] = process.argv;
  const casos = sortearCasos(Number(cuantos));
  const entrada = casos.map(escribirCaso).join('');
  const temporal = mkdtempSync(join(tmpdir(), 'componentes-'));
  try {
    const conEntt = join(temporal, 'con-entt');
    const conFlecs = join(temporal, 'con-flecs');
    execFileSync('g++', [
      ...['-std=c++23', '-O1', '-Wall', '-Wextra', '-isystem', deEntt],
      ...[join(CARPETA, 'con-entt.cpp'), '-o', conEntt],
    ]);
    const objeto = join(temporal, 'flecs.o');
    execFileSync('gcc', ['-std=gnu17', '-O1', '-w', '-c', join(deFlecs, 'flecs.c'), '-o', objeto]);
    execFileSync('gcc', [
      ...['-std=gnu17', '-O1', '-Wall', '-Wextra', '-isystem', deFlecs, join(CARPETA, 'con-flecs.c')],
      ...[objeto, '-lm', '-lpthread', '-lrt', '-o', conFlecs],
    ]);
    const comparar = (biblioteca: Biblioteca, programa: string): readonly string[] | null => {
      const salida = execFileSync(programa, { input: entrada, encoding: 'utf8', maxBuffer: 2 ** 30 });
      const suyas = salida.split(/(?<=^fin\n)/mu);
      let distintos = 0;
      casos.forEach((caso, cual) => {
        const nuestro = contarCaso(caso, biblioteca);
        if (nuestro === suyas[cual]) return;
        distintos += 1;
        if (distintos > 3) return;
        const lineas = (suyas[cual] ?? '').split('\n');
        const lugar = nuestro.split('\n').findIndex((linea, k) => linea !== lineas[k]);
        decir(`${biblioteca}, caso ${cual}, línea ${lugar + 1}:`);
        decir(`  ella:  ${lineas[lugar] ?? '(nada)'}`);
        decir(`  motor: ${nuestro.split('\n')[lugar] ?? '(nada)'}`);
      });
      decir(`${biblioteca}: ${casos.length} casos, ${distintos} distintos`);
      return distintos === 0 ? suyas.map((una) => huella(una).slice(0, 16)) : null;
    };
    const entt = comparar('entt', conEntt);
    const flecs = comparar('flecs', conFlecs);
    if (entt === null || flecs === null) {
      process.exitCode = 1;
      return;
    }
    const cabecera = readFileSync(join(deEntt, 'entt.hpp'));
    const deEllos = readFileSync(join(deFlecs, 'flecs.h'), 'utf8');
    const resultados = {
      bibliotecas: {
        entt: { version: version(cabecera.toString('utf8'), 'ENTT'), sha256: huella(cabecera) },
        flecs: {
          version: version(deEllos, 'FLECS'),
          sha256: huella(readFileSync(join(deFlecs, 'flecs.c'))),
        },
      },
      ordenes: casos.reduce((suma, { ordenes }) => suma + ordenes.length, 0),
      entt,
      flecs,
    };
    const destino = join(CARPETA, 'resultados.json');
    writeFileSync(destino, `${JSON.stringify(resultados)}\n`);
    execFileSync('pnpm', ['exec', 'prettier', '--write', destino], { stdio: 'inherit' });
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) principal();
