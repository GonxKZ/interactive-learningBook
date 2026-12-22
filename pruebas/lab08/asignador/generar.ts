/**
 * Compara dónde deja cada trozo el modelo del asignador y dónde los deja el `malloc` de la máquina.
 *
 *   node pruebas/lab08/asignador/generar.ts [casos]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { huellaDeTexto } from '../comun/huella.ts';
import { SEMILLA, generarCasos, posicionesDelMotor } from './casos.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));
const casos = generarCasos(Number(process.argv[2] ?? 6000));

let primera = 0;
const filas = casos.map((caso) => {
  const fila = `{${primera}, ${caso.length}}`;
  primera += caso.length;
  return fila;
});
const cabecera = [
  'struct Orden { int pide; int libera; };',
  'struct Caso { int primera; int cuantas; };',
  `constexpr int MAXIMO_DE_ORDENES = ${Math.max(...casos.map((caso) => caso.length))};`,
  `static const Caso CASOS[] = {${filas.join(',')}};`,
  `static const Orden ORDENES[] = {${casos
    .flat()
    .map(({ pide, libera }) => `{${pide ?? -1}, ${libera}}`)
    .join(',')}};`,
].join('\n');

const carpeta = mkdtempSync(join(tmpdir(), 'lab08-'));
let salida: string;
try {
  writeFileSync(join(carpeta, 'casos.hpp'), cabecera);
  const ejecutable = join(carpeta, 'programa');
  execFileSync(
    'g++',
    [
      '-std=c++23',
      '-O1',
      '-Wall',
      '-Wextra',
      '-Wno-use-after-free',
      `-I${carpeta}`,
      join(CARPETA, 'programa.cpp'),
      '-o',
      ejecutable,
    ],
    { stdio: 'inherit' },
  );
  salida = execFileSync(ejecutable, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}

const reales = salida.trimEnd().split('\n');
let distintos = 0;
casos.forEach((caso, orden) => {
  const real = reales[orden] ?? '';
  const modelo = posicionesDelMotor(caso);
  if (real === modelo.join(' ')) return;
  distintos += 1;
  if (distintos > 3) return;
  const suyas = real.split(' ').map(Number);
  const donde = modelo.findIndex((posicion, cual) => posicion !== suyas[cual]);
  process.stderr.write(
    `Caso ${orden}: la petición ${donde} queda en ${modelo[donde] ?? '?'} y malloc la deja en ${suyas[donde] ?? '?'}\n`,
  );
});
const resumen = {
  biblioteca: execFileSync('ldd', ['--version'], { encoding: 'utf8' }).split('\n')[0],
  compilador: execFileSync('g++', ['--version'], { encoding: 'utf8' }).split('\n')[0],
  semilla: SEMILLA,
  casos: casos.length,
  ordenes: primera,
  distintos,
  huellas: reales.map(huellaDeTexto),
};
process.stdout.write(
  `${resumen.casos} casos, ${resumen.ordenes} peticiones y liberaciones, ${distintos} casos distintos\n`,
);
if (distintos > 0) process.exitCode = 1;
else writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resumen, null, 2)}\n`);
