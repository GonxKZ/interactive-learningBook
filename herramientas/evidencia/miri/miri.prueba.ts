/** «miri», de fuera adentro. Donde no esté instalado se salta; que el aviso se entienda se prueba siempre. */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const MIRI = fileURLToPath(new URL('miri', import.meta.url));
const vacia = mkdtempSync(join(tmpdir(), 'estratos-miri-'));

const miri = (argumentos: readonly string[], cache?: string) =>
  spawnSync(MIRI, argumentos, {
    encoding: 'utf8',
    cwd: vacia,
    env: { ...process.env, ...(cache === undefined ? {} : { XDG_CACHE_HOME: cache }) },
  });
const instalado = miri(['--donde']).status === 0;

afterAll(() => {
  rmSync(vacia, { recursive: true, force: true });
});

describe('miri sin instalar', () => {
  it.each([['programa.rs'], ['--donde'], ['--version']])(
    '%s: dice qué falta y cómo se instala',
    (argumento) => {
      const { status, stdout, stderr } = miri([argumento], vacia);
      expect(status).toBe(127);
      expect(stdout).toBe('');
      expect(stderr).toBe(
        `miri: falta Miri, que viene con la versión nocturna de Rust. Instálalo con «${MIRI} --instalar».\n`,
      );
    },
  );

  it('sin argumentos, se explica', () => {
    const { status, stdout } = miri([], vacia);
    expect(status).toBe(2);
    expect(stdout).toContain('miri programa.rs');
  });
});

describe.skipIf(!instalado)('miri instalado', () => {
  const ejecutar = (nombre: string, codigo: string) => {
    writeFileSync(join(vacia, nombre), codigo);
    return miri(['-Zmiri-backtrace=full', nombre]);
  };

  it('ejecuta un programa correcto y deja pasar lo que escribe', { timeout: 60_000 }, () => {
    const { status, stdout } = ejecutar('bien.rs', 'fn main() { println!("{}", 6 * 7); }\n');
    expect({ status, stdout }).toEqual({ status: 0, stdout: '42\n' });
  });

  it('avisa de lo indefinido sin decir en qué carpeta está instalado', { timeout: 60_000 }, () => {
    const { status, stderr } = ejecutar(
      'mal.rs',
      'fn main() { let v = vec![1u8]; println!("{}", unsafe { v.as_ptr().add(1).read() }); }\n',
    );
    expect(status).toBe(1);
    expect(stderr).toMatch(/^error: Undefined Behavior: /mu);
    expect(stderr).not.toContain(miri(['--donde']).stdout.trim());
  });
});
