/**
 * Compila y ejecuta la función de la mesa en los seis lenguajes, con todo lo que se puede preparar en ella, y
 * guarda en `medidas.json` cuándo se queja cada uno, qué líneas señala y qué dice.
 *
 *     node pruebas/lab06/cuando-se-queja/medir.ts
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { programaDe } from '#dominio/laboratorios/lab06/cuando-se-queja/codigo.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';
import { CASOS } from './casos.ts';
import type { Medida, Medidas } from './medidas.ts';

const carpeta = mkdtempSync(join(tmpdir(), 'lab06-quejas-'));
const TSC = join(import.meta.dirname, '../../../node_modules/.bin/tsc');

interface Vuelta {
  readonly bien: boolean;
  readonly salida: string;
  readonly quejas: string;
}
function correr(orden: string, ...argumentos: readonly string[]): Vuelta {
  const { status, stdout, stderr, error } = spawnSync(orden, argumentos, {
    cwd: carpeta,
    encoding: 'utf8',
    env: { ...process.env, LC_ALL: 'C', NO_COLOR: '1' },
  });
  if (error !== undefined) throw error;
  return { bien: status === 0, salida: stdout, quejas: stderr.replaceAll(`${carpeta}/`, '') };
}

interface Herramienta {
  readonly archivo: string;
  readonly version: readonly [string, ...string[]];
  readonly compila: () => Vuelta;
  readonly ejecuta: () => Vuelta;
  /** Dónde está el número de línea en lo que escribe. */
  readonly linea: RegExp;
  /** Lo que se enseña del error: su primera línea y, si no basta, la que dice qué falta. */
  readonly titular: readonly RegExp[];
}
const gcc: Herramienta = {
  archivo: 'caso.cpp',
  version: ['g++', '--version'],
  compila: () => correr('g++', '-std=c++23', '-o', 'caso', 'caso.cpp'),
  ejecuta: () => correr('./caso'),
  linea: /^caso\.cpp:(\d+):\d+: error: /gmu,
  titular: [/^caso\.cpp:\d+:\d+: (error: .*)$/mu, /: note: (the required expression .*)$/mu],
};
const HERRAMIENTAS: Readonly<Record<Lenguaje, Herramienta>> = {
  cpp: gcc,
  conceptos: gcc,
  rust: {
    archivo: 'caso.rs',
    version: ['rustc', '--version'],
    compila: () => correr('rustc', '--edition=2024', '-o', 'caso', 'caso.rs'),
    ejecuta: () => correr('./caso'),
    linea: /^error(?:\[E\d+\])?: .*\n\s*--> caso\.rs:(\d+):/gmu,
    titular: [/^(error\[E\d+\]: .*)$/mu],
  },
  java: {
    archivo: 'Caso.java',
    version: ['javac', '--version'],
    compila: () => correr('javac', 'Caso.java'),
    ejecuta: () => correr('java', '-cp', '.', 'Caso'),
    linea: /^Caso\.java:(\d+): error: /gmu,
    titular: [/^Caso\.java:\d+: (error: .*)$/mu, /^ +((?:symbol|reason): .*)$/mu],
  },
  typescript: {
    archivo: 'caso.ts',
    version: [TSC, '--version'],
    // `tsc` escribe sus errores por la salida normal.
    compila: () => {
      const vuelta = correr(
        TSC,
        '--strict',
        '--noEmit',
        '--target',
        'es2024',
        '--pretty',
        'false',
        'caso.ts',
      );
      return { ...vuelta, quejas: vuelta.salida };
    },
    ejecuta: () => correr('node', 'caso.ts'),
    linea: /^caso\.ts\((\d+),\d+\): error /gmu,
    titular: [/^caso\.ts\(\d+,\d+\): (error TS\d+: .*)$/mu],
  },
  python: {
    archivo: 'caso.py',
    version: ['python3', '--version'],
    compila: () => correr('python3', '-m', 'py_compile', 'caso.py'),
    ejecuta: () => correr('python3', 'caso.py'),
    linea: /^ {2}File ".*caso\.py", line (\d+), in mayor$/gmu,
    titular: [/^(\w+Error: .*)$/mu],
  },
};

const hechas = new Map<string, Vuelta>();
/** Compila un programa. Si es de los que solo se compilan, el mismo texto no se compila dos veces. */
function compilar(lenguaje: Lenguaje, programa: string, seEjecuta: boolean): Vuelta {
  const clave = `${lenguaje}\n${programa}`;
  const sabida = hechas.get(clave);
  if (sabida !== undefined && !(sabida.bien && seEjecuta)) return sabida;
  const { archivo, compila } = HERRAMIENTAS[lenguaje];
  writeFileSync(join(carpeta, archivo), programa);
  const vuelta = compila();
  hechas.set(clave, vuelta);
  return vuelta;
}

/** Los mensajes enteros, sin repetir. */
const mensajes: string[] = [];
function guardar(mensaje: string): number {
  const cual = mensajes.indexOf(mensaje);
  return cual === -1 ? mensajes.push(mensaje) - 1 : cual;
}

function queja(
  lenguaje: Lenguaje,
  momento: 'compilar' | 'usar' | 'ejecutar',
  programa: string,
  { quejas, salida }: Vuelta,
): Medida {
  const { linea, titular } = HERRAMIENTAS[lenguaje];
  const lineas = [...quejas.matchAll(linea)].map(([, numero]) => Number(numero));
  const escritas = programa.split('\n');
  return {
    momento,
    senala: [...new Set(lineas)].sort((a, b) => a - b).map((numero) => (escritas[numero - 1] ?? '').trim()),
    mensaje: titular
      .flatMap((parte) => parte.exec(quejas)?.[1] ?? [])
      .join(' … ')
      .replaceAll(/ {2,}/gu, ' '),
    largo: quejas.trimEnd().split('\n').length,
    entero: guardar(quejas.trimEnd()),
    salida: momento === 'ejecutar' ? salida : '',
  };
}

function medir({ lenguaje, configuracion }: (typeof CASOS)[number]): Medida {
  const sola = programaDe(lenguaje, configuracion, false);
  const definida = compilar(lenguaje, sola, false);
  if (!definida.bien) return queja(lenguaje, 'compilar', sola, definida);
  const entero = programaDe(lenguaje, configuracion, true);
  const usada = compilar(lenguaje, entero, true);
  if (!usada.bien) return queja(lenguaje, 'usar', entero, usada);
  const { ejecuta } = HERRAMIENTAS[lenguaje];
  const vuelta = ejecuta();
  if (!vuelta.bien) return queja(lenguaje, 'ejecutar', entero, vuelta);
  return { momento: null, senala: [], mensaje: '', largo: 0, entero: null, salida: vuelta.salida };
}

const casos = CASOS.map(medir);
const medidas: Medidas = {
  herramientas: [
    ...new Set(
      Object.values(HERRAMIENTAS).map(({ version: [orden, ...resto] }) => {
        const { salida, quejas } = correr(orden, ...resto);
        return (salida === '' ? quejas : salida).split('\n')[0] ?? '';
      }),
    ),
  ],
  mensajes,
  casos,
};
rmSync(carpeta, { recursive: true });
writeFileSync(new URL('medidas.json', import.meta.url), `${JSON.stringify(medidas, null, 1)}\n`);
process.stdout.write(`${medidas.herramientas.join('; ')}\n`);
for (const [cual, { lenguaje, configuracion }] of CASOS.entries()) {
  const medida = medidas.casos[cual];
  if (medida === undefined) continue;
  const { pide, tipo, empatan } = configuracion;
  process.stdout.write(
    `${[lenguaje, pide, tipo, empatan ? 'empatan' : 'distintos', medida.momento ?? 'bien', medida.largo, medida.senala.join(' | '), medida.mensaje || JSON.stringify(medida.salida)].join(' · ')}\n`,
  );
}
