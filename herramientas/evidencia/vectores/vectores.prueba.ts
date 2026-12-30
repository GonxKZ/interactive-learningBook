/** «vectores», de fuera adentro. Donde no estén instaladas se salta; que el aviso se entienda se prueba siempre. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';

const VECTORES = fileURLToPath(new URL('vectores', import.meta.url));
const vacia = mkdtempSync(join(tmpdir(), 'estratos-vectores-'));

const vectores = (argumentos: readonly string[], cache?: string) => {
  const { status, stdout, stderr } = spawnSync(VECTORES, argumentos, {
    encoding: 'utf8',
    env: { ...process.env, ...(cache === undefined ? {} : { XDG_CACHE_HOME: cache }) },
  });
  return { status, stdout, stderr };
};
const instaladas = vectores(['--donde']).status === 0;

afterAll(() => {
  rmSync(vacia, { recursive: true, force: true });
});

describe('vectores sin instalar', () => {
  it.each([[[]], [['--donde']], [['--version']]])('%j: dice qué falta y cómo se instala', (argumentos) => {
    expect(vectores(argumentos, vacia)).toEqual({
      status: 127,
      stdout: '',
      stderr: `vectores: faltan Highway y la biblioteca de Agner Fog. Instálalas con «${VECTORES} --instalar».\n`,
    });
  });

  it('se explica cuando se le pide', () => {
    const { status, stdout } = vectores(['--ayuda'], vacia);
    expect(status).toBe(0);
    expect(stdout).toContain('g++ -O2 programa.cpp $(vectores)');
  });

  it('no se calla ante una opción que no conoce', () => {
    expect(vectores(['--dodne'], vacia)).toEqual({
      status: 2,
      stdout: '',
      stderr: 'vectores: no conozco «--dodne»\n',
    });
  });
});

describe('vectores al instalarse', () => {
  /** Las instala con otros programas delante de los de verdad, para no descargar nada. */
  const instalarCon = (nombre: string, mentiras: Readonly<Record<string, string>>) => {
    const programas = join(vacia, nombre);
    const cache = join(programas, 'cache');
    mkdirSync(programas);
    for (const [programa, codigo] of Object.entries(mentiras)) {
      writeFileSync(join(programas, programa), `#!/bin/sh\n${codigo}\n`, { mode: 0o755 });
    }
    const { status, stderr } = spawnSync(VECTORES, ['--instalar'], {
      encoding: 'utf8',
      env: { ...process.env, XDG_CACHE_HOME: cache, PATH: `${programas}:${process.env['PATH'] ?? ''}` },
    });
    return { status, stderr, queda: readdirSync(join(cache, 'estratos')) };
  };

  it('no se queda con un archivo que no es el que se publicó', () => {
    expect(instalarCon('otro-archivo', { curl: 'echo otra-cosa > "$3"' })).toEqual({
      status: 1,
      stderr: 'vectores: el archivo de highway que ha llegado no tiene la huella esperada\n',
      queda: [],
    });
  });

  it('no deja nada a medias si no se puede compilar', () => {
    const mentiras = { curl: ': > "$3"', sha256sum: 'cat > /dev/null', tar: 'exit 0', 'g++': 'exit 1' };
    expect(instalarCon('sin-compilador', mentiras)).toEqual({ status: 1, stderr: '', queda: [] });
  });
});

describe.skipIf(!instaladas)('vectores instaladas', () => {
  it('da las carpetas de las dos y lo que hay que enlazar', () => {
    const carpeta = vectores(['--donde']).stdout.trim();
    expect(vectores([])).toEqual({
      status: 0,
      stdout: `-isystem ${carpeta}/highway -isystem ${carpeta}/vectorclass -L${carpeta} -lhwy\n`,
      stderr: '',
    });
  });

  it('con esas opciones compila y enlaza un programa que usa las dos', { timeout: 120_000 }, () => {
    const programa = join(vacia, 'dos.cpp');
    writeFileSync(
      programa,
      '#include <hwy/targets.h>\n#include <vectorclass.h>\n' +
        'int main() { return hwy::SupportedTargets() != 0 && horizontal_add(Vec4i(1, 2, 3, 4)) == 10 ? 0 : 1; }\n',
    );
    const orden = `g++ -std=c++23 '${programa}' $('${VECTORES}') -o '${programa}.o' && '${programa}.o'`;
    const { status, stderr } = spawnSync('bash', ['-c', orden], { encoding: 'utf8' });
    expect({ status, stderr }).toEqual({ status: 0, stderr: '' });
  });
});
