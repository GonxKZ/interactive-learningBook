/**
 * Contrasta la mesa `errores` con los sanitizadores de esta máquina: los mismos programas en los dos, y se
 * compara lo que contesta cada instrucción. Direcciones, bytes de sombra, valores leídos, avisos y fugas.
 *
 * Uso: node pruebas/lab04/errores/medir.ts [programas]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EleccionDeProteccion } from '#dominio/laboratorios/lab04/errores/protecciones.ts';
import type { Instruccion } from '#dominio/laboratorios/lab04/errores/programa.ts';
import { escribirPrograma, generarPrograma, predecir, programasDeLasEscenas } from './historias.ts';

const SEMILLA = 4425;
const PROGRAMAS = Number(process.argv[2] ?? 400);
/** Los primeros se guardan enteros, para que la integración continua los repita sin compilar nada. */
const GUARDADOS = 40;

interface Prueba {
  readonly nombre: string;
  readonly compilador: readonly [string, ...string[]];
  readonly entorno: Readonly<Record<string, string>>;
  readonly eleccion: EleccionDeProteccion;
}
/** Sin nombres de función en los avisos: buscarlos arranca otro programa cada vez, y aquí no se leen. */
const FUGAS = {
  ASAN_OPTIONS: 'symbolize=0:detect_leaks=1',
  LSAN_OPTIONS: 'symbolize=0:use_stacks=0:use_registers=0',
};
const PRUEBAS: readonly Prueba[] = [
  { nombre: 'confiado', compilador: ['gcc', '-DCONFIADO'], entorno: {}, eleccion: { clase: 'nada' } },
  {
    nombre: 'asan-gcc',
    compilador: ['gcc', '-fsanitize=address', '-fno-builtin'],
    entorno: FUGAS,
    eleccion: { clase: 'sombra', cuarentena: true },
  },
  {
    nombre: 'asan-clang',
    compilador: ['clang', '-fsanitize=address', '-fno-builtin'],
    entorno: FUGAS,
    eleccion: { clase: 'sombra', cuarentena: true },
  },
  {
    nombre: 'asan-sin-cuarentena',
    compilador: ['gcc', '-fsanitize=address', '-fno-builtin'],
    entorno: {
      ...FUGAS,
      ASAN_OPTIONS: `${FUGAS.ASAN_OPTIONS}:quarantine_size_mb=0:thread_local_quarantine_size_kb=0`,
    },
    eleccion: { clase: 'sombra', cuarentena: false },
  },
  {
    nombre: 'msan',
    compilador: ['clang', '-fsanitize=memory', '-fno-builtin'],
    entorno: { MSAN_OPTIONS: 'symbolize=0' },
    eleccion: { clase: 'valores' },
  },
];

const primeraLinea = (orden: string): string =>
  execFileSync(orden, ['--version'], { encoding: 'utf8' }).trim().split('\n')[0] ?? '';

/**
 * Pide un bloque de cada clase de tamaño. Va el primero, y con él se sabe en qué trozo empieza cada región:
 * antes de `main` el proceso ya ha pedido memoria, y en las clases de 48 y de 112 bytes de AddressSanitizer
 * el primer trozo está ocupado. La mesa empieza con todas las regiones sin estrenar.
 */
const REGLA: readonly Instruccion[] = [8, 24, 40, 56, 72, 80, 96].map((bytes) => ({
  tipo: 'pedir',
  variable: 'a',
  bytes,
}));
const DIRECCION = /(?<![0-9a-f=])[0-9a-f]{12}(?![0-9a-f])/gu;
const BYTES_DE_REGION = 2 ** 36;
const regionDe = (direccion: number): number => Math.floor(direccion / BYTES_DE_REGION);
const direccionesDe = (linea: string): readonly number[] =>
  Array.from(linea.matchAll(DIRECCION), ([una]) => Number.parseInt(una, 16));

/** Lleva las direcciones de cada región a las de la mesa, según dónde haya caído la regla en cada una. */
function normalizar(lineas: readonly string[], reglaReal: string, reglaDeLaMesa: string): readonly string[] {
  const deLaMesa = direccionesDe(reglaDeLaMesa);
  const saltos = new Map<number, number>();
  direccionesDe(reglaReal).forEach((real, indice) => {
    const region = regionDe(real);
    if (!saltos.has(region)) saltos.set(region, real - (deLaMesa[indice] ?? Number.NaN));
  });
  const llevar = (una: string): string => {
    const real = Number.parseInt(una, 16);
    return (real - (saltos.get(regionDe(real)) ?? Number.NaN)).toString(16);
  };
  return lineas.map((linea) => linea.replaceAll(DIRECCION, llevar));
}

const deLasEscenas = programasDeLasEscenas();
const programas = [
  ...deLasEscenas,
  ...Array.from({ length: PROGRAMAS }, (_, indice) => generarPrograma(SEMILLA + indice)),
];
const entrada = [REGLA, ...programas].map((programa) => `${escribirPrograma(programa)}\n`).join('');
const fuente = fileURLToPath(new URL('interprete.c', import.meta.url));

const carpeta = mkdtempSync(join(tmpdir(), 'lab04-errores-'));
let distintas = 0;
const medidas: Record<string, readonly string[]> = {};
const avisos: Record<string, number> = {};
try {
  for (const { nombre, compilador, entorno, eleccion } of PRUEBAS) {
    const [orden, ...opciones] = compilador;
    const binario = join(carpeta, nombre);
    execFileSync(orden, ['-O1', '-Wall', ...opciones, fuente, '-o', binario]);
    const salida = execFileSync(binario, {
      input: entrada,
      encoding: 'utf8',
      maxBuffer: 2 ** 30,
      env: { ...process.env, ...entorno },
    });
    const esperadas = programas.map((programa) => predecir(programa, eleccion));
    const [regla = '', ...sinLlevar] = salida
      .trimEnd()
      .split('\n')
      .map((linea) => linea.trim());
    const reales = normalizar(sinLlevar, regla, predecir(REGLA, eleccion));
    let suyas = 0;
    esperadas.forEach((esperada, indice) => {
      const real = reales[indice] ?? '';
      for (const [aviso] of real.matchAll(/![A-Za-z-]+|\b(?:in)?directa(?=:)/gu)) {
        avisos[`${nombre} ${aviso}`] = (avisos[`${nombre} ${aviso}`] ?? 0) + 1;
      }
      if (real === esperada) return;
      suyas += 1;
      if (suyas <= 4) {
        process.stderr.write(
          `${nombre} ${indice}: ${escribirPrograma(programas[indice] ?? [])}\n  mesa: ${esperada}\n  real: ${real}\n`,
        );
      }
    });
    distintas += suyas;
    medidas[nombre] = reales.slice(0, deLasEscenas.length + GUARDADOS);
    process.stdout.write(`${nombre}: distintas=${suyas} de ${programas.length}\n`);
  }
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}
process.stdout.write(`${JSON.stringify(avisos, null, 2)}\n`);
if (distintas === 0) {
  const resumen = {
    semilla: SEMILLA,
    programas: PROGRAMAS,
    distintas,
    gcc: primeraLinea('gcc'),
    clang: primeraLinea('clang'),
    avisos,
    medidas,
  };
  writeFileSync(new URL('contraste.json', import.meta.url), `${JSON.stringify(resumen, null, 2)}\n`);
} else process.exitCode = 1;
