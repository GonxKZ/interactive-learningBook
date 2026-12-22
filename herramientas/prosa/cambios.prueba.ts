import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cambiosDeLaRama } from './cambios.ts';
import { ejecutar } from './orden.ts';

const MAL = 'Cabe destacar que la caché ayuda.\n';
let raiz = '';

function escribir(ruta: string, texto: string): void {
  mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
  writeFileSync(join(raiz, ruta), texto);
}
const git = (...argumentos: readonly string[]): string =>
  execFileSync('git', ['-c', 'user.name=a', '-c', 'user.email=a@b.c', ...argumentos], {
    cwd: raiz,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
function confirmar(mensaje: string): void {
  git('add', '-A');
  git('commit', '-qm', mensaje);
}
/** Lo que hay ahora en la rama en la que se está pasa a ser el `main` de GitHub. */
const publicar = (): string => git('update-ref', 'refs/remotes/origin/main', 'HEAD');

/** Por qué no se sabe qué ha cambiado, o nada si se sabe. */
function problema(): string {
  const cambios = cambiosDeLaRama(raiz);
  return 'problema' in cambios ? cambios.problema : '';
}

beforeEach(() => {
  raiz = mkdtempSync(join(tmpdir(), 'prosa-rama-'));
  git('init', '-q', '-b', 'main');
  escribir('contenido/v1/de-antes.mdx', MAL);
  escribir('contenido/v1/borrado.mdx', MAL);
  escribir('contenido/ontologia/pila.ts', "export default { termino: 'pila' };\n");
  confirmar('primero');
  publicar();
  git('switch', '-qc', 'rama');
});

afterEach(() => {
  rmSync(raiz, { recursive: true, force: true });
});

describe('qué cambia una rama', () => {
  it('sus commits, lo que está sin confirmar y lo que git todavía no sigue', () => {
    escribir('contenido/v1/confirmado.mdx', 'Uno.\n');
    confirmar('uno');
    escribir('contenido/v1/preparado.mdx', 'Dos.\n');
    git('add', '-A');
    escribir('contenido/v1/de-antes.mdx', 'Tres.\n');
    escribir('contenido/v1/nuevo con eñe.mdx', 'Cuatro.\n');
    expect(cambiosDeLaRama(raiz)).toEqual({
      rutas: [
        'contenido/v1/confirmado.mdx',
        'contenido/v1/de-antes.mdx',
        'contenido/v1/nuevo con eñe.mdx',
        'contenido/v1/preparado.mdx',
      ],
    });
  });

  it('no lo que ha cambiado en main, aunque la rama ya lo haya mezclado', () => {
    escribir('contenido/v1/mio.mdx', 'Mío.\n');
    confirmar('mío');
    git('switch', '-q', 'main');
    escribir('contenido/v1/ajeno.mdx', MAL);
    confirmar('ajeno');
    publicar();
    git('switch', '-q', 'rama');
    expect(cambiosDeLaRama(raiz)).toEqual({ rutas: ['contenido/v1/mio.mdx'] });
    git('merge', '-q', '--no-edit', 'main');
    expect(cambiosDeLaRama(raiz)).toEqual({ rutas: ['contenido/v1/mio.mdx'] });
  });

  it('sin la copia de GitHub, se compara con el main de aquí', () => {
    git('update-ref', '-d', 'refs/remotes/origin/main');
    escribir('contenido/v1/mio.mdx', 'Mío.\n');
    expect(cambiosDeLaRama(raiz)).toEqual({ rutas: ['contenido/v1/mio.mdx'] });
  });

  it('si no encuentra de dónde sale, lo dice', () => {
    git('update-ref', '-d', 'refs/remotes/origin/main');
    git('branch', '-qD', 'main');
    expect(problema()).toMatch(/^origin\/main: .+; main: .+/u);
    // Una rama que no comparte nada con `main`: git no escribe ningún motivo.
    git('checkout', '-q', '--orphan', 'suelta');
    confirmar('suelta');
    git('update-ref', 'refs/heads/main', 'rama');
    expect(problema()).toContain('main: no tiene ningún commit en común con esta rama');
  });
});

describe('pnpm prosa sin rutas', () => {
  it('revisa solo lo que cambia la rama', () => {
    escribir('contenido/v1/mio.mdx', MAL);
    rmSync(join(raiz, 'contenido/v1/borrado.mdx'));
    escribir('docs/nota.md', MAL);
    escribir('src/domain/instrumentos/ins-x/motor.ts', "export const a = 'Cabe destacar.';\n");
    const { salida, codigo, nota } = ejecutar([], raiz);
    expect(salida).toContain('contenido/v1/mio.mdx:1:1  error  cubrirse');
    expect(salida).toContain('1 error y ningún aviso en 1 de 1 archivo.');
    expect(codigo).toBe(1);
    expect(nota).toBeUndefined();
  });

  it('si no cambia ningún texto, dice cómo revisarlo entero', () => {
    const { salida, codigo, nota } = ejecutar([], raiz);
    expect([salida, codigo]).toEqual(['Ningún error ni aviso en 0 archivos.\n', 0]);
    expect(nota).toBe(
      'Esta rama no cambia ningún texto del libro. Para revisarlo entero, pnpm prosa --todo.\n',
    );
  });

  it.each([
    [
      'una regla',
      () => {
        escribir('src/domain/prosa/nueva.ts', 'export {};\n');
      },
    ],
    [
      'el que lee los archivos',
      () => {
        escribir('herramientas/prosa/extraer.ts', 'export {};\n');
      },
    ],
    [
      'un término',
      () => {
        escribir('contenido/ontologia/pila.ts', "export default { termino: 'cola' };\n");
      },
    ],
    [
      'un término borrado',
      () => {
        rmSync(join(raiz, 'contenido/ontologia/pila.ts'));
      },
    ],
  ])('si cambia %s, avisa de que puede cambiar lo que nadie ha tocado', (_que, cambiar) => {
    cambiar();
    expect(ejecutar([], raiz).nota).toMatch(/puede cambiar lo que se dice de textos que no ha tocado/u);
  });

  it('una prueba de las reglas no cambia lo que dicen', () => {
    escribir('src/domain/prosa/nueva.prueba.ts', 'export {};\n');
    expect(ejecutar([], raiz).nota).toMatch(/^Esta rama no cambia ningún texto/u);
  });

  it('si git no contesta, falla: no es lo mismo que no haber cambiado nada', () => {
    rmSync(join(raiz, '.git'), { recursive: true });
    const { salida, codigo } = ejecutar([], raiz);
    expect(codigo).toBe(1);
    expect(salida).toMatch(
      /^No se sabe qué textos cambia esta rama \(.+\)\. Di qué archivos quieres revisar, o usa --todo\.\n$/u,
    );
  });
});
