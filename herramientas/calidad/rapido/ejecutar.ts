/** Cómo se lanza cada herramienta, sin pasar por `pnpm`, que tarda más en arrancar que algunas de ellas. */
import { spawn } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OPCIONES_DE_NODE, VARIABLE } from './testigo.ts';

/** Sin barra al final, como las devuelve `path.resolve`. */
export const RAIZ = fileURLToPath(new URL('../../..', import.meta.url)).replace(/\/$/u, '');
/** Lo de este árbol de trabajo que no se comparte con los demás. */
export const TEMPORAL = join(RAIZ, '.cache/rapido');

const NODE = process.execPath;
const programa = (ruta: string): string => join(RAIZ, 'node_modules', ruta);
export const PRETTIER = programa('prettier/bin/prettier.cjs');
export const ESLINT = programa('eslint/bin/eslint.js');
export const TSC = programa('typescript/bin/tsc');
export const ASTRO = programa('astro/bin/astro.mjs');
export const VITEST = programa('vitest/vitest.mjs');
export const PLAYWRIGHT = programa('@playwright/test/cli.js');

/** Dónde se mira al decidir si algo que leyó un proceso puede influir en el resultado. */
export const LUGAR = {
  raiz: RAIZ,
  ajenas: [
    tmpdir(),
    dirname(dirname(NODE)),
    ...['.cache', '.config', '.local'].map((carpeta) => join(homedir(), carpeta)),
  ],
};

export interface Salida {
  readonly bien: boolean;
  readonly texto: string;
}

/** Ejecuta y junta lo que escribe, para que dos órdenes a la vez no mezclen sus líneas. */
export function ejecutar(
  argumentos: readonly string[],
  entorno: Readonly<Record<string, string>> = {},
  carpeta = RAIZ,
): Promise<Salida> {
  return new Promise((listo, fallo) => {
    const proceso = spawn(NODE, argumentos, {
      cwd: carpeta,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', ...entorno },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const trozos: string[] = [];
    for (const flujo of [proceso.stdout, proceso.stderr]) {
      flujo.setEncoding('utf8').on('data', (trozo: string) => trozos.push(trozo));
    }
    proceso.on('error', fallo).on('close', (codigo) => {
      listo({ bien: codigo === 0, texto: trozos.join('') });
    });
  });
}

/** Con esto en el entorno, un proceso de Node y los que lance anotan lo que hacen en ese diario. */
export const vigilancia = (diario: string): Readonly<Record<string, string>> => ({
  NODE_OPTIONS: ['--disable-warning=ExperimentalWarning', ...OPCIONES_DE_NODE].join(' '),
  [VARIABLE]: diario,
});
