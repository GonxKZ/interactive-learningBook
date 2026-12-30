/** «kani», de fuera adentro. Donde no esté instalado se salta; que el aviso se entienda se prueba siempre. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const KANI = fileURLToPath(new URL('kani', import.meta.url));
const vacia = mkdtempSync(join(tmpdir(), 'estratos-kani-'));

const kani = (argumentos: readonly string[], cache?: string) =>
  spawnSync(KANI, argumentos, {
    encoding: 'utf8',
    cwd: vacia,
    env: { ...process.env, ...(cache === undefined ? {} : { XDG_CACHE_HOME: cache }) },
  });
const instalado = kani(['--donde']).status === 0;

afterAll(() => {
  rmSync(vacia, { recursive: true, force: true });
});

describe('kani sin instalar', () => {
  it.each([['programa.rs'], ['--donde'], ['--version']])(
    '%s: dice qué falta y cómo se instala',
    (argumento) => {
      const { status, stdout, stderr } = kani([argumento], vacia);
      expect(status).toBe(127);
      expect(stdout).toBe('');
      expect(stderr).toBe(
        `kani: falta Kani, que va con su propia versión de Rust. Instálalo con «${KANI} --instalar».\n`,
      );
    },
  );

  it('sin argumentos, se explica', () => {
    const { status, stdout } = kani([], vacia);
    expect(status).toBe(2);
    expect(stdout).toContain('kani programa.rs');
  });
});

describe('kani al instalarse', () => {
  /** Lo instala con otros programas delante de los de verdad, para no descargar nada. */
  const instalarCon = (nombre: string, mentiras: Readonly<Record<string, string>>) => {
    const programas = join(vacia, nombre);
    const cache = join(programas, 'cache');
    mkdirSync(programas);
    for (const [programa, codigo] of Object.entries(mentiras)) {
      writeFileSync(join(programas, programa), `#!/bin/sh\n${codigo}\n`, { mode: 0o755 });
    }
    const { status, stderr } = spawnSync(KANI, ['--instalar'], {
      encoding: 'utf8',
      env: { ...process.env, XDG_CACHE_HOME: cache, PATH: `${programas}:${process.env['PATH'] ?? ''}` },
    });
    return { status, stderr, queda: readdirSync(join(cache, 'estratos')) };
  };

  it('no se queda con un archivo que no es el que se publicó', () => {
    expect(instalarCon('otro-archivo', { rustup: 'exit 1', curl: 'echo otra-cosa > "$3"' })).toEqual({
      status: 1,
      stderr: 'kani: el archivo que ha llegado no tiene la huella esperada\n',
      queda: [],
    });
  });

  it('no se lleva el Rust de otra persona', () => {
    // Un rustup que contesta con una carpeta que no es la que acaba de instalar.
    const ajeno = join(vacia, 'rust-de-otro');
    mkdirSync(ajeno);
    const mentiras = {
      curl: 'exit 0',
      sha256sum: 'cat > /dev/null',
      tar: 'exit 0',
      rustup: 'if [ "$1" = run ]; then shift 2; exec "$@"; fi',
      rustc: `echo '${ajeno}'`,
    };
    expect(instalarCon('otro-rust', mentiras)).toEqual({
      status: 1,
      stderr: `kani: rustup ha dado una carpeta que no es la que se acaba de instalar: ${ajeno}\n`,
      queda: [],
    });
    expect(existsSync(ajeno)).toBe(true);
  });
});

describe.skipIf(!instalado)('kani instalado', () => {
  const comprobar = (nombre: string, cuerpo: string) => {
    writeFileSync(
      join(vacia, nombre),
      `#[kani::proof]\nfn prueba() {\n    let x: u8 = kani::any();\n${cuerpo}}\n`,
    );
    return kani(['--output-format=terse', nombre]);
  };

  it('dice que se cumple, sin el tiempo ni el aviso sobre sí mismo', { timeout: 60_000 }, () => {
    const { status, stdout, stderr } = comprobar('bien.rs', '    assert!(x / 2 < 128);\n');
    expect({ status, stderr }).toEqual({ status: 0, stderr: '' });
    expect(stdout).toContain('VERIFICATION:- SUCCESSFUL');
    expect(stdout).not.toContain('Verification Time');
  });

  it(
    'termina con 1 si hay un dato que falla, y deja pasar los avisos del programa',
    { timeout: 60_000 },
    () => {
      const { status, stdout, stderr } = comprobar('mal.rs', '    let sobra = 1;\n    assert!(x < 255);\n');
      expect(status).toBe(1);
      expect(stdout).toContain('Failed Checks: assertion failed: x < 255');
      expect(stderr).toContain('unused variable: `sobra`');
      expect(stderr).not.toContain('force-warn');
    },
  );
});
