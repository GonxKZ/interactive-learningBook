/**
 * Compara el motor de `lab03/reemplazo` con el simulador de OSTEP y con `referencia.py`, y deja el
 * resultado en `resultados.json` junto a unas cuantas comparaciones que la CI repite.
 *
 *   curl -LO https://raw.githubusercontent.com/remzi-arpacidusseau/ostep-homework/master/vm-beyondphys-policy/paging-policy.py
 *   node pruebas/lab03/reemplazo/generar.ts paging-policy.py [listas de peticiones, 3000 por omisión]
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { comparar } from './comparar.ts';

const [simulador, cuantas = '3000'] = process.argv.slice(2);
if (simulador === undefined)
  throw new Error('Falta la ruta de paging-policy.py: mira cómo se usa en este archivo');

const python = (...argumentos: readonly string[]): string =>
  execFileSync('python3', ['-I', ...argumentos], { encoding: 'utf8', maxBuffer: 1 << 30 });

const lineas = python(resolve(import.meta.dirname, 'referencia.py'), resolve(simulador), cuantas)
  .trimEnd()
  .split('\n');

const cuentas = { comparaciones: 0, diferencias: 0, peticiones: 0 };
const empeoran: Record<string, number> = { fifo: 0, lru: 0, optima: 0 };
for (const linea of lineas) {
  const { esperado, obtenido, empeora } = comparar(linea);
  const politica = linea.slice(0, linea.indexOf('|'));
  cuentas.comparaciones += 1;
  cuentas.peticiones += esperado.indexOf('|');
  if (empeora) empeoran[politica] = (empeoran[politica] ?? 0) + 1;
  if (esperado !== obtenido) {
    cuentas.diferencias += 1;
    if (cuentas.diferencias <= 5) process.stderr.write(`${linea}\n  motor: ${obtenido}\n`);
  }
}

const resultados = {
  herramienta: {
    python: python('-c', 'import platform; print(platform.python_version())').trim(),
    simuladorDeOstep: createHash('sha256').update(readFileSync(simulador)).digest('hex'),
  },
  listas: Number(cuantas),
  ...cuentas,
  listasQueEmpeoranConUnMarcoMas: empeoran,
  muestra: lineas.slice(0, 600),
};
writeFileSync(resolve(import.meta.dirname, 'resultados.json'), `${JSON.stringify(resultados, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ ...resultados, muestra: undefined }, null, 2)}\n`);
if (cuentas.diferencias > 0) process.exitCode = 1;
