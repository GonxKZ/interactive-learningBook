/**
 * El oráculo: compila un programa con GCC y Clang, lo ejecuta con los detectores de errores de
 * memoria y de comportamiento indefinido, y resume lo que ha pasado. Lo usan la comparación con el
 * motor (comparar.ts) y la comprobación de los programas de las escenas.
 *
 * La salida estándar va sin búfer (arnés aparte, en otra unidad de traducción): si un detector
 * aborta el programa, se ve exactamente lo que se había impreso antes. Así las líneas del programa
 * coinciden con las del texto que dibuja el instrumento.
 */
import { execFile } from 'node:child_process';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const ejecutar = promisify(execFile);

export type Construccion = 'gcc-asan' | 'clang-asan' | 'clang-msan' | 'gcc-o2' | 'clang-o2';
export const CONSTRUCCIONES: readonly Construccion[] = [
  'gcc-asan',
  'clang-asan',
  'clang-msan',
  'gcc-o2',
  'clang-o2',
];

export type ClaseDeInforme =
  | 'heap-use-after-free'
  | 'stack-use-after-return'
  | 'stack-use-after-scope'
  | 'double-free'
  | 'bad-free'
  | 'segv'
  | 'null'
  | 'overflow'
  | 'div-zero'
  | 'div-overflow'
  | 'uninit'
  | 'otro';

export interface Fuga {
  readonly bytes: number;
  readonly bloques: number;
}

/** Un aviso del compilador: la línea y la opción que lo controla, como `-Woverflow`. */
export type Aviso = readonly [linea: number, opcion: string];

export interface Observacion {
  readonly construccion: Construccion;
  /** Mensajes de error del compilador, si no ha compilado. */
  readonly errores: readonly string[] | null;
  readonly avisos: readonly Aviso[];
  readonly salida: string;
  readonly codigo: number | null;
  readonly informe: ClaseDeInforme | null;
  /** Línea del programa que señala el informe. */
  readonly linea: number | null;
  readonly fuga: Fuga | null;
}

// Sin búfer, para ver lo impreso justo antes de un fallo. En las construcciones optimizadas, un fallo
// del programa acaba con el código 128 + señal y sin volcado de memoria, que el sistema tardaría en recoger.
const ARNES = `#include <signal.h>
#include <stdio.h>
#include <unistd.h>
__attribute__((constructor)) static void sin_bufer(void) { setvbuf(stdout, NULL, _IONBF, 0); }
#ifdef SIN_VOLCADOS
static void salir(int senal) { _exit(128 + senal); }
__attribute__((constructor)) static void sin_volcados(void) {
  const int senales[] = {SIGSEGV, SIGBUS, SIGFPE, SIGILL, SIGABRT, SIGTRAP};
  for (unsigned i = 0; i < sizeof senales / sizeof senales[0]; i++) signal(senales[i], salir);
}
#endif
`;

const ENTORNO = {
  ...process.env,
  ASAN_OPTIONS: 'detect_stack_use_after_return=1:detect_leaks=1',
  LSAN_OPTIONS: 'use_stacks=0:use_registers=0',
};

function ordenes(construccion: Construccion, lenguaje: 'c' | 'cpp'): readonly [string, readonly string[]] {
  const gcc = lenguaje === 'c' ? 'gcc' : 'g++';
  const clang = lenguaje === 'c' ? 'clang' : 'clang++';
  const norma = lenguaje === 'c' ? '-std=c23' : '-std=c++23';
  const comun = [norma, '-g', '-fno-omit-frame-pointer'];
  const detectores = ['-O0', '-fno-sanitize-recover=all'];
  switch (construccion) {
    case 'gcc-asan':
      return [gcc, [...comun, ...detectores, '-fsanitize=address,undefined']];
    case 'clang-asan':
      return [clang, [...comun, ...detectores, '-fsanitize=address,undefined']];
    case 'clang-msan':
      return [clang, [...comun, ...detectores, '-fsanitize=memory,undefined']];
    case 'gcc-o2':
      return [gcc, [...comun, '-O2', '-DSIN_VOLCADOS']];
    case 'clang-o2':
      return [clang, [...comun, '-O2', '-DSIN_VOLCADOS']];
  }
}

const CLASES_DE_ASAN: readonly (readonly [RegExp, ClaseDeInforme])[] = [
  [/AddressSanitizer: heap-use-after-free/, 'heap-use-after-free'],
  [/AddressSanitizer: stack-use-after-return/, 'stack-use-after-return'],
  [/AddressSanitizer: stack-use-after-scope/, 'stack-use-after-scope'],
  [/AddressSanitizer: attempting double-free/, 'double-free'],
  [/AddressSanitizer: attempting free on address which was not malloc\(\)-ed/, 'bad-free'],
  [/AddressSanitizer: SEGV/, 'segv'],
  [/MemorySanitizer: use-of-uninitialized-value/, 'uninit'],
  [/MemorySanitizer: SEGV/, 'segv'],
  [/AddressSanitizer: /, 'otro'],
];

const CLASES_DE_UBSAN: readonly (readonly [RegExp, ClaseDeInforme])[] = [
  [/signed integer overflow/, 'overflow'],
  [/division by zero/, 'div-zero'],
  [/division of .* cannot be represented/, 'div-overflow'],
  [/(load of|store to|member access within|member call on) null pointer/, 'null'],
];

/** Lo que dice el informe de un detector sobre un programa cuyo archivo se llama `archivo`. */
export function leerInforme(
  errores: string,
  archivo: string,
): Pick<Observacion, 'informe' | 'linea' | 'fuga'> {
  const lineaDe = (texto: string): number | null => {
    const encontrada = new RegExp(`${archivo.replace('.', '\\.')}:(\\d+)`).exec(texto);
    return encontrada === null ? null : Number(encontrada[1]);
  };
  const ubsan = /([^\s:]+):(\d+):\d+: runtime error: (.*)/.exec(errores);
  if (ubsan !== null) {
    const mensaje = ubsan[3] ?? '';
    const clase = CLASES_DE_UBSAN.find(([patron]) => patron.test(mensaje))?.[1] ?? 'otro';
    return {
      informe: clase,
      linea: ubsan[1]?.endsWith(archivo) === true ? Number(ubsan[2]) : null,
      fuga: null,
    };
  }
  const fuga = /SUMMARY: AddressSanitizer: (\d+) byte\(s\) leaked in (\d+) allocation\(s\)/.exec(errores);
  if (fuga !== null && !errores.includes('ERROR: AddressSanitizer')) {
    return { informe: null, linea: null, fuga: { bytes: Number(fuga[1]), bloques: Number(fuga[2]) } };
  }
  const indice = errores.search(/(ERROR|WARNING): (Address|Memory)Sanitizer/);
  if (indice === -1) return { informe: null, linea: null, fuga: null };
  const resto = errores.slice(indice);
  const clase = CLASES_DE_ASAN.find(([patron]) => patron.test(resto))?.[1] ?? 'otro';
  return { informe: clase, linea: lineaDe(resto), fuga: null };
}

/** Los avisos que da el compilador sobre el programa, sin los de otros archivos. */
export function leerAvisos(mensajes: string, archivo: string): readonly Aviso[] {
  const patron = new RegExp(
    `${archivo.replace('.', '\\.')}:(\\d+):\\d+: warning: .*\\[(-W[\\w-]+)[^\\]]*\\]`,
    'g',
  );
  return [...mensajes.matchAll(patron)].map((aviso): Aviso => [Number(aviso[1]), aviso[2] ?? '']);
}

async function correrBinario(
  binario: string,
): Promise<{ readonly salida: string; readonly errores: string; readonly codigo: number | null }> {
  try {
    const { stdout, stderr } = await ejecutar(binario, [], {
      timeout: 10_000,
      env: ENTORNO,
      maxBuffer: 1 << 22,
    });
    return { salida: stdout, errores: stderr, codigo: 0 };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      salida: 'stdout' in error ? String(error.stdout) : '',
      errores: 'stderr' in error ? String(error.stderr) : '',
      codigo: 'code' in error && typeof error.code === 'number' ? error.code : null,
    };
  }
}

/** Compila y ejecuta el programa con una construcción. */
async function observarCon(
  construccion: Construccion,
  lenguaje: 'c' | 'cpp',
  carpeta: string,
): Promise<Observacion> {
  const extension = lenguaje === 'c' ? 'c' : 'cpp';
  const archivo = `programa.${extension}`;
  const binario = join(carpeta, construccion);
  const [compilador, opciones] = ordenes(construccion, lenguaje);
  let avisos: readonly Aviso[];
  try {
    const compilacion = await ejecutar(
      compilador,
      [...opciones, join(carpeta, archivo), join(carpeta, `arnes.${extension}`), '-o', binario],
      { timeout: 60_000 },
    );
    avisos = leerAvisos(compilacion.stderr, archivo);
  } catch (error) {
    const mensaje = error instanceof Error && 'stderr' in error ? String(error.stderr) : String(error);
    return {
      construccion,
      errores: mensaje.split('\n').filter((linea) => linea.includes('error')),
      avisos: leerAvisos(mensaje, archivo),
      salida: '',
      codigo: null,
      informe: null,
      linea: null,
      fuga: null,
    };
  }
  const { salida, errores, codigo } = await correrBinario(binario);
  return { construccion, errores: null, avisos, salida, codigo, ...leerInforme(errores, archivo) };
}

/** Las observaciones de todas las construcciones, en el orden de `CONSTRUCCIONES`. */
export async function observar(
  fuente: string,
  lenguaje: 'c' | 'cpp',
  carpeta: string,
  construcciones: readonly Construccion[] = CONSTRUCCIONES,
): Promise<readonly Observacion[]> {
  await mkdir(carpeta, { recursive: true });
  const extension = lenguaje === 'c' ? 'c' : 'cpp';
  await writeFile(join(carpeta, `programa.${extension}`), fuente);
  await writeFile(join(carpeta, `arnes.${extension}`), ARNES);
  const observaciones: Observacion[] = [];
  for (const construccion of construcciones) {
    observaciones.push(await observarCon(construccion, lenguaje, carpeta));
  }
  await rm(carpeta, { recursive: true, force: true });
  return observaciones;
}

/** Versiones de los compiladores, para dejarlas escritas junto a las evidencias. */
export async function versiones(): Promise<{ readonly gcc: string; readonly clang: string }> {
  const primera = async (orden: string) => (await ejecutar(orden, ['--version'])).stdout.split('\n')[0] ?? '';
  return { gcc: await primera('gcc'), clang: await primera('clang') };
}
