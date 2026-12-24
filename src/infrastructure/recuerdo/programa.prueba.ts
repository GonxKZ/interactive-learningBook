import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { archivosDelPrograma, huellaDelPrograma, RAIZ_DEL_PROGRAMA } from './programa.ts';

const PROYECTO: Readonly<Record<string, string>> = {
  'package.json': JSON.stringify({ imports: { '#dominio/*': './src/domain/*', '#raro': './x.ts' } }),
  'pnpm-lock.yaml': 'versiones: 1',
  'src/lector.ts': `import { partir } from './partir.ts';\nimport type { Frase } from '#dominio/frase.ts';\nimport { visit } from 'unist-util-visit';\n`,
  'src/partir.ts': `export { corte } from './corte.ts';\nconst luego = () => import('../datos/lista.json');\n`,
  'src/corte.ts': `import { partir } from './partir.ts';\n`,
  'src/domain/frase.ts': 'export type Frase = string;\n',
  'src/domain/otra.ts': 'export const NADA = 0;\n',
  'datos/lista.json': '[]',
};
let raiz = '';
const escribir = async (archivo: string, texto: string): Promise<void> => {
  await mkdir(dirname(join(raiz, archivo)), { recursive: true });
  await writeFile(join(raiz, archivo), texto);
};
beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'programa-'));
  for (const [archivo, texto] of Object.entries(PROYECTO)) await escribir(archivo, texto);
});
afterEach(async () => {
  await rm(raiz, { recursive: true, force: true });
});

describe('archivosDelPrograma', () => {
  test('sigue todo lo que importa un archivo, aunque se importen en círculo', async () => {
    expect([...(await archivosDelPrograma(raiz, ['src/lector.ts'])).keys()].sort()).toEqual([
      'datos/lista.json',
      'src/corte.ts',
      'src/domain/frase.ts',
      'src/lector.ts',
      'src/partir.ts',
    ]);
  });

  test('un archivo que falta es un error: su huella no diría nada', async () => {
    await expect(archivosDelPrograma(raiz, ['src/no-esta.ts'])).rejects.toThrow('no-esta.ts');
  });

  test('en el lector de capítulos encuentra lo que usa de verdad', async () => {
    const archivos = [
      ...(await archivosDelPrograma(RAIZ_DEL_PROGRAMA, ['src/infrastructure/contenido/lector.ts'])).keys(),
    ];
    expect(archivos).toEqual(
      expect.arrayContaining([
        'src/infrastructure/contenido/lector.ts',
        'src/infrastructure/contenido/mdast.ts',
        'src/infrastructure/contenido/titulares.ts',
        'src/application/direcciones.ts',
      ]),
    );
  });
});

describe('huellaDelPrograma', () => {
  const huella = (): Promise<string> => huellaDelPrograma(raiz, ['src/lector.ts']);

  test.each([
    { que: 'él mismo', archivo: 'src/lector.ts' },
    { que: 'algo que importa', archivo: 'src/partir.ts' },
    { que: 'algo que importa lo que importa', archivo: 'src/corte.ts' },
    { que: 'algo que importa por su alias', archivo: 'src/domain/frase.ts' },
    { que: 'un dato que carga más tarde', archivo: 'datos/lista.json' },
    { que: 'la versión de una biblioteca', archivo: 'pnpm-lock.yaml' },
  ])('cambia si cambia $que', async ({ archivo }) => {
    const antes = await huella();
    await escribir(archivo, `${PROYECTO[archivo] ?? ''}\n`);
    expect(await huella()).not.toBe(antes);
  });

  test('no cambia con lo que no usa, ni de una vez para otra', async () => {
    const antes = await huella();
    await escribir('src/domain/otra.ts', 'export const NADA = 1;\n');
    expect(await huella()).toBe(antes);
  });

  test('pasar algo de un archivo a otro la cambia, aunque el texto sea el mismo', async () => {
    const antes = await huella();
    await escribir('src/lector.ts', (PROYECTO['src/lector.ts'] ?? '').replace('./partir.ts', './cortar.ts'));
    await escribir('src/cortar.ts', PROYECTO['src/partir.ts'] ?? '');
    expect(await huella()).not.toBe(antes);
  });
});
