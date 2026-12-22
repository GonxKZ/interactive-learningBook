/** La orden de verdad, ejecutada como la ejecuta quien la usa. */
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CORRECCIONES } from './archivos.ts';

const ORDEN = path.join(import.meta.dirname, 'comprobar.ts');
let repositorio = '';

beforeEach(async () => {
  repositorio = await mkdtemp(path.join(tmpdir(), 'estratos-ortografia-'));
  await cp('datos/instantanea', path.join(repositorio, 'datos/instantanea'), { recursive: true });
  await cp('datos/ortografia', path.join(repositorio, 'datos/ortografia'), { recursive: true });
});

afterEach(() => rm(repositorio, { recursive: true, force: true }));

/** Sin biblioteca, como en la integración continua. */
function comprobar(): { readonly estado: number | null; readonly salida: string } {
  const { status, stdout, stderr } = spawnSync(process.execPath, [ORDEN], {
    cwd: repositorio,
    encoding: 'utf8',
    env: { ...process.env, BIBLIOTECA_RAIZ: '/no/existe' },
  });
  return { estado: status, salida: stdout + stderr };
}

async function cambiar(archivo: string, de: string | RegExp, a: string): Promise<void> {
  const ruta = path.join(repositorio, archivo);
  const antes = await readFile(ruta, 'utf8');
  const despues = antes.replace(de, a);
  expect(despues).not.toBe(antes);
  await writeFile(ruta, despues);
}

describe('pnpm ortografia', () => {
  it('compara cada corrección con su texto original, sin necesitar la biblioteca', () => {
    const { estado, salida } = comprobar();
    expect(salida).toMatch(
      /^✓ \d+ textos corregidos de los 1715 del grafo, en \d+ elementos\. Todos respetan el original: solo ponen tildes, eñes y diéresis\.$/mu,
    );
    expect(estado).toBe(0);
  });

  it('descubre una letra cambiada', async () => {
    await cambiar(CORRECCIONES, 'á', 'ó');
    const { estado, salida } = comprobar();
    expect(estado).toBe(1);
    expect(salida).toMatch(/^✗ .+«.*» en el original, «.*» en la corrección/mu);
  });

  it('con la instantánea tocada a mano no compara nada, y lo dice sin una traza', async () => {
    await cambiar('datos/instantanea/hitos.jsonl', 'a', 'e');
    const { estado, salida } = comprobar();
    expect(estado).toBe(1);
    expect(salida).toMatch(/^✗ datos\/instantanea\/hitos\.jsonl no coincide con su sello/mu);
    expect(salida).not.toContain('    at ');
  });

  it('sin el archivo de correcciones dice cuál falta', async () => {
    await rm(path.join(repositorio, CORRECCIONES));
    const { estado, salida } = comprobar();
    expect([estado, salida]).toEqual([1, `✗ Falta ${CORRECCIONES}.\n`]);
  });
});
