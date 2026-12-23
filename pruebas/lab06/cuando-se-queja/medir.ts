/**
 * Compila y ejecuta la función de la mesa en los seis lenguajes, con todo lo que se puede preparar en ella, y
 * guarda en `medidas/`, en un archivo por lenguaje, cuándo se queja cada uno, qué líneas señala y qué dice. Que el
 * compilador se queje no basta para no ejecutarlo: se mira si ha quedado algo que se pueda ejecutar.
 *
 *     node pruebas/lab06/cuando-se-queja/medir.ts [lenguajes]
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { programaDe } from '#dominio/laboratorios/lab06/cuando-se-queja/codigo.ts';
import { LENGUAJES } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';
import { CONFIGURACIONES } from './casos.ts';
import type { Medida, Medidas, QuejaMedida } from './medidas.ts';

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

/**
 * Lo que dice `tsc` de cada programa. Van todos juntos, cada uno en su archivo, porque arrancarlo cuesta más que
 * comprobarlos. Escribe sus errores por la salida normal.
 */
function comprobarTodos(): ReadonlyMap<string, Vuelta> {
  const programas = CONFIGURACIONES.flatMap((configuracion) =>
    [false, true].map((conLlamada) => programaDe('typescript', configuracion, conLlamada)),
  );
  const archivos = programas.map((programa, cual) => {
    writeFileSync(join(carpeta, `todos-${cual}.ts`), programa);
    return `todos-${cual}.ts`;
  });
  const { salida } = correr(
    TSC,
    ...['--strict', '--noEmit', '--target', 'es2024', '--pretty', 'false'],
    ...archivos,
  );
  const errores = salida.split(/^(?=todos-\d+\.ts\()/mu);
  return new Map(
    programas.map((programa, cual) => {
      const quejas = errores
        .filter((error) => error.startsWith(`todos-${cual}.ts(`))
        .map((error) => error.replace(/^todos-\d+/u, 'caso'))
        .join('');
      return [programa, { bien: quejas === '', salida: '', quejas }];
    }),
  );
}
let comprobados: ReadonlyMap<string, Vuelta> | null = null;
function comprobar(programa: string): Vuelta {
  comprobados ??= comprobarTodos();
  const vuelta = comprobados.get(programa);
  if (vuelta === undefined) throw new Error('Hay un programa que no se ha comprobado.');
  return vuelta;
}

interface Herramienta {
  readonly archivo: string;
  /** Lo que hace falta para ejecutarlo. En TypeScript y en Python es el mismo archivo. */
  readonly ejecutable: string;
  /** Las órdenes que dicen la versión de cada herramienta que interviene. */
  readonly versiones: readonly (readonly [string, ...string[]])[];
  /** Compila el programa que hay en el archivo. */
  readonly compila: (programa: string) => Vuelta;
  readonly ejecuta: () => Vuelta;
  /** Dónde está el número de línea en lo que escribe, al compilar o al ejecutar. */
  readonly linea: RegExp;
  /** Lo que se enseña del error: su primera línea y, si no basta, la que dice qué falta. */
  readonly titular: readonly RegExp[];
}
const gcc: Herramienta = {
  archivo: 'caso.cpp',
  ejecutable: 'caso',
  versiones: [['g++', '--version']],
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
    ejecutable: 'caso',
    versiones: [['rustc', '--version']],
    compila: () => correr('rustc', '--edition=2024', '-o', 'caso', 'caso.rs'),
    ejecuta: () => correr('./caso'),
    linea: /^error(?:\[E\d+\])?: .*\n\s*--> caso\.rs:(\d+):/gmu,
    titular: [/^(error\[E\d+\]: .*)$/mu],
  },
  java: {
    archivo: 'Caso.java',
    ejecutable: 'Caso.class',
    versiones: [['javac', '--version']],
    compila: () => correr('javac', 'Caso.java'),
    ejecuta: () => correr('java', '-cp', '.', 'Caso'),
    linea: /^Caso\.java:(\d+): error: /gmu,
    titular: [/^Caso\.java:\d+: (error: .*)$/mu, /^ +((?:symbol|reason): .*)$/mu],
  },
  typescript: {
    archivo: 'caso.ts',
    ejecutable: 'caso.ts',
    versiones: [
      [TSC, '--version'],
      ['node', '--version'],
    ],
    compila: comprobar,
    ejecuta: () => correr('node', 'caso.ts'),
    linea: /^(?:caso\.ts\(| +at mayor \(file:\/\/caso\.ts:)(\d+)/gmu,
    titular: [/^(?:caso\.ts\(\d+,\d+\): )?((?:error TS\d+|TypeError): .*)$/mu],
  },
  python: {
    archivo: 'caso.py',
    ejecutable: 'caso.py',
    versiones: [['python3', '--version']],
    compila: () => correr('python3', '-m', 'py_compile', 'caso.py'),
    ejecuta: () => correr('python3', 'caso.py'),
    linea: /^ {2}File ".*caso\.py", line (\d+), in mayor$/gmu,
    titular: [/^(\w+Error: .*)$/mu],
  },
};

interface Compilada extends Vuelta {
  /** Si ha quedado algo que se pueda ejecutar. */
  readonly seEjecuta: boolean;
}
function compilar(lenguaje: Lenguaje, programa: string): Compilada {
  const { archivo, ejecutable, compila } = HERRAMIENTAS[lenguaje];
  rmSync(join(carpeta, ejecutable), { force: true });
  writeFileSync(join(carpeta, archivo), programa);
  const vuelta = compila(programa);
  return { ...vuelta, seEjecuta: existsSync(join(carpeta, ejecutable)) };
}

/** Hace algo una vez con cada texto. Hay lenguajes que no escriben lo que se pide, y su programa se repite. */
function unaVez<Hecho>(hacer: (lenguaje: Lenguaje, ...programas: readonly string[]) => Hecho): typeof hacer {
  const hechos = new Map<string, Hecho>();
  return (lenguaje, ...programas) => {
    const clave = JSON.stringify([lenguaje, ...programas]);
    const hecho = hechos.get(clave) ?? hacer(lenguaje, ...programas);
    hechos.set(clave, hecho);
    return hecho;
  };
}

/** Una queja con todo lo que se dijo, que después se guarda aparte. */
type Dicha = Omit<QuejaMedida, 'entero'> & { readonly texto: string };

function queja(lenguaje: Lenguaje, momento: QuejaMedida['momento'], programa: string, quejas: string): Dicha {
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
    texto: quejas.trimEnd(),
  };
}

/** Las líneas que no estaban ya en lo que se dijo antes. */
function sinRepetir(quejas: string, antes: string): string {
  const dichas = new Set(antes.split('\n'));
  return quejas
    .split('\n')
    .filter((linea) => !dichas.has(linea))
    .join('\n');
}

interface Probada {
  readonly quejas: readonly Dicha[];
  readonly salida: string;
}
const definir = unaVez((lenguaje, sola = '') => compilar(lenguaje, sola));

const probar = unaVez((lenguaje, sola = '', entero = ''): Probada => {
  const quejas: Dicha[] = [];
  const definida = definir(lenguaje, sola);
  if (!definida.bien) quejas.push(queja(lenguaje, 'compilar', sola, definida.quejas));
  if (!definida.seEjecuta) return { quejas, salida: '' };
  const usada = compilar(lenguaje, entero);
  const nuevas = definida.bien ? usada.quejas : sinRepetir(usada.quejas, definida.quejas);
  if (!usada.bien && nuevas !== '') quejas.push(queja(lenguaje, 'usar', entero, nuevas));
  if (!usada.seEjecuta) return { quejas, salida: '' };
  const vuelta = HERRAMIENTAS[lenguaje].ejecuta();
  if (!vuelta.bien) quejas.push(queja(lenguaje, 'ejecutar', entero, vuelta.quejas));
  return { quejas, salida: vuelta.salida };
});

/** La primera línea de lo que dice una herramienta de sí misma. */
function versionDe([orden, ...resto]: readonly [string, ...string[]]): string {
  const { salida, quejas } = correr(orden, ...resto);
  return (salida === '' ? quejas : salida).split('\n')[0] ?? '';
}

function medir(lenguaje: Lenguaje): Medidas {
  const mensajes: string[] = [];
  const guardar = (texto: string): number => {
    const cual = mensajes.indexOf(texto);
    return cual === -1 ? mensajes.push(texto) - 1 : cual;
  };
  const casos = CONFIGURACIONES.map((configuracion): Medida => {
    const [sola, entero] = [false, true].map((conLlamada) => programaDe(lenguaje, configuracion, conLlamada));
    const { quejas, salida } = probar(lenguaje, sola ?? '', entero ?? '');
    return { quejas: quejas.map(({ texto, ...dicha }) => ({ ...dicha, entero: guardar(texto) })), salida };
  });
  const versiones = HERRAMIENTAS[lenguaje].versiones.map(versionDe);
  return { herramientas: versiones, mensajes, casos };
}

mkdirSync(new URL('medidas/', import.meta.url), { recursive: true });
const pedidos = process.argv.slice(2);
for (const lenguaje of LENGUAJES.filter((uno) => pedidos.length === 0 || pedidos.includes(uno))) {
  const medidas = medir(lenguaje);
  writeFileSync(
    new URL(`medidas/${lenguaje}.json`, import.meta.url),
    `${JSON.stringify(medidas, null, 2)}\n`,
  );
  process.stdout.write(`${lenguaje}: ${medidas.herramientas.join('; ')}\n`);
  for (const [cual, { pide, tipo, empatan }] of CONFIGURACIONES.entries()) {
    const { quejas = [], salida = '' } = medidas.casos[cual] ?? {};
    const dichas = quejas.map(({ momento, largo, senala, mensaje }) =>
      [momento, largo, senala.join(' | '), mensaje].join(' · '),
    );
    process.stdout.write(
      `  ${[pide, tipo, empatan ? 'empatan' : 'distintos', ...dichas, JSON.stringify(salida)].join(' · ')}\n`,
    );
  }
}
rmSync(carpeta, { recursive: true });
