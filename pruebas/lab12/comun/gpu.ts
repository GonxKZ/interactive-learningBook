/**
 * Lo que comparten los contrastes del laboratorio 12 con la GPU de la máquina: compilar con nvcc,
 * ejecutar con el cerrojo de la GPU, apuntar las versiones y describir el entorno de una medición.
 *
 * La GPU la comparten muchos equipos. Todo lo que se ejecuta en ella pasa por `flock` sobre el mismo
 * cerrojo y con `nice`, para que dos mediciones no se pisen.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { loadavg, release, tmpdir, type } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import type { EntornoDeMedicion } from '#dominio/evidencia/evidencia.ts';

const CERROJO = '/tmp/estratos-gpu.lock';
const NVCC = process.env['NVCC'] ?? 'nvcc';

/** Versiones de lo que ha intervenido en la medición. */
export interface Herramientas {
  readonly nvcc: string;
  readonly controlador: string;
  readonly gpu: string;
  readonly capacidad: string;
}

/** SHA-256 de un archivo: si el programa cambia y no se vuelve a medir, las pruebas lo notan. */
export function huella(archivo: URL): string {
  return createHash('sha256').update(readFileSync(archivo)).digest('hex');
}

export function herramientas(): Herramientas {
  const version = /release [\d.]+, (V[\d.]+)/u.exec(
    execFileSync(NVCC, ['--version'], { encoding: 'utf8' }),
  )?.[1];
  const consulta = execFileSync(
    'nvidia-smi',
    ['--query-gpu=name,driver_version,compute_cap', '--format=csv,noheader'],
    { encoding: 'utf8' },
  );
  const [gpu, controlador, capacidad] = (consulta.split('\n')[0] ?? '')
    .split(',')
    .map((campo) => campo.trim());
  if (version === undefined || gpu === undefined || controlador === undefined || capacidad === undefined) {
    throw new Error('No se han podido leer las versiones de nvcc y del controlador');
  }
  return { nvcc: version, controlador, gpu, capacidad };
}

/** Compila `fuente` en una carpeta temporal y devuelve la ruta del ejecutable. */
export function compilar(fuente: URL, opciones: readonly string[]): string {
  const binario = join(mkdtempSync(join(tmpdir(), 'estratos-lab12-')), 'medir');
  execFileSync(NVCC, [...opciones, '-o', binario, fileURLToPath(fuente)], { stdio: 'inherit' });
  return binario;
}

/** Ejecuta el programa con el cerrojo de la GPU, le da `entrada` y devuelve lo que escribe. */
export function ejecutar(binario: string, entrada: string, argumentos: readonly string[] = []): string {
  return execFileSync('flock', [CERROJO, 'nice', '-n', '10', binario, ...argumentos], {
    input: entrada,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
}

export function entorno(versiones: Herramientas, opciones: string, aislamiento: string): EntornoDeMedicion {
  return {
    procesador: `${versiones.gpu}, capacidad de cómputo ${versiones.capacidad}, controlador ${versiones.controlador}`,
    sistema: `${type()} ${release()}`,
    compilador: `nvcc ${versiones.nvcc}`,
    opciones,
    aislamiento,
    cargaInicial: Math.round((loadavg()[0] ?? 0) * 100) / 100,
    fecha: new Date().toISOString().slice(0, 10),
  };
}

/** Guarda en JSON con el formato del repositorio, para que volver a medir no cambie más que los datos. */
export async function guardar(destino: URL, datos: unknown): Promise<void> {
  const configuracion = (await resolveConfig(destino)) ?? {};
  writeFileSync(destino, await format(JSON.stringify(datos), { ...configuracion, parser: 'json' }));
}

/** La mediana de unas repeticiones. */
export function mediana(valores: readonly number[]): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  const mitad = Math.floor(ordenados.length / 2);
  const alta = ordenados[mitad] ?? Number.NaN;
  return ordenados.length % 2 === 1 ? alta : ((ordenados[mitad - 1] ?? Number.NaN) + alta) / 2;
}
