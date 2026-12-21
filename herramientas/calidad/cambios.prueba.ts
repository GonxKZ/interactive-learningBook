import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import {
  buscarBase,
  candidatosDeBase,
  elegirBase,
  gitEn,
  leerCambios,
  leerEstados,
  origenDeLaRama,
} from './cambios.ts';
import type { Git } from './cambios.ts';

describe('qué ha cambiado según git', () => {
  it('separa lo que sigue existiendo de lo que se ha borrado', () => {
    const salida = ['M', 'src/a.ts', 'A', 'src/nuevo.ts', 'D', 'src/viejo.ts', 'T', 'enlace', ''].join('\0');
    expect(leerEstados(salida)).toEqual({
      presentes: ['enlace', 'src/a.ts', 'src/nuevo.ts'],
      borrados: ['src/viejo.ts'],
    });
  });

  it('una ruta con espacios o con tildes llega entera', () => {
    expect(leerEstados(['M', 'docs/guías/con espacio.md', ''].join('\0')).presentes).toEqual([
      'docs/guías/con espacio.md',
    ]);
  });

  it('sin cambios no hay nada', () => {
    expect(leerEstados('')).toEqual({ presentes: [], borrados: [] });
  });

  it('un archivo en conflicto también ha cambiado', () => {
    expect(leerEstados(['U', 'src/a.ts', ''].join('\0')).presentes).toEqual(['src/a.ts']);
  });
});

describe('de dónde sale la rama', () => {
  const sha = 'a'.repeat(40);

  it('lee la rama de la que se creó en su primera entrada del registro', () => {
    const registro = [
      `${'b'.repeat(40)}\tcommit: feat(laminas): dibuja la pila`,
      `${sha}\tbranch: Created from build/aplicacion-astro`,
    ].join('\n');
    expect(origenDeLaRama(registro)).toEqual({ commit: sha, desde: 'build/aplicacion-astro' });
  });

  it('sin registro de creación no sabe nada', () => {
    expect(origenDeLaRama('')).toBeNull();
    expect(origenDeLaRama(`${sha}\tcommit: algo`)).toBeNull();
  });
});

describe('qué base usar', () => {
  const sha = 'c'.repeat(40);

  it('prueba el punto de creación, la rama de origen en local y en el remoto, y main', () => {
    expect(candidatosDeBase({ commit: sha, desde: 'build/aplicacion-astro' })).toEqual([
      sha,
      'build/aplicacion-astro',
      'origin/build/aplicacion-astro',
      'origin/main',
      'main',
    ]);
  });

  it('no repite el remoto ni toma HEAD por una rama', () => {
    expect(candidatosDeBase({ commit: sha, desde: 'origin/main' })).toEqual([sha, 'origin/main', 'main']);
    expect(candidatosDeBase({ commit: sha, desde: 'HEAD' })).toEqual([sha, 'origin/main', 'main']);
    expect(candidatosDeBase(null)).toEqual(['origin/main', 'main']);
  });

  it('se queda con la base más cercana: la que deja menos commits propios', () => {
    expect(
      elegirBase([
        { ref: 'origin/main', base: 'm', propios: 40 },
        { ref: 'build/aplicacion-astro', base: 'b', propios: 3 },
        { ref: 'origin/build/aplicacion-astro', base: 'o', propios: 1 },
      ]),
    ).toEqual({ ref: 'origin/build/aplicacion-astro', base: 'o', propios: 1 });
  });

  it('ante un empate gana la primera, que es la más precisa', () => {
    expect(
      elegirBase([
        { ref: sha, base: 'x', propios: 2 },
        { ref: 'origin/main', base: 'y', propios: 2 },
      ])?.ref,
    ).toBe(sha);
    expect(elegirBase([])).toBeNull();
  });
});

describe('con un repositorio de verdad', () => {
  const carpetas: string[] = [];
  afterAll(() => {
    for (const carpeta of carpetas) rmSync(carpeta, { recursive: true, force: true });
  });

  const crearRepositorio = (): {
    readonly carpeta: string;
    readonly en: Git;
    readonly escribir: (ruta: string, texto: string) => void;
  } => {
    const carpeta = mkdtempSync(join(tmpdir(), 'cambios-'));
    carpetas.push(carpeta);
    const en: Git = (argumentos) => {
      try {
        return execFileSync('git', ['-C', carpeta, ...argumentos], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'ignore'],
          env: {
            ...process.env,
            GIT_AUTHOR_NAME: 'p',
            GIT_AUTHOR_EMAIL: 'p@example.com',
            GIT_COMMITTER_NAME: 'p',
            GIT_COMMITTER_EMAIL: 'p@example.com',
          },
        });
      } catch {
        return null;
      }
    };
    const escribir = (ruta: string, texto: string): void => {
      mkdirSync(dirname(join(carpeta, ruta)), { recursive: true });
      writeFileSync(join(carpeta, ruta), texto);
    };
    en(['init', '-q', '-b', 'main']);
    return { carpeta, en, escribir };
  };

  it('cuenta los commits propios, lo no confirmado, lo nuevo y lo borrado', () => {
    const { en, escribir } = crearRepositorio();
    escribir('comun.ts', 'a');
    escribir('viejo.ts', 'b');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'base']);
    en(['branch', 'build/base', 'main']);
    en(['checkout', '-q', 'build/base']);
    escribir('de-la-base.ts', 'c');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'algo de la rama de origen']);
    en(['branch', 'feat/mia', 'build/base']);
    en(['checkout', '-q', 'feat/mia']);
    escribir('propio.ts', 'd');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'lo mío']);
    escribir('comun.ts', 'a cambiado');
    escribir('sin-git.ts', 'e');
    en(['rm', '-q', 'viejo.ts']);

    const base = buscarBase(en);
    expect(base?.ref).toBe(en(['rev-parse', 'build/base'])?.trim());
    expect(base?.propios).toBe(1);
    expect(leerCambios(en, base?.base ?? '')).toEqual({
      presentes: ['comun.ts', 'propio.ts', 'sin-git.ts'],
      borrados: ['viejo.ts'],
    });
  });

  it('si la rama de origen avanza y se fusiona, la base avanza con ella', () => {
    const { en, escribir } = crearRepositorio();
    escribir('a.ts', 'a');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'base']);
    en(['branch', 'feat/mia', 'main']);
    escribir('de-main.ts', 'b');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'main avanza']);
    en(['checkout', '-q', 'feat/mia']);
    escribir('propio.ts', 'c');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'lo mío']);
    en(['merge', '-q', '--no-edit', 'main']);

    const base = buscarBase(en);
    expect(base?.ref).toBe('main');
    expect(leerCambios(en, base?.base ?? '').presentes).toEqual(['propio.ts']);
  });

  it('con una base pedida a mano, manda esa', () => {
    const { en, escribir } = crearRepositorio();
    escribir('a.ts', 'a');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'base']);
    expect(buscarBase(en, 'main')?.propios).toBe(0);
    expect(buscarBase(en, 'no-existe')).toBeNull();
  });

  it('un archivo quitado del índice pero aún en disco solo aparece en presentes, nunca en borrados', () => {
    const { en, escribir } = crearRepositorio();
    escribir('a.ts', 'a');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'base']);
    en(['rm', '-q', '--cached', 'a.ts']);

    expect(leerCambios(en, 'HEAD')).toEqual({
      presentes: ['a.ts'],
      borrados: [],
    });
  });

  it('gitEn ejecuta git en la carpeta indicada, sin depender del directorio actual', () => {
    const { carpeta, en, escribir } = crearRepositorio();
    escribir('src/a.ts', 'a');
    en(['add', '-A']);
    en(['commit', '-q', '-m', 'base']);
    escribir('src/a.ts', 'cambiado');

    const ejecutar = gitEn(carpeta);
    expect(leerCambios(ejecutar, 'HEAD')).toEqual({
      presentes: ['src/a.ts'],
      borrados: [],
    });
  });
});
