/**
 * Contraste de la mesa `fuera-de-orden`. Se repite con `node pruebas/lab02/fuera-de-orden/contrastar.ts`.
 * Necesita GCC, `llvm-mca` y, para que la tercera columna tenga sentido, un procesador Zen 4.
 *
 * 1. Programas al azar: el núcleo, con 64 configuraciones distintas, tiene que dejar los mismos registros, la
 *    misma memoria y la misma parada que el segundo intérprete, que se escribió sin mirar este.
 * 2. Los cuadros de las fuentes, ciclo a ciclo (`cuadros.ts`).
 * 3. Los ciclos por vuelta de once bucles (`bucles.ts`) en el núcleo con cifras de Zen 4, en `llvm-mca` y en
 *    la máquina (`medir.c`).
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import {
  CACHE_PEQUENA,
  NUCLEO_PEQUENO,
  NUCLEO_ZEN4,
} from '#dominio/laboratorios/lab02/fuera-de-orden/configuraciones.ts';
import type { Nucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/configuraciones.ts';
import { valoresRetirados } from '#dominio/laboratorios/lab02/fuera-de-orden/nucleo.ts';
import { PREVISIONES } from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import type { EstadoDeNucleo } from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import { BYTES_DE_DATOS, LIMITE_DE_PASOS, generarCaso } from '../riscv/generador.ts';
import { ejecutarBinario } from '../riscv/interprete-independiente.ts';
import { BUCLES, enRiscv, enX86 } from './bucles.ts';
import type { Bucle } from './bucles.ts';
import { CUADROS, correrHastaElFinal, diferenciasDelCuadro } from './cuadros.ts';

export const SEMILLA = 20261222;
export const CONFIGURACIONES = 64;
const CASOS = 1280;
const LIMITE_DE_CICLOS = 400_000;
const AQUI = import.meta.dirname;

const MINIMO: Nucleo = {
  ...NUCLEO_PEQUENO,
  anchura: 1,
  retiro: 1,
  bufer: 4,
  estaciones: { x: 2, f: 1 },
  cargas: 1,
  almacenamientos: 1,
  fisicos: { x: 34, f: 33 },
};
const TAMANOS: readonly Nucleo[] = [
  MINIMO,
  NUCLEO_PEQUENO,
  { ...NUCLEO_PEQUENO, anchura: 3, demora: 2, cache: CACHE_PEQUENA, esperas: [2, 25] },
  NUCLEO_ZEN4,
];

/** La configuración número `indice`, de 0 a 63: cada opción se elige con una cifra. */
export function configuracionNumero(indice: number): Nucleo {
  return {
    ...(TAMANOS[indice % 4] ?? MINIMO),
    prevision: PREVISIONES[Math.floor(indice / 4) % 4] ?? 'no-se-toma',
    enOrden: Math.floor(indice / 16) % 2 === 1,
    renombrado: Math.floor(indice / 32) % 2 === 0,
  };
}

export interface Comparacion {
  readonly fin: EstadoDeNucleo;
  readonly diferencias: readonly string[];
}

export function compararCaso(semilla: number, indice: number): Comparacion {
  const { fuente, datos } = generarCaso(semilla, indice);
  const ensamblado = ensamblar(fuente);
  if (!ensamblado.correcto) throw new Error(`El caso ${String(indice)} no se puede ensamblar`);
  const palabras = ensamblado.programa.instrucciones.map(({ palabra }) => palabra);
  const otro = ejecutarBinario(palabras, datos, BYTES_DE_DATOS, LIMITE_DE_PASOS);
  const nucleo = configuracionNumero(indice % CONFIGURACIONES);
  const fin = correrHastaElFinal(
    { ...nucleo, programa: fuente, datos, bytesDeDatos: BYTES_DE_DATOS },
    LIMITE_DE_CICLOS,
  );
  const iguales: Readonly<Record<string, boolean>> = {
    parada: JSON.stringify(fin.parada) === JSON.stringify(otro.parada),
    retiradas: fin.cuentas.retiradas === otro.retiradas,
    x: JSON.stringify(valoresRetirados(fin, 'x')) === JSON.stringify(otro.x),
    f: JSON.stringify(valoresRetirados(fin, 'f')) === JSON.stringify(otro.f),
    memoria: JSON.stringify(fin.memoria.paginas.flat()) === JSON.stringify(otro.memoria),
  };
  return { fin, diferencias: Object.keys(iguales).filter((que) => iguales[que] === false) };
}

const VUELTAS = 200;

/** Ciclos por vuelta en nuestro núcleo, sin contar lo que tarda en arrancar. */
export function enElModelo(bucle: Bucle): number {
  const ciclosDe = (vueltas: number): number =>
    correrHastaElFinal(
      {
        ...NUCLEO_ZEN4,
        programa: enRiscv(bucle, vueltas),
        // La primera palabra se apunta a sí misma, para seguir punteros sin salir de la caché.
        datos: [0x2000, 11, 22, 33],
        registros: [
          { banco: 'x', numero: 8, valor: 0x2000 },
          { banco: 'x', numero: 9, valor: 0x2004 },
          { banco: 'x', numero: 10, valor: 1_000_003 },
          { banco: 'x', numero: 11, valor: 3 },
          { banco: 'x', numero: 15, valor: 1 },
          { banco: 'f', numero: 0, valor: 0x3f800000 },
          { banco: 'f', numero: 1, valor: 0x3f000000 },
        ],
      },
      LIMITE_DE_CICLOS,
    ).ciclo;
  return (ciclosDe(2 * VUELTAS) - ciclosDe(VUELTAS)) / VUELTAS;
}

const ejecutar = (orden: string, argumentos: readonly string[], entrada = ''): string =>
  execFileSync(orden, argumentos, {
    encoding: 'utf8',
    input: entrada,
    stdio: ['pipe', 'pipe', 'inherit'],
  });

function enLlvm(bucle: Bucle): number {
  const texto = `${enX86(bucle, '.Lbucle').join('\n')}\n`;
  const ciclosDe = (vueltas: number): number => {
    const informe = ejecutar(
      'llvm-mca',
      ['-mtriple=x86_64', '-mcpu=znver4', `-iterations=${String(vueltas)}`],
      texto,
    );
    const hallado = /^Total Cycles:\s+(\d+)/mu.exec(informe);
    if (hallado?.[1] === undefined) throw new Error('llvm-mca no dice cuántos ciclos');
    return Number(hallado[1]);
  };
  return (ciclosDe(2000) - ciclosDe(1000)) / 1000;
}

const Medidas = z.record(z.string(), z.number());

/** Una función por bucle, con los registros preparados: el número de vueltas llega en `edi`. */
function enEnsamblador(): string {
  const guardados = ['rbx', 'r12', 'r13', 'r14'];
  const uno = ['eax', 'ebx', 'edx', 'edi', 'r8d', 'r9d', 'r10d', 'r11d', 'r14d'];
  const funciones = BUCLES.flatMap((bucle, orden) => [
    '.p2align 6',
    `funcion_${String(orden)}:`,
    ...guardados.map((registro) => `push %${registro}`),
    'movl %edi, %ecx',
    'movq %rsi, %r12',
    'leaq 8(%rsi), %r13',
    ...uno.map((registro) => `movl $1, %${registro}`),
    'movl $3, %esi',
    'movl $0x3f000000, %eax',
    'movd %eax, %xmm14',
    'movl $0x3f800000, %eax',
    ...Array.from({ length: 7 }, (_, cual) => `movd %eax, %xmm${String(cual)}`),
    'movd %eax, %xmm15',
    'movl $1000003, %eax',
    '.p2align 6',
    ...enX86(bucle, '1').map((linea) => linea.replace(/^jnz 1$/u, 'jnz 1b')),
    ...guardados.toReversed().map((registro) => `pop %${registro}`),
    'ret',
  ]);
  return `${[
    '.text',
    ...funciones,
    '.section .data.rel.ro, "aw"',
    '.globl bucles, nombres, cuantos',
    '.p2align 3',
    'bucles:',
    ...BUCLES.map((_, orden) => `.quad funcion_${String(orden)}`),
    'nombres:',
    ...BUCLES.map((_, orden) => `.quad nombre_${String(orden)}`),
    `cuantos: .long ${String(BUCLES.length)}`,
    ...BUCLES.map(({ id }, orden) => `nombre_${String(orden)}: .asciz "${id}"`),
    '.section .note.GNU-stack, "", @progbits',
  ].join('\n')}\n`;
}

/** Compila los once bucles con `medir.c` y devuelve los ciclos por vuelta de cada uno. */
function enLaMaquina(): Readonly<Record<string, number>> {
  const carpeta = mkdtempSync(path.join(tmpdir(), 'estratos-nucleo-'));
  try {
    const en = (nombre: string): string => path.join(carpeta, nombre);
    writeFileSync(en('bucles.S'), enEnsamblador());
    ejecutar('gcc', [
      '-O2',
      '-Wall',
      '-Wextra',
      '-Werror',
      path.join(AQUI, 'medir.c'),
      en('bucles.S'),
      '-o',
      en('medir'),
    ]);
    return Medidas.parse(JSON.parse(ejecutar(en('medir'), [])));
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

const redondear = (numero: number): number => Math.round(numero * 100) / 100;
const seAparta = (nuestro: number, otro: number): boolean => Math.abs(otro - nuestro) / nuestro > 0.1;
const procesador = (): string =>
  /^model name\s*:\s*(.*)$/mu.exec(readFileSync('/proc/cpuinfo', 'utf8'))?.[1] ?? 'desconocido';

function contrastar(): void {
  let instrucciones = 0;
  let ciclos = 0;
  let tiradas = 0;
  const distintos: string[] = [];
  for (let indice = 0; indice < CASOS; indice += 1) {
    const { fin, diferencias } = compararCaso(SEMILLA, indice);
    instrucciones += fin.cuentas.retiradas;
    tiradas += fin.cuentas.tiradas;
    ciclos += fin.ciclo;
    if (diferencias.length > 0) distintos.push(`caso ${String(indice)}: ${diferencias.join(', ')}`);
  }
  const cuadros = CUADROS.map((cuadro) => ({
    fuente: cuadro.fuente,
    describe: cuadro.describe,
    diferencias: diferenciasDelCuadro(cuadro),
    ...(cuadro.nota === undefined ? {} : { nota: cuadro.nota }),
  }));
  const medidas = enLaMaquina();
  const bucles = BUCLES.map((bucle) => {
    const modelo = redondear(enElModelo(bucle));
    const llvm = redondear(enLlvm(bucle));
    const maquina = redondear(medidas[bucle.id] ?? 0);
    return {
      id: bucle.id,
      que: bucle.que,
      modelo,
      llvm,
      maquina,
      seAparta: seAparta(modelo, llvm) || seAparta(modelo, maquina),
      ...(bucle.porque === undefined ? {} : { porque: bucle.porque }),
    };
  });
  const [llvm = ''] = /LLVM version .*/u.exec(ejecutar('llvm-mca', ['--version'])) ?? [];
  const [gcc = ''] = ejecutar('gcc', ['--version']).split('\n');
  const resumen = {
    orden: 'node pruebas/lab02/fuera-de-orden/contrastar.ts',
    contra: 'pruebas/lab02/riscv/interprete-independiente.ts',
    semilla: SEMILLA,
    casos: CASOS,
    configuraciones: CONFIGURACIONES,
    instrucciones,
    tiradas,
    ciclos,
    distintos,
    cuadros,
    procesador: procesador(),
    llvm,
    gcc,
    bucles,
  };
  writeFileSync(path.join(AQUI, 'resultados.json'), `${JSON.stringify(resumen, null, 2)}\n`);
  const sinExplicar = bucles.filter(({ seAparta: lejos, porque }) => lejos && porque === undefined);
  process.stdout.write(
    `${[
      `${String(CASOS)} programas, ${String(instrucciones)} instrucciones, ${String(tiradas)} tiradas y ${String(ciclos)} ciclos: ${String(distintos.length)} distintos.`,
      ...distintos.slice(0, 5),
      ...cuadros.map(
        ({ fuente, diferencias }) =>
          `${fuente}: ${diferencias.length === 0 ? 'igual' : diferencias.join('; ')}`,
      ),
      ...bucles.map(
        ({ id, modelo, llvm: suyo, maquina, seAparta: lejos }) =>
          `${lejos ? '≠' : '='} ${id}: ${String(modelo)}, llvm-mca ${String(suyo)}, máquina ${String(maquina)}`,
      ),
    ].join('\n')}\n`,
  );
  if (
    distintos.length > 0 ||
    cuadros.some(({ diferencias }) => diferencias.length > 0) ||
    sinExplicar.length > 0
  )
    process.exitCode = 1;
}

if (process.argv[1] !== undefined && import.meta.filename === process.argv[1]) contrastar();
