/**
 * La construcción con la biblioteca y sin ella. Aquí solo se mira si sigue adelante y qué cuenta; que cada
 * documento es el suyo se prueba en `src/infrastructure/biblioteca/`.
 */
import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const CARPETA = join('.cache', 'construccion', 'biblioteca');

let temporal = '';

beforeAll(async () => {
  temporal = await mkdtemp(join(tmpdir(), 'estratos-biblioteca-'));
  await rm(join(RAIZ, CARPETA), { recursive: true, force: true });
  await mkdir(join(RAIZ, CARPETA, 'capitulos/v1'), { recursive: true });
  await writeFile(join(RAIZ, CARPETA, 'capitulos/v1/uno.mdx'), '## Uno\n\nUn capítulo.');
});

afterAll(() => rm(temporal, { recursive: true, force: true }));

async function construirCon(biblioteca: string): Promise<{ codigo: number | null; registro: string }> {
  const opciones = { root: RAIZ, outDir: join(CARPETA, 'dist'), cacheDir: join(CARPETA, 'cache') };
  const orden = `import { build } from 'astro'; await build(${JSON.stringify(opciones)});`;
  const proceso = spawn(process.execPath, ['--input-type=module', '--eval', orden], {
    cwd: RAIZ,
    env: {
      PATH: process.env['PATH'],
      HOME: process.env['HOME'],
      ASTRO_TELEMETRY_DISABLED: '1',
      NO_COLOR: '1',
      ESTRATOS_CAPITULOS: `./${join(CARPETA, 'capitulos')}`,
      BIBLIOTECA_RAIZ: biblioteca,
    },
  });
  const trozos: string[] = [];
  for (const flujo of [proceso.stdout, proceso.stderr])
    flujo.setEncoding('utf8').on('data', (trozo: string) => trozos.push(trozo));
  const codigo = await new Promise<number | null>((listo, fallo) => {
    proceso.on('error', fallo).on('close', listo);
  });
  return { codigo, registro: trozos.join('') };
}

describe('la biblioteca al construir', () => {
  it('si no está, se construye con la instantánea y se dice', async () => {
    const { codigo, registro } = await construirCon('/no/existe');
    expect(registro).toContain('Sin la biblioteca en disco');
    expect(codigo).toBe(0);
  });

  it('si está y no es la del libro, la construcción se detiene y dice por qué', async () => {
    await writeFile(join(temporal, 'CATALOGO_MAESTRO.json'), '{}');
    const { codigo, registro } = await construirCon(temporal);
    expect(codigo).not.toBe(0);
    expect(registro).toContain('La biblioteca no se puede abrir');
    expect(registro).toContain('Falta GRAFO_RELACIONAL_Y_CRONOLOGIA.json en la biblioteca.');
  });
});
