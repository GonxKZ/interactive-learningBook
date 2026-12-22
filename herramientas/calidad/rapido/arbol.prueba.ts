import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { huellaDe, huellaDeGrupo, leerArbol, resumir, TODO } from './arbol.ts';

const carpetas: string[] = [];
afterAll(() => {
  for (const carpeta of carpetas) rmSync(carpeta, { recursive: true, force: true });
});

function proyecto(archivos: Readonly<Record<string, string>>) {
  const raiz = mkdtempSync(join(tmpdir(), 'arbol-'));
  carpetas.push(raiz);
  const git = (...argumentos: readonly string[]): void => {
    execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.c', ...argumentos], { cwd: raiz });
  };
  const escribir = (ruta: string, texto: string): void => {
    mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
    writeFileSync(join(raiz, ruta), texto);
  };
  git('init', '-q');
  for (const [ruta, texto] of Object.entries(archivos)) escribir(ruta, texto);
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  return { raiz, git, escribir, leer: () => leerArbol(raiz) };
}

describe('la foto del proyecto', () => {
  it('tiene lo versionado y lo nuevo, sin lo ignorado ni lo borrado', () => {
    const { escribir, leer, raiz } = proyecto({ '.gitignore': 'dist/\n', 'a.ts': 'a', 'b.ts': 'b' });
    escribir('nuevo/c.ts', 'c');
    escribir('dist/d.js', 'd');
    rmSync(join(raiz, 'b.ts'));
    expect([...leer().huellas.keys()]).toEqual(['.gitignore', 'a.ts', 'nuevo/c.ts']);
  });

  it('la huella es del contenido: ni la fecha ni el nombre la cambian', () => {
    const { escribir, leer, raiz } = proyecto({ 'a.ts': 'lo mismo', 'b.ts': 'otra cosa' });
    const antes = leer();
    escribir('a.ts', 'lo mismo');
    renameSync(join(raiz, 'b.ts'), join(raiz, 'c.ts'));
    const ahora = leer();
    expect(huellaDe(ahora, 'a.ts')).toBe(huellaDe(antes, 'a.ts'));
    expect(huellaDe(ahora, 'c.ts')).toBe(huellaDe(antes, 'b.ts'));
    expect(huellaDe(ahora, 'b.ts')).toBe('ausente');
    expect(ahora.todo).not.toBe(antes.todo);
  });

  it('la de una carpeta cambia si aparece o desaparece un nombre, y no si cambia lo que hay dentro', () => {
    const { escribir, leer } = proyecto({ '.gitignore': '*.tmp\n', 'src/a.ts': 'a', 'src/hondo/b.ts': 'b' });
    const antes = leer();
    escribir('src/a.ts', 'cambiado');
    escribir('src/sobra.tmp', '');
    expect(huellaDe(leer(), 'src')).toBe(huellaDe(antes, 'src'));
    escribir('src/nuevo.ts', '');
    expect(huellaDe(leer(), 'src')).not.toBe(huellaDe(antes, 'src'));
    expect(huellaDe(leer(), '')).toBe(huellaDe(antes, ''));
  });

  it('«todo» cambia también con un commit, aunque los archivos sean los mismos', () => {
    const { git, leer } = proyecto({ 'a.ts': 'a' });
    const antes = leer();
    git('commit', '-q', '--allow-empty', '-m', 'otro');
    expect(huellaDe(leer(), TODO)).not.toBe(huellaDe(antes, TODO));
  });

  it('un enlace vale por el sitio al que apunta', () => {
    const { leer, raiz } = proyecto({ 'a.ts': 'a', 'b.ts': 'a' });
    symlinkSync('a.ts', join(raiz, 'enlace.ts'));
    const antes = huellaDe(leer(), 'enlace.ts');
    rmSync(join(raiz, 'enlace.ts'));
    symlinkSync('b.ts', join(raiz, 'enlace.ts'));
    expect(huellaDe(leer(), 'enlace.ts')).not.toBe(antes);
  });
});

describe('las huellas de grupo', () => {
  it('no dependen del orden ni de las repeticiones', () => {
    const { leer } = proyecto({ 'a.ts': 'a', 'b.ts': 'b' });
    const arbol = leer();
    expect(huellaDeGrupo(arbol, ['b.ts', 'a.ts', 'b.ts'])).toBe(huellaDeGrupo(arbol, ['a.ts', 'b.ts']));
  });

  it('distinguen dónde acaba cada trozo', () => {
    expect(resumir(['ab', 'c'])).not.toBe(resumir(['a', 'bc']));
    expect(resumir(['a', ''])).not.toBe(resumir(['a']));
  });
});
