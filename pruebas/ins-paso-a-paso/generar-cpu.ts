/**
 * Ejecuta instrucciones al azar en el procesador de este ordenador y guarda lo que ha hecho en `cpu.txt`.
 *
 *   node pruebas/ins-paso-a-paso/generar-cpu.ts [cuantas] [archivo] [semilla]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';

const cuantas = Number(process.argv[2] ?? 1200);
const destino = process.argv[3] ?? path.join(import.meta.dirname, 'cpu.txt');
let azar = crearAzar(Number(process.argv[4] ?? 7));
const hasta = (tope: number): number => {
  const tirada = tirarEntero(azar, 0, tope - 1);
  azar = tirada.azar;
  return tirada.valor;
};

/** Las que saltan o piden algo al sistema se prueban aparte, y fs apunta a otro sitio en cada proceso. */
const SE_PUEDE = /^\S+ (?!(?:call|jmp|ret|leave|syscall|hlt|ud2|endbr64)\b)(?!.*(?:%fs|0x1000))/u;
const codigos = readFileSync(path.join(import.meta.dirname, 'gnu.txt'), 'utf8')
  .trim()
  .split('\n')
  .filter((linea) => SE_PUEDE.test(linea))
  .map((linea) => linea.split(' ', 1).join(''));

const DATOS = 0x1000_0000n;
const ESPECIALES = [
  0n,
  1n,
  2n,
  0x7fn,
  0x80n,
  0xffn,
  0x7fffn,
  0x8000n,
  0x7fff_ffffn,
  0x8000_0000n,
  0xffff_ffffn,
];
const EXTREMOS = [2n ** 63n - 1n, 2n ** 63n, 2n ** 64n - 1n, 2n ** 64n - 2n, 2n ** 64n - 128n];
const alAzar = (): bigint => (BigInt(hasta(2 ** 32)) << 32n) | BigInt(hasta(2 ** 32));
const valor = (): bigint => {
  const cual = hasta(6);
  if (cual < 2) return DATOS + BigInt(1024 + hasta(2048));
  if (cual === 2) return BigInt(hasta(64));
  const lista = cual === 3 ? ESPECIALES : cual === 4 ? EXTREMOS : [alAzar()];
  return lista[hasta(lista.length)] ?? 0n;
};
/** Las cinco que lleva la máquina, al azar. */
const banderas = (): bigint =>
  [1n, 4n, 0x40n, 0x80n, 0x800n].reduce((suma, bit) => (hasta(2) === 0 ? suma : suma | bit), 0x202n);

const entradas = Array.from({ length: cuantas }, () => {
  const registros = Array.from({ length: 16 }, (_, numero) =>
    numero === 4 ? DATOS + BigInt(1024 + 8 * hasta(256)) : valor(),
  );
  const codigo = codigos[hasta(codigos.length)] ?? '90';
  return [codigo, ...[banderas(), ...registros].map((uno) => uno.toString(16))].join(' ');
});

const carpeta = mkdtempSync(path.join(tmpdir(), 'cpu-'));
try {
  const programa = path.join(carpeta, 'cpu');
  execFileSync('gcc', [
    '-O1',
    '-no-pie',
    '-D_GNU_SOURCE',
    path.join(import.meta.dirname, 'cpu.c'),
    '-o',
    programa,
  ]);
  const salidas = execFileSync(programa, {
    input: `${entradas.join('\n')}\n`,
    encoding: 'utf8',
    maxBuffer: 2 ** 30,
  })
    .trim()
    .split('\n');
  writeFileSync(
    destino,
    `${entradas.map((entrada, lugar) => `${entrada} > ${salidas[lugar] ?? '?'}`).join('\n')}\n`,
  );
} finally {
  rmSync(carpeta, { recursive: true });
}
