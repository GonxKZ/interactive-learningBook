/**
 * Repite el contraste de la mesa de fallos y guarda el resumen y una muestra en `resultados.json`.
 *
 *   node pruebas/lab03/fallos/generar.ts [secuencias, 20 000 por omisión] [carpeta en un disco de verdad]
 *
 * Compila `linux.c`, que hace operaciones de memoria al azar y apunta lo que contesta Linux, y compara cada una
 * con el motor. La carpeta no puede estar en `/tmp` si es de memoria, porque ahí no hay fallos mayores.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { release } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { comparar, crearLector } from './comparar.ts';

const AQUI = import.meta.dirname;
const SEMILLA = 20_261_222;
const OPERACIONES = 40;
const SECUENCIAS_EN_LA_MUESTRA = 60;

const secuencias = Number(process.argv[2] ?? '20000');
const carpeta = mkdtempSync(join(process.argv[3] ?? '/var/tmp', 'fallos-'));
const resumen = {
  secuencias: 0,
  operaciones: 0,
  menores: 0,
  mayores: 0,
  copias: 0,
  senales: 0,
  cortadas: 0,
  diferencias: 0,
};
const muestra: string[] = [];
const ejemplos: string[] = [];

try {
  const programa = join(carpeta, 'linux');
  execFileSync('gcc', ['-O2', '-Wall', '-Wextra', '-Werror', '-o', programa, join(AQUI, 'linux.c')]);
  const leer = crearLector((secuencia) => {
    const { operaciones, menores, mayores, copias, senales, cortada, diferencias } = comparar(secuencia);
    resumen.secuencias += 1;
    resumen.operaciones += operaciones;
    resumen.menores += menores;
    resumen.mayores += mayores;
    resumen.copias += copias;
    resumen.senales += senales;
    resumen.cortadas += cortada ? 1 : 0;
    resumen.diferencias += diferencias.length;
    if (ejemplos.length < 8) ejemplos.push(...diferencias);
    if (muestra.length < SECUENCIAS_EN_LA_MUESTRA) muestra.push(secuencia.join('|'));
  });
  const argumentos = [String(SEMILLA), String(secuencias), String(OPERACIONES), join(carpeta, 'archivo')];
  const proceso = spawn(programa, argumentos, { stdio: ['ignore', 'pipe', 'inherit'] });
  const salida = new Promise<number | null>((listo) => proceso.on('close', listo));
  for await (const linea of createInterface({ input: proceso.stdout })) leer(linea);
  leer('S');
  const codigo = await salida;
  if (codigo !== 0 || resumen.secuencias !== secuencias)
    throw new Error(`linux.c ha terminado mal (${String(codigo)})`);
  process.stdout.write(`${JSON.stringify(resumen)}\n${ejemplos.map((uno) => `  ${uno}\n`).join('')}`);
  const datos = {
    fecha: new Date().toISOString().slice(0, 10),
    linux: release(),
    compilador: execFileSync('gcc', ['-dumpfullversion'], { encoding: 'utf8' }).trim(),
    semilla: SEMILLA,
    resumen,
    muestra,
  };
  writeFileSync(join(AQUI, 'resultados.json'), `${JSON.stringify(datos, null, 2)}\n`);
} finally {
  rmSync(carpeta, { recursive: true });
}
