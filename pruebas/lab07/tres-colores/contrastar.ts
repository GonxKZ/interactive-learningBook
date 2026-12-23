/**
 * Ejecuta las historias al azar en una máquina virtual de Java y guarda lo que recoge en cada recolección.
 *
 *   node pruebas/lab07/tres-colores/contrastar.ts [historias]
 *
 * El resultado queda en `jvm.json`, y `contraste.prueba.ts` comprueba el motor contra él sin necesitar Java.
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { crearHistoria, escribirHistoria, SEMILLA } from './historias.ts';

const cuantas = Number(process.argv[2] ?? 2000);
const historias = Array.from({ length: cuantas }, (_, numero) => escribirHistoria(crearHistoria(numero)));

const OPCIONES = [
  '-XX:+UseSerialGC',
  '-Xmx64m',
  '-Xmn16m',
  '-XX:MaxTenuringThreshold=1',
  // Sin compilar no queda ninguna referencia olvidada en un registro.
  '-Xint',
];

const enJava = (modo: 'completa' | 'joven'): readonly string[] =>
  execFileSync(
    'nice',
    ['-n', '10', 'java', ...OPCIONES, fileURLToPath(new URL('Contraste.java', import.meta.url)), modo],
    { input: historias.join('\n'), encoding: 'utf8', maxBuffer: 1 << 28 },
  )
    .trimEnd()
    .split('\n');

const version = execFileSync('java', ['--version'], { encoding: 'utf8' }).split('\n')[1]?.trim();
const resultado = {
  herramienta: version,
  opciones: OPCIONES,
  semilla: SEMILLA,
  completas: enJava('completa'),
  jovenes: enJava('joven'),
};
writeFileSync(new URL('jvm.json', import.meta.url), `${JSON.stringify(resultado, null, 1)}\n`);
process.stdout.write(`${cuantas} historias en ${version}\n`);
