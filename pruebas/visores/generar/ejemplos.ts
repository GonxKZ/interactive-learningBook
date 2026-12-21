/**
 * Ejecuta de verdad los ejemplos de prueba de los visores y guarda lo que pasó.
 *
 *   node pruebas/visores/generar/ejemplos.ts [filtro]
 *
 * Es una versión reducida de `pnpm ejemplos`, que construye otro equipo: sirve para que los visores se
 * diseñen y se prueben con salidas reales mientras llega la herramienta definitiva. Cada paso se ejecuta
 * en una copia temporal, con la configuración regional C para que los compiladores hablen siempre igual,
 * y se comprueba con `cumple` lo que el manifiesto dice que debe ocurrir.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { cumple } from '#dominio/evidencia/evidencia.ts';
import type { ResultadoDeEjemplo, ResultadoDePaso } from '#dominio/evidencia/evidencia.ts';
import { esquemaDeManifiesto } from '../esquemas.ts';
import { carpetaDeEjemplo, huellaDeEjemplo, idsDeEjemplos } from '../rutas.ts';

const CUDA = '/usr/local/cuda-13.4/bin';
// Rust se instala por usuario con rustup, que necesita saber dónde guardó sus cadenas de compilación.
const CARGO = join(homedir(), '.cargo');
const ENTORNO = {
  PATH: [
    CUDA,
    join(CARGO, 'bin'),
    '/usr/lib/jvm/java-21-openjdk-amd64/bin',
    '/usr/local/bin',
    '/usr/bin',
    '/bin',
  ].join(':'),
  HOME: tmpdir(),
  CARGO_HOME: CARGO,
  RUSTUP_HOME: join(homedir(), '.rustup'),
  LC_ALL: 'C.UTF-8',
  LANG: 'C.UTF-8',
  TERM: 'dumb',
};

/** Herramientas que se reconocen en una orden y la orden que dice su versión. */
const VERSIONES: Readonly<Record<string, readonly [string, ...string[]]>> = {
  gcc: ['gcc', '-dumpfullversion'],
  'g++': ['g++', '-dumpfullversion'],
  clang: ['clang', '--version'],
  'clang++': ['clang++', '--version'],
  rustc: [join(CARGO, 'bin', 'rustc'), '--version'],
  javac: ['javac', '-version'],
  java: ['java', '-version'],
  python3: ['python3', '--version'],
  nvcc: [`${CUDA}/nvcc`, '--version'],
  objdump: ['objdump', '--version'],
  valgrind: ['valgrind', '--version'],
  bash: ['bash', '--version'],
};

function primeraLineaUtil(texto: string): string {
  const lineas = texto.split('\n').filter((linea) => linea.trim() !== '');
  return (lineas.find((linea) => /\d+\.\d+/u.test(linea)) ?? lineas[0] ?? '').trim();
}

function versionDe(herramienta: string): string {
  const orden = VERSIONES[herramienta];
  if (orden === undefined) throw new Error(`No sé preguntar la versión de ${herramienta}`);
  const [programa, ...argumentos] = orden;
  const { stdout, stderr } = spawnSync(programa, argumentos, { encoding: 'utf8', env: ENTORNO });
  return primeraLineaUtil(`${stdout}\n${stderr}`);
}

function herramientasDe(ordenes: readonly string[]): Readonly<Record<string, string>> {
  const usadas = Object.keys(VERSIONES).filter((herramienta) =>
    ordenes.some((orden) =>
      new RegExp(`(?:^|[\\s;&|(])${herramienta.replace(/\+/gu, '\\+')}(?=\\s|$)`, 'u').test(orden),
    ),
  );
  return Object.fromEntries(usadas.map((herramienta) => [herramienta, versionDe(herramienta)]));
}

/** Quita la carpeta temporal de lo que escriben los programas: no dice nada y cambia en cada ejecución. */
function normalizar(texto: string, carpeta: string): string {
  return texto.replaceAll(`${carpeta}/`, '').replaceAll(carpeta, '.');
}

function ejecutarPaso(orden: string, carpeta: string, usaGpu: boolean): Omit<ResultadoDePaso, 'id'> {
  // Con una sola orden, bash la sustituye por el programa: si muere por una señal, la vemos nosotros.
  const programa = usaGpu ? 'flock' : 'bash';
  const argumentos = usaGpu ? ['/tmp/estratos-gpu.lock', 'bash', '-c', orden] : ['-c', orden];
  const proceso = spawnSync(programa, argumentos, {
    cwd: carpeta,
    env: ENTORNO,
    encoding: 'utf8',
    timeout: 180_000,
    maxBuffer: 64 * 1024 * 1024,
  });
  if (proceso.error !== undefined) throw proceso.error;
  return {
    orden,
    codigoDeSalida: proceso.status,
    senal: proceso.signal,
    salida: normalizar(proceso.stdout, carpeta),
    errores: normalizar(proceso.stderr, carpeta),
  };
}

function ejecutarEjemplo(id: string): ResultadoDeEjemplo {
  const origen = carpetaDeEjemplo(id);
  const manifiesto = esquemaDeManifiesto.parse(
    JSON.parse(readFileSync(join(origen, 'manifiesto.json'), 'utf8')),
  );
  const usaGpu = manifiesto.pasos.some((paso) => paso.orden.includes('nvcc'));

  const unaVez = (): readonly ResultadoDePaso[] => {
    const carpeta = mkdtempSync(join(tmpdir(), 'visores-'));
    try {
      for (const archivo of manifiesto.archivos) copyFileSync(join(origen, archivo), join(carpeta, archivo));
      return manifiesto.pasos.map((paso) => {
        const resultado = { id: paso.id, ...ejecutarPaso(paso.orden, carpeta, usaGpu) };
        if (!cumple(paso.espera, resultado)) {
          throw new Error(
            `${id} · ${paso.id}: no ha ocurrido lo esperado (${JSON.stringify(paso.espera)}).\n` +
              `código ${String(resultado.codigoDeSalida)}, señal ${String(resultado.senal)}\n` +
              `--- salida ---\n${resultado.salida.slice(0, 2000)}\n--- errores ---\n${resultado.errores.slice(0, 4000)}`,
          );
        }
        return resultado;
      });
    } finally {
      rmSync(carpeta, { recursive: true, force: true });
    }
  };

  const pasos = unaVez();
  if (manifiesto.determinista) {
    const otraVez = unaVez();
    const distinto = pasos.find((paso, i) => JSON.stringify(paso) !== JSON.stringify(otraVez[i]));
    if (distinto !== undefined)
      throw new Error(`${id} · ${distinto.id}: dos ejecuciones han dado salidas distintas`);
  }

  return {
    id: manifiesto.id,
    huella: huellaDeEjemplo(id),
    ejecutado: new Date().toISOString(),
    herramientas: herramientasDe(manifiesto.pasos.map((paso) => paso.orden)),
    pasos,
  };
}

const filtro = process.argv[2] ?? '';
for (const id of idsDeEjemplos().filter((uno) => uno.includes(filtro))) {
  const resultado = ejecutarEjemplo(id);
  writeFileSync(join(carpetaDeEjemplo(id), 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`);
  process.stdout.write(`✓ ${id}: ${resultado.pasos.length} pasos\n`);
}
