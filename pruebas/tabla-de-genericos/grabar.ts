/**
 * Traduce y ejecuta la misma pila en seis lenguajes y apunta lo que pasa en `grabacion.json`.
 *
 *   node pruebas/tabla-de-genericos/grabar.ts
 *
 * Hacen falta GCC, rustc, un JDK y Python. Las pruebas no lo ejecutan: comparan el modelo con lo apuntado.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { EJECUTADOS, esquemaDeGrabacion } from './observado.ts';
import type { LoVisto } from './observado.ts';

type Lenguaje = (typeof EJECUTADOS)[number];

const carpeta = mkdtempSync(path.join(tmpdir(), 'genericos-'));
const raiz = path.join(import.meta.dirname, '../..');
const TSC = path.join(raiz, 'node_modules/typescript/bin/tsc');

interface Orden {
  readonly version: readonly string[];
  /** El nombre del archivo de cada programa. */
  readonly archivo: (programa: string) => string;
  /** Sin orden de traducir, lo comprueba al ejecutar. */
  readonly traducir: ((archivo: string) => readonly string[]) | null;
  readonly ejecutar: (archivo: string) => readonly string[];
  readonly numeros: readonly [entero: string, decimal: string];
}

const conMayuscula = (nombre: string): string =>
  nombre === 'pila' ? 'Pilas' : nombre.charAt(0).toUpperCase() + nombre.slice(1);

const ORDENES: Readonly<Record<Lenguaje, Orden>> = {
  c: {
    version: ['gcc', '--version'],
    archivo: (programa) => `${programa}.c`,
    traducir: (archivo) => ['gcc', '-O1', archivo, '-o', `${archivo}.out`],
    ejecutar: (archivo) => [`./${archivo}.out`],
    numeros: ['int', 'double'],
  },
  cpp: {
    version: ['g++', '--version'],
    archivo: (programa) => `${programa}.cpp`,
    traducir: (archivo) => [
      'g++',
      '-std=c++23',
      '-O1',
      '-Wno-pmf-conversions',
      archivo,
      '-o',
      `${archivo}.out`,
    ],
    ejecutar: (archivo) => [`./${archivo}.out`],
    numeros: ['int', 'double'],
  },
  rust: {
    version: ['rustc', '--version'],
    archivo: (programa) => `${programa}.rs`,
    traducir: (archivo) => ['rustc', '--edition', '2024', '-O', archivo, '-o', `${archivo}.out`],
    ejecutar: (archivo) => [`./${archivo}.out`],
    numeros: ['i32', 'f64'],
  },
  java: {
    version: ['java', '--version'],
    archivo: (programa) => `${conMayuscula(programa)}.java`,
    traducir: (archivo) => ['javac', '-d', '.', archivo],
    ejecutar: (archivo) => ['java', '-cp', '.', archivo.replace('.java', '')],
    numeros: ['Integer', 'Double'],
  },
  typescript: {
    version: ['node', TSC, '--version'],
    archivo: (programa) => `${programa}.ts`,
    traducir: (archivo) => ['node', TSC, '--strict', '--target', 'es2022', '--lib', 'es2022,dom', archivo],
    ejecutar: (archivo) => ['node', archivo.replace('.ts', '.js')],
    numeros: ['number', 'number'],
  },
  python: {
    version: ['python3', '--version'],
    archivo: (programa) => `${programa}.py`,
    traducir: null,
    ejecutar: (archivo) => ['python3', archivo],
    numeros: ['int', 'float'],
  },
};

function lanzar([programa = '', ...argumentos]: readonly string[]) {
  const { status, stdout, stderr } = spawnSync(programa, argumentos, { cwd: carpeta, encoding: 'utf8' });
  return { bien: status === 0, escribe: stdout.trimEnd(), errores: stderr.trimEnd() };
}

function preparar(
  lenguaje: Lenguaje,
  programa: string,
  cambios: Readonly<Record<string, string>> = {},
): string {
  const archivo = ORDENES[lenguaje].archivo(programa);
  const guardado = path.join(import.meta.dirname, 'programas', archivo.replace(/\.ts$/u, '.ts.txt'));
  const texto = Object.entries(cambios).reduce(
    (escrito, [hueco, valor]) => escrito.replaceAll(hueco, valor),
    readFileSync(guardado, 'utf8'),
  );
  writeFileSync(path.join(carpeta, archivo), texto);
  return archivo;
}

/** Si el compilador no se queja. A Python se le pide que lea el archivo, que es lo único que hace antes de ejecutar. */
function seTraduce(lenguaje: Lenguaje, archivo: string): boolean {
  const { traducir, ejecutar } = ORDENES[lenguaje];
  return lanzar(traducir === null ? ejecutar(archivo) : traducir(archivo)).bien;
}

function colar(lenguaje: Lenguaje, numero: string): LoVisto['colar'][number] {
  const { traducir, ejecutar } = ORDENES[lenguaje];
  const archivo = preparar(lenguaje, 'colar', { NUMERO: numero, UNO: numero === 'Double' ? '7.0' : '7' });
  const seQueja = traducir !== null && !lanzar(traducir(archivo)).bien;
  // `tsc` escribe el programa aunque se queje. Los demás, no.
  if (seQueja && lenguaje !== 'typescript') return { seQueja, escribe: null, acabaCon: 'no hay programa' };
  const { bien, escribe, errores } = lanzar(ejecutar(archivo));
  return { seQueja, escribe, acabaCon: bien ? 'bien' : (errores.split('\n').at(-1) ?? '') };
}

function mirar(lenguaje: Lenguaje): LoVisto {
  const { version, numeros, traducir, ejecutar } = ORDENES[lenguaje];
  const pilas = preparar(lenguaje, 'pila');
  if (traducir !== null) lanzar(traducir(pilas));
  const lineas = lanzar(ejecutar(pilas)).escribe.split('\n');
  return {
    version: lanzar(version).escribe.split('\n')[0] ?? '',
    aceptaLoQueDepende: seTraduce(lenguaje, preparar(lenguaje, 'mirar', { LO_QUE_PIDE: 'x.area()' })),
    aceptaLoQueNoExiste: seTraduce(lenguaje, preparar(lenguaje, 'mirar', { LO_QUE_PIDE: 'no_existe(3)' })),
    parejas: lineas.slice(0, 6),
    dice: lineas.slice(6),
    colar: numeros.map((numero) => colar(lenguaje, numero)),
  };
}

try {
  const grabacion = esquemaDeGrabacion.parse({
    fecha: new Date().toISOString().slice(0, 10),
    lenguajes: Object.fromEntries(EJECUTADOS.map((lenguaje) => [lenguaje, mirar(lenguaje)])),
  });
  const destino = path.join(import.meta.dirname, 'grabacion.json');
  writeFileSync(destino, `${JSON.stringify(grabacion)}\n`);
  execFileSync('pnpm', ['exec', 'prettier', '--write', destino], { stdio: 'inherit' });
} finally {
  rmSync(carpeta, { recursive: true });
}
