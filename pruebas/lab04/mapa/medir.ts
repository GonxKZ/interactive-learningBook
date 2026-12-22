/**
 * Contrasta la mesa `mapa` con GCC y Clang: archivos de C al azar compilados sin optimizar, la sección que
 * dice `nm` de cada objeto, la distancia de cada local a `%rbp`, lo que separa un marco del siguiente, el
 * orden de las zonas del proceso según `/proc/self/maps` y las secciones de cada segmento según `readelf`.
 *
 * Uso: node pruebas/lab04/mapa/medir.ts [archivos]
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECCIONES } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import type { Compilador } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import { escribirPrograma, generarArchivo, leerMedidas, predecir } from './programas.ts';

const SEMILLA = 4425;
const ARCHIVOS = Number(process.argv[2] ?? 2000);
const GUARDADOS = 40;
const OPCIONES = ['-O0', '-fno-stack-protector', '-w'] as const;
const COMPILADORES: readonly Compilador[] = ['gcc', 'clang'];

const primeraLinea = (orden: string): string =>
  execFileSync(orden, ['--version'], { encoding: 'utf8' }).trim().split('\n')[0] ?? '';

/** De `nm`, a qué sección ha ido cada objeto. A las `static` de una función les cambian el nombre. */
function leerSecciones(binario: string): ReadonlyMap<string, string> {
  const tabla = execFileSync('nm', ['-f', 'sysv', binario], { encoding: 'utf8', maxBuffer: 2 ** 28 });
  const secciones = new Map<string, string>();
  for (const linea of tabla.split('\n')) {
    const columnas = linea.split('|').map((columna) => columna.trim());
    const nombre = /(?:^|\.)(o\d+_\d+)(?:\.|$)/u.exec(columnas[0] ?? '')?.[1];
    const seccion = columnas.at(-1);
    if (nombre !== undefined && seccion !== undefined) {
      secciones.set(nombre, seccion.slice(1).replaceAll('.', '-'));
    }
  }
  return secciones;
}

/** Las secciones de la mesa que lleva cada segmento que se proyecta, en el orden del archivo. */
function leerSegmentos(binario: string): readonly string[] {
  const lineas = execFileSync('readelf', ['-lW', binario], { encoding: 'utf8' }).split('\n');
  const tipos = lineas.flatMap((linea) => /^ {2}([A-Z_]+) +0x/u.exec(linea)?.[1] ?? []);
  const suyas = lineas.flatMap((linea) => /^ {3}\d\d {5}?(.*)$/u.exec(linea)?.slice(1) ?? []);
  return tipos.flatMap((tipo, lugar) => {
    if (tipo !== 'LOAD') return [];
    const nombres = (suyas[lugar] ?? '').split(' ').map((nombre) => nombre.slice(1).replaceAll('.', '-'));
    return [SECCIONES.filter((seccion) => nombres.includes(seccion)).join(' ')];
  });
}

const archivos = Array.from({ length: ARCHIVOS }, (_, indice) => generarArchivo(SEMILLA + indice));
const carpeta = mkdtempSync(join(tmpdir(), 'lab04-mapa-'));
let distintas = 0;
const medidas: Record<string, readonly string[]> = {};
const zonas: Record<string, string> = {};
const segmentos: Record<string, readonly string[]> = {};
try {
  const fuente = join(carpeta, 'programa.c');
  writeFileSync(fuente, escribirPrograma(archivos));
  for (const compilador of COMPILADORES) {
    const binario = join(carpeta, compilador);
    execFileSync(compilador, [...OPCIONES, fuente, '-o', binario], { maxBuffer: 2 ** 28 });
    const salida = execFileSync(binario, { encoding: 'utf8', maxBuffer: 2 ** 28 });
    const reales = leerMedidas(archivos, salida.trimEnd().split('\n').map(Number), leerSecciones(binario));
    let suyas = 0;
    archivos.forEach((archivo, indice) => {
      const mesa = predecir(archivo, compilador);
      if (mesa === reales[indice]) return;
      suyas += 1;
      if (suyas <= 2) {
        process.stderr.write(
          `${compilador} ${indice}\n  mesa: ${mesa}\n  real: ${reales[indice] ?? ''}\n${escribirPrograma([archivo])}\n`,
        );
      }
    });
    distintas += suyas;
    medidas[compilador] = reales.slice(0, GUARDADOS);
    process.stdout.write(`${compilador}: distintos=${suyas} de ${ARCHIVOS}\n`);

    const deZonas = join(carpeta, `zonas-${compilador}`);
    execFileSync(compilador, [
      ...OPCIONES,
      fileURLToPath(new URL('zonas.c', import.meta.url)),
      '-o',
      deZonas,
    ]);
    zonas[compilador] = execFileSync(deZonas, { encoding: 'utf8' }).trim();
    segmentos[compilador] = leerSegmentos(deZonas);
    process.stdout.write(`${zonas[compilador]}\n${segmentos[compilador].join(' | ')}\n`);
  }
} finally {
  rmSync(carpeta, { recursive: true, force: true });
}
if (distintas === 0) {
  const resumen = {
    semilla: SEMILLA,
    archivos: ARCHIVOS,
    distintas,
    gcc: primeraLinea('gcc'),
    clang: primeraLinea('clang'),
    zonas,
    segmentos,
    medidas,
  };
  writeFileSync(new URL('contraste.json', import.meta.url), `${JSON.stringify(resumen, null, 2)}\n`);
} else process.exitCode = 1;
