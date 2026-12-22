/**
 * Compila un programa de C++, lo ejecuta con `valgrind --tool=lackey --trace-mem=yes` y devuelve los
 * accesos a memoria de cada operación, entre las marcas de `marcas.hpp`.
 *
 * Los programas se enlazan estáticos y sin PIE: las direcciones de sus variables son las de `nm`.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

export interface AccesoGrabado {
  readonly tipo: 'lectura' | 'escritura';
  readonly direccion: number;
  readonly bytes: number;
}

export interface Grabacion {
  /** Los accesos de cada operación, en orden, con todo lo que toca el programa: también su pila. */
  readonly operaciones: readonly (readonly AccesoGrabado[])[];
  /** Lo que ha escrito el programa en su salida. */
  readonly salida: string;
  /** Direcciones de las variables pedidas. */
  readonly simbolos: Readonly<Record<string, number>>;
}

export interface Programa {
  readonly fuente: string;
  /** Archivos que se generan al lado del ejecutable y que el programa incluye. */
  readonly generados: Readonly<Record<string, string>>;
  readonly simbolos: readonly string[];
  /** Opciones del compilador que solo necesita este programa. */
  readonly opciones?: readonly string[];
}

const COMUN = dirname(fileURLToPath(import.meta.url));

/**
 * Optimizado, porque sin optimizar cada variable local sería otro acceso a la pila; y sin vectorizar ni
 * desenrollar, para que cada lectura del código sea una lectura de la traza.
 */
export const OPCIONES = [
  '-std=c++23',
  '-O2',
  '-fno-tree-vectorize',
  '-fno-unroll-loops',
  '-static',
  '-no-pie',
  '-Wall',
  '-Wextra',
  '-Werror',
] as const;

const primeraLinea = (orden: string, argumentos: readonly string[]): string =>
  execFileSync(orden, argumentos, { encoding: 'utf8' }).split('\n')[0] ?? '';

export const versiones = (): { readonly compilador: string; readonly herramienta: string } => ({
  compilador: primeraLinea('g++', ['--version']),
  herramienta: `${primeraLinea('valgrind', ['--version'])} (lackey)`,
});

const APUNTE = /^ ([LSM]) ([0-9a-f]+),(\d+)$/u;

export async function grabar({ fuente, generados, simbolos, opciones = [] }: Programa): Promise<Grabacion> {
  const carpeta = mkdtempSync(join(tmpdir(), 'lab08-'));
  try {
    for (const [nombre, contenido] of Object.entries(generados))
      writeFileSync(join(carpeta, nombre), contenido);
    const ejecutable = join(carpeta, 'programa');
    execFileSync('g++', [...OPCIONES, ...opciones, `-I${COMUN}`, `-I${carpeta}`, fuente, '-o', ejecutable], {
      stdio: 'inherit',
    });
    const tabla = new Map(
      execFileSync('nm', [ejecutable], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
        .split('\n')
        .map((linea) => {
          const [direccion = '', , nombre = ''] = linea.split(' ');
          return [nombre, Number.parseInt(direccion, 16)] as const;
        }),
    );
    const buscar = (nombre: string): number => {
      const direccion = tabla.get(nombre);
      if (direccion === undefined)
        throw new Error(`El programa no tiene ningún símbolo que se llame ${nombre}.`);
      return direccion;
    };
    const [empieza, acaba] = [buscar('marca_empieza'), buscar('marca_acaba')];
    const [pausa, sigue] = [buscar('marca_pausa'), buscar('marca_sigue')];

    // De cada diez líneas de la traza, ocho son instrucciones: se quitan antes de que lleguen aquí. La
    // traza va por el descriptor 9 para que no se mezcle con lo que escribe el programa.
    const proceso = spawn(
      'bash',
      [
        '-c',
        'set -o pipefail; { valgrind --tool=lackey --trace-mem=yes --log-fd=9 "$1" 9>&1 >&3 | grep -v "^I" >&2; } 3>&1',
        'traza',
        ejecutable,
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    const operaciones: AccesoGrabado[][] = [];
    let actual: AccesoGrabado[] | null = null;
    let enPausa = false;
    let salida = '';
    proceso.stdout.setEncoding('utf8').on('data', (trozo: string) => {
      salida += trozo;
    });
    const codigo = new Promise<number | null>((resolver) => {
      proceso.on('close', resolver);
    });
    for await (const linea of createInterface({ input: proceso.stderr })) {
      const apunte = APUNTE.exec(linea);
      if (apunte === null) continue;
      const [, letra, hex = '', tamano = ''] = apunte;
      const acceso = { direccion: Number.parseInt(hex, 16), bytes: Number(tamano) };
      if (acceso.direccion === empieza && letra === 'S') actual = [];
      else if (acceso.direccion === acaba && letra === 'S') {
        if (actual === null) throw new Error('Hay una marca de final sin su principio.');
        operaciones.push(actual);
        actual = null;
      } else if (acceso.direccion === pausa || acceso.direccion === sigue) {
        enPausa = acceso.direccion === pausa;
      } else if (actual !== null && !enPausa) {
        if (letra !== 'S') actual.push({ tipo: 'lectura', ...acceso });
        if (letra !== 'L') actual.push({ tipo: 'escritura', ...acceso });
      }
    }
    const estado = await codigo;
    if (estado !== 0) throw new Error(`El programa ha acabado con el código ${String(estado)}.`);
    return {
      operaciones,
      salida,
      simbolos: Object.fromEntries(simbolos.map((nombre) => [nombre, buscar(nombre)])),
    };
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}
