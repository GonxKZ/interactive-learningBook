/**
 * «cortexm», de fuera adentro. Las pruebas del arnés compilan programas de verdad y están en
 * cortexm_pruebas.py. Donde no haya Unicorn o Clang se saltan; que el aviso se entienda se prueba siempre.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const CORTEXM = fileURLToPath(new URL('cortexm', import.meta.url));
const ARNES = fileURLToPath(new URL('.', import.meta.url));
const vacia = mkdtempSync(join(tmpdir(), 'estratos-cache-'));

const cortexm = (argumentos: readonly string[], cache?: string) =>
  spawnSync(CORTEXM, argumentos, {
    encoding: 'utf8',
    cwd: ARNES,
    env: { ...process.env, ...(cache === undefined ? {} : { XDG_CACHE_HOME: cache }) },
  });
const instalado =
  cortexm(['--donde']).status === 0 && spawnSync('clang', ['--version'], { stdio: 'ignore' }).status === 0;

afterAll(() => {
  rmSync(vacia, { recursive: true, force: true });
});

describe('cortexm sin instalar', () => {
  it.each([['guion.py'], ['--donde'], ['--version']])('%s: dice qué falta y cómo se instala', (argumento) => {
    const { status, stdout, stderr } = cortexm([argumento], vacia);
    expect(status).toBe(127);
    expect(stdout).toBe('');
    expect(stderr).toBe(
      'cortexm: falta Unicorn, que es quien ejecuta los programas de Cortex-M4. Instálalo con «cortexm --instalar».\n',
    );
  });

  it('sin argumentos, se explica', () => {
    const { status, stdout } = cortexm([], vacia);
    expect(status).toBe(2);
    expect(stdout).toContain('cortexm seguir.py programa.elf');
  });
});

describe.skipIf(!instalado)('cortexm instalado', () => {
  it('dice la versión de cada pieza y la huella del arnés', () => {
    expect(cortexm(['--version']).stdout).toMatch(
      /^cortexm [0-9a-f]{12} \(unicorn 2\.1\.4, capstone 5\.0\.9\)\n$/u,
    );
  });

  it('el arnés pasa sus pruebas', { timeout: 300_000 }, () => {
    const { status, stderr } = cortexm(['cortexm_pruebas.py']);
    expect(stderr).toMatch(/\nOK\n$/u);
    expect(status).toBe(0);
  });
});
