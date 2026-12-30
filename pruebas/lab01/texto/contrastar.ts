/**
 * Contraste de la mesa `texto` con la realidad. Una orden, desde la raíz del repositorio, en una máquina con
 * Linux, GCC y Python 3:
 *
 *     nice -n 10 node pruebas/lab01/texto/contrastar.ts [--ampliado 3000000]
 *
 * - **Escribir.** Los 1 114 112 puntos en UTF-8, UTF-16 y Latin-1, con `str.encode` de CPython.
 * - **Leer.** Todas las parejas de bytes, las letras de tres y cuatro bytes con cualquier segundo byte, y
 *   letras de verdad estropeadas al azar. CPython tiene que dar por perdidos los mismos bytes y por la misma
 *   razón, y `TextDecoder`, que es el lector de los navegadores, tiene que sacar el mismo texto.
 * - **Leer sin mirar.** Los mismos bytes con `sin_mirar.c`.
 *
 * Si todo coincide, escribe `texto.json` con una huella de cada grupo, y la integración continua comprueba
 * el motor contra esas huellas sin Python ni compilador. Con `--ampliado N` repite las lecturas con N casos al
 * azar más, en tandas, para que la memoria que gasta no dependa de N.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { leerTodo } from '#dominio/laboratorios/lab01/texto/codigos.ts';
import { textoDe, textoLeido } from '#dominio/laboratorios/lab01/texto/programa.ts';
import { huella, version } from '../comun/herramientas.ts';
import {
  alAzar,
  entradaDeLectura,
  escritoEnElMotor,
  leidoEnElMotor,
  lecturas,
  soloBytes,
  todosLosPuntos,
  type Caso,
} from './casos.ts';

const AQUI = import.meta.dirname;
const SEMILLA = 20_261_222n;
const AL_AZAR = 300_000;
const SEMILLA_AMPLIADA = 22_122_026n;
const CASOS_POR_TANDA = 200_000;
const ORDEN = 'nice -n 10 node pruebas/lab01/texto/contrastar.ts';

function preguntar(
  programa: string,
  argumentos: readonly string[],
  lineas: readonly string[],
): readonly string[] {
  const { stdout, stderr, status } = spawnSync(programa, argumentos, {
    input: `${lineas.join('\n')}\n`,
    maxBuffer: 1 << 28,
    encoding: 'utf8',
  });
  if (status !== 0) throw new Error(`${programa} terminó con ${String(status)}: ${stderr.slice(0, 500)}`);
  // Un caso sin letras deja la línea vacía: solo se quita el salto del final.
  return stdout.replace(/\n$/u, '').split('\n');
}

interface Comparacion {
  readonly casos: number;
  readonly diferencias: number;
  readonly huella: string;
}

function comparar(
  que: string,
  casos: readonly string[],
  reales: readonly string[],
  motor: readonly string[],
): Comparacion {
  if (reales.length !== casos.length)
    throw new Error(`${reales.length} respuestas para ${casos.length} casos`);
  const distintos = casos.flatMap((caso, i) => (reales[i] === motor[i] ? [] : [[caso, reales[i], motor[i]]]));
  for (const [caso, real, suyo] of distintos.slice(0, 10))
    process.stdout.write(
      `DIFERENCIA ${que}: ${String(caso)} → «${String(real)}», motor: «${String(suyo)}»\n`,
    );
  return { casos: casos.length, diferencias: distintos.length, huella: huella(motor) };
}

const CPYTHON = join(AQUI, 'cpython.py');

// `ignoreBOM` hace que la marca de orden de bytes salga como la letra que es, en vez de desaparecer.
const LECTORES = {
  'utf-8': new TextDecoder('utf-8', { ignoreBOM: true }),
  'utf-16-le': new TextDecoder('utf-16le', { ignoreBOM: true }),
} as const;

interface Lecturas {
  readonly leer: Comparacion;
  readonly navegador: Comparacion;
  readonly sinMirar: Comparacion;
}

/** Los mismos bytes, leídos por CPython, por `TextDecoder` y por `sin_mirar.c`. */
function compararLecturas(programa: string, casos: readonly Caso[]): Lecturas {
  const entradas = casos.map(entradaDeLectura);
  const enUtf8 = casos.filter(({ codificacion }) => codificacion === 'utf-8');
  const bytes = enUtf8.map(soloBytes);
  return {
    leer: comparar(
      'leer con CPython',
      entradas,
      preguntar('python3', ['-I', CPYTHON, 'leer'], entradas),
      casos.map((caso) => leidoEnElMotor(caso)),
    ),
    navegador: comparar(
      'leer con TextDecoder',
      entradas,
      casos.map(({ codificacion, bytes: suyos }) => LECTORES[codificacion].decode(Uint8Array.from(suyos))),
      casos.map(({ codificacion, bytes: suyos }) => textoDe(textoLeido(leerTodo(suyos, codificacion)))),
    ),
    sinMirar: comparar(
      'leer sin mirar',
      bytes,
      preguntar(programa, [], bytes),
      enUtf8.map((caso) => leidoEnElMotor(caso, 'sin-mirar')),
    ),
  };
}

const LAS_TRES = ['leer', 'navegador', 'sinMirar'] as const;

function ampliar(
  programa: string,
  cuantos: number,
): { readonly casos: number; readonly diferencias: number } {
  let [casos, diferencias] = [0, 0];
  let tanda: Caso[] = [];
  const vaciar = (): void => {
    const lecturasDeLaTanda = compararLecturas(programa, tanda);
    casos += tanda.length;
    diferencias += LAS_TRES.reduce((suma, cual) => suma + lecturasDeLaTanda[cual].diferencias, 0);
    tanda = [];
  };
  for (const caso of alAzar(SEMILLA_AMPLIADA, cuantos)) {
    tanda.push(caso);
    if (tanda.length === CASOS_POR_TANDA) vaciar();
  }
  if (tanda.length > 0) vaciar();
  return { casos, diferencias };
}

function principal(): void {
  const { values } = parseArgs({ options: { ampliado: { type: 'string', default: '0' } } });
  const ampliado = Number(values.ampliado);
  const carpeta = mkdtempSync(join(tmpdir(), 'estratos-lab01-texto-'));
  try {
    const programa = join(carpeta, 'sin_mirar');
    const opciones = ['-std=c23', '-O2', '-Wall', '-Wextra', '-Werror'];
    execFileSync('gcc', [...opciones, '-o', programa, join(AQUI, 'sin_mirar.c')]);

    const puntos = [...todosLosPuntos()];
    const escribir = comparar(
      'escribir',
      puntos.map((punto) => punto.toString(16)),
      preguntar('python3', ['-I', CPYTHON, 'escribir'], []),
      puntos.map(escritoEnElMotor),
    );
    const grupos = { escribir, ...compararLecturas(programa, [...lecturas(SEMILLA, AL_AZAR)]) };
    for (const [nombre, { casos, diferencias }] of Object.entries(grupos))
      process.stdout.write(`${nombre}: ${casos} casos, ${diferencias} diferencias\n`);
    const mas = ampliar(programa, ampliado);
    if (ampliado > 0) process.stdout.write(`ampliado: ${mas.casos} casos, ${mas.diferencias} diferencias\n`);

    if (mas.diferencias + Object.values(grupos).reduce((suma, uno) => suma + uno.diferencias, 0) > 0) {
      process.exitCode = 1;
      return;
    }
    const informe = {
      que: 'Escribir y leer texto en UTF-8, UTF-16 y Latin-1, en CPython, en Node y en C, frente al motor de lab01/texto',
      orden: `${ORDEN}${ampliado > 0 ? ` --ampliado ${ampliado}` : ''}`,
      python: version('python3'),
      node: process.version,
      gcc: version('gcc'),
      semilla: SEMILLA.toString(),
      alAzar: AL_AZAR,
      ...grupos,
      ...(ampliado > 0 ? { ampliado: { semilla: SEMILLA_AMPLIADA.toString(), ...mas } } : {}),
    };
    writeFileSync(join(AQUI, 'texto.json'), `${JSON.stringify(informe, null, 2)}\n`);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

if (import.meta.main) principal();
