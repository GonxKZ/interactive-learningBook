import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { leerDiario } from './lecturas.ts';
import type { Anotacion } from './lecturas.ts';
import { OPCIONES_DE_NODE, VARIABLE } from './testigo.ts';

const carpeta = mkdtempSync(join(tmpdir(), 'testigo-'));
afterAll(() => {
  rmSync(carpeta, { recursive: true, force: true });
});

/** Ejecuta un programa vigilado y devuelve su diario. */
function vigilado(programa: string): readonly Anotacion[] {
  const archivo = join(carpeta, 'programa.mjs');
  const diario = join(carpeta, 'diario.jsonl');
  writeFileSync(archivo, programa);
  writeFileSync(diario, '');
  const { status, stderr } = spawnSync(process.execPath, [archivo], {
    cwd: carpeta,
    encoding: 'utf8',
    env: { PATH: process.env['PATH'], NODE_OPTIONS: OPCIONES_DE_NODE.join(' '), [VARIABLE]: diario },
  });
  expect(stderr).toBe('');
  expect(status).toBe(0);
  return leerDiario(readFileSync(diario, 'utf8'));
}

describe('el testigo ve lo que hace un proceso, lo haga como lo haga', () => {
  it.each([
    ['leer', "import { readFileSync } from 'node:fs'; readFileSync('/etc/hostname');"],
    ['leer con promesas', "import { readFile } from 'node:fs/promises'; await readFile('/etc/hostname');"],
    ['abrir', "import { open } from 'node:fs/promises'; await (await open('/etc/hostname')).close();"],
    ['mirar si existe', "import { existsSync } from 'node:fs'; existsSync('/etc/hostname');"],
    ['preguntar por él', "import { statSync } from 'node:fs'; statSync('/etc/hostname');"],
    [
      'leer a trozos',
      "import { createReadStream } from 'node:fs'; createReadStream('/etc/hostname').resume();",
    ],
    [
      'con una ruta relativa',
      "import { readFileSync } from 'node:fs'; process.chdir('/etc'); readFileSync('hostname');",
    ],
  ])('%s', (_nombre, programa) => {
    expect(vigilado(programa)).toContainEqual(['lee', '/etc/hostname']);
  });

  it('el propio programa, que es lo único de lo que Node no avisa', () => {
    expect(vigilado('0;')).toContainEqual(['lee', join(carpeta, 'programa.mjs')]);
  });

  it('una carpeta, y las de dentro si se recorre entera', () => {
    const diario = vigilado(
      [
        "import { mkdirSync, readdirSync } from 'node:fs';",
        "mkdirSync('uno/dos', { recursive: true });",
        "readdirSync('uno', { recursive: true });",
      ].join('\n'),
    );
    expect(diario).toContainEqual(['escribe', join(carpeta, 'uno/dos')]);
    expect(diario).toContainEqual(['lee', join(carpeta, 'uno')]);
    expect(diario).toContainEqual(['lee', join(carpeta, 'uno/dos')]);
  });

  it('lo que hace otro proceso de Node que lanza el suyo', () => {
    const diario = vigilado(
      [
        "import { spawnSync } from 'node:child_process';",
        'spawnSync(process.execPath, [\'-e\', \'require("node:fs").readFileSync("/etc/hostname")\']);',
      ].join('\n'),
    );
    expect(diario).toContainEqual(['programa', process.execPath]);
    expect(diario.filter(([clase]) => clase === 'empieza')).toHaveLength(2);
    expect(diario).toContainEqual(['lee', '/etc/hostname']);
  });

  it('no anota lo instalado, que ya cuenta por el archivo de versiones', () => {
    const paquete = join(carpeta, 'node_modules/uno/package.json');
    const diario = vigilado(`import { existsSync } from 'node:fs'; existsSync(${JSON.stringify(paquete)});`);
    expect(diario.some(([, recurso]) => recurso.includes('node_modules'))).toBe(false);
  });

  it('un proceso al que no le llega el aviso, por lo menos, se cuenta', () => {
    const diario = vigilado(
      "import { spawnSync } from 'node:child_process'; spawnSync(process.execPath, ['-e', '0'], { env: {} });",
    );
    expect(diario.filter(([clase]) => clase === 'programa')).toHaveLength(1);
    expect(diario.filter(([clase]) => clase === 'empieza')).toHaveLength(1);
  });

  it('otro programa y otro hilo', () => {
    const diario = vigilado(
      [
        "import { spawnSync } from 'node:child_process';",
        "import { Worker } from 'node:worker_threads';",
        "spawnSync('true');",
        "new Worker('0', { eval: true });",
      ].join('\n'),
    );
    expect(diario).toContainEqual(['programa', 'true']);
    expect(diario.some(([clase]) => clase === 'hilo')).toBe(true);
  });
});
