import { mkdir, mkdtemp, rename, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { archivosDelPrograma, leerPrograma, RAIZ_DEL_PROGRAMA } from './programa.ts';

const PROYECTO: Readonly<Record<string, string>> = {
  'package.json': JSON.stringify({ imports: { '#dominio/*': './src/domain/*', '#raro': './x.ts' } }),
  'pnpm-lock.yaml': 'versiones: 1',
  'node_modules/.pnpm/lock.yaml': 'versiones: 1',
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

describe('leerPrograma', () => {
  const huella = async (): Promise<string> => (await leerPrograma(raiz, ['src/lector.ts'])).huella;

  test.each([
    { que: 'él mismo', archivo: 'src/lector.ts' },
    { que: 'algo que importa', archivo: 'src/partir.ts' },
    { que: 'algo que importa lo que importa', archivo: 'src/corte.ts' },
    { que: 'algo que importa por su alias', archivo: 'src/domain/frase.ts' },
    { que: 'un dato que carga más tarde', archivo: 'datos/lista.json' },
    { que: 'la versión instalada de una biblioteca', archivo: 'node_modules/.pnpm/lock.yaml' },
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

  test('una versión pedida y sin instalar no cambia nada: se sigue calculando con la de antes', async () => {
    const antes = await huella();
    await escribir('pnpm-lock.yaml', 'versiones: 2');
    expect(await huella()).toBe(antes);
  });

  test('pasar algo de un archivo a otro la cambia, aunque el texto sea el mismo', async () => {
    const antes = await huella();
    await escribir('src/lector.ts', (PROYECTO['src/lector.ts'] ?? '').replace('./partir.ts', './cortar.ts'));
    await escribir('src/cortar.ts', PROYECTO['src/partir.ts'] ?? '');
    expect(await huella()).not.toBe(antes);
  });

  describe('sigueIgual', () => {
    /** Los archivos de la prueba se acaban de escribir: es como si el proceso arrancase dentro de un minuto. */
    const DESPUES = Date.now() + 60_000;
    const enMarcha = async (desde = DESPUES) => leerPrograma(raiz, ['src/lector.ts'], desde);

    test('con todo como estaba al arrancar', async () => {
      expect(await (await enMarcha()).sigueIgual()).toBe(true);
    });

    test.each([
      { que: 'se escribe otra vez', archivo: 'src/corte.ts' },
      { que: 'se instala una biblioteca', archivo: 'node_modules/.pnpm/lock.yaml' },
    ])('no, si después de arrancar $que', async ({ archivo }) => {
      const { sigueIgual } = await enMarcha(Date.now() - 60_000);
      await escribir(archivo, PROYECTO[archivo] ?? '');
      expect(await sigueIgual()).toBe(false);
    });

    test('no, si se cambia por otro con fecha antigua, como al deshacer un cambio con `mv`', async () => {
      const arranque = Date.now() - 60_000;
      await escribir('src/viejo.ts', PROYECTO['src/corte.ts'] ?? '');
      await utimes(join(raiz, 'src/viejo.ts'), new Date(0), new Date(0));
      const { sigueIgual } = await enMarcha(arranque);
      await rename(join(raiz, 'src/viejo.ts'), join(raiz, 'src/corte.ts'));
      expect(await sigueIgual()).toBe(false);
    });

    test('no, si desaparece uno', async () => {
      const { sigueIgual } = await enMarcha();
      await rm(join(raiz, 'src/corte.ts'));
      expect(await sigueIgual()).toBe(false);
    });
  });
});
