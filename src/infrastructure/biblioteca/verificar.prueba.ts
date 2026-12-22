import { mkdir, mkdtemp, readFile, rename, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { sha256 } from './instantanea.ts';
import { verificarArchivos } from './verificar.ts';
import type { ArchivoEsperado, Verificacion } from './verificar.ts';

let base = '';
let raiz = '';
let cache = '';

const TEXTOS = { '01_a/uno.pdf': 'uno', '01_a/dos.html': 'dos dos', '02_b/tres.txt': '' };
const ESPERADOS: readonly ArchivoEsperado[] = Object.entries(TEXTOS).map(([ruta, texto]) => ({
  ruta,
  bytes: Buffer.byteLength(texto),
  sha256: sha256(texto),
}));

beforeEach(async () => {
  base = await mkdtemp(join(tmpdir(), 'estratos-verificar-'));
  raiz = join(base, 'biblioteca');
  cache = join(base, 'repositorio/.cache/biblioteca/huellas.json');
  for (const [ruta, texto] of Object.entries(TEXTOS)) {
    await mkdir(join(raiz, ruta, '..'), { recursive: true });
    await writeFile(join(raiz, ruta), texto);
  }
});

afterEach(() => rm(base, { recursive: true, force: true }));

const verificar = (archivos = ESPERADOS): Promise<Verificacion> =>
  verificarArchivos({ raiz, archivos, cache });

describe('la comprobación de los documentos en disco', () => {
  it('la primera vez los lee todos; la segunda, ninguno', async () => {
    expect(await verificar()).toEqual({ archivos: 3, leidos: 3, problemas: [] });
    expect(await verificar()).toEqual({ archivos: 3, leidos: 0, problemas: [] });
  });

  it('vuelve a leer solo el que ha cambiado de fecha', async () => {
    await verificar();
    await utimes(join(raiz, '01_a/uno.pdf'), 1, 1);
    expect(await verificar()).toEqual({ archivos: 3, leidos: 1, problemas: [] });
    expect((await verificar()).leidos).toBe(0);
  });

  it('avisa del archivo que falta', async () => {
    await rm(join(raiz, '01_a/dos.html'));
    expect((await verificar()).problemas).toEqual(['Falta «01_a/dos.html» en la biblioteca.']);
  });

  it('avisa del que tiene otro tamaño, sin leerlo', async () => {
    await writeFile(join(raiz, '01_a/uno.pdf'), 'uno y medio');
    expect(await verificar()).toEqual({
      archivos: 3,
      leidos: 2,
      problemas: ['«01_a/uno.pdf» ocupa 11 bytes y el catálogo dice 3.'],
    });
  });

  it('avisa del que tiene el mismo tamaño y otro contenido, también la segunda vez', async () => {
    await writeFile(join(raiz, '01_a/uno.pdf'), 'dos');
    const problema = `«01_a/uno.pdf» no es el archivo del catálogo: su SHA-256 es ${sha256('dos')} y debería ser ${sha256('uno')}.`;
    expect((await verificar()).problemas).toEqual([problema]);
    expect(await verificar()).toEqual({ archivos: 3, leidos: 0, problemas: [problema] });
  });

  it('un enlace simbólico no vale, aunque lleve a un archivo idéntico', async () => {
    await rename(join(raiz, '01_a/uno.pdf'), join(base, 'fuera.pdf'));
    await symlink(join(base, 'fuera.pdf'), join(raiz, '01_a/uno.pdf'));
    expect((await verificar()).problemas).toEqual(['«01_a/uno.pdf» no es un archivo corriente.']);
  });

  it('tampoco si el enlace es una carpeta del camino', async () => {
    await rename(join(raiz, '02_b'), join(base, 'otra'));
    await symlink(join(base, 'otra'), join(raiz, '02_b'));
    expect((await verificar()).problemas).toEqual(['«02_b/tres.txt» pasa por un enlace simbólico.']);
  });

  it('una carpeta con ese nombre tampoco es el archivo', async () => {
    await rm(join(raiz, '02_b/tres.txt'));
    await mkdir(join(raiz, '02_b/tres.txt'));
    expect((await verificar()).problemas).toEqual(['«02_b/tres.txt» no es un archivo corriente.']);
  });

  it('una ruta del catálogo que sale de la biblioteca no se llega a mirar', async () => {
    await writeFile(join(base, 'fuera.pdf'), 'uno');
    const fuera = [{ ruta: '../fuera.pdf', bytes: 3, sha256: sha256('uno') }];
    expect(await verificar(fuera)).toEqual({
      archivos: 1,
      leidos: 0,
      problemas: ['«../fuera.pdf» no es una ruta de dentro de la biblioteca.'],
    });
  });

  it('da los problemas en el orden del catálogo', async () => {
    await rm(raiz, { recursive: true });
    expect((await verificar()).problemas).toEqual(
      ESPERADOS.map(({ ruta }) => `Falta «${ruta}» en la biblioteca.`),
    );
  });

  it('una caché rota, de otro formato o de otra biblioteca no se cree', async () => {
    await verificar();
    const buena = await readFile(cache, 'utf8');
    for (const mala of ['', '{', '[]', '{"formato":1}', buena.replace(raiz, '/otra')]) {
      await writeFile(cache, mala);
      expect((await verificar()).leidos).toBe(3);
    }
  });

  it('olvida lo que ya no está en el catálogo', async () => {
    await verificar();
    await verificar(ESPERADOS.slice(0, 1));
    expect(await readFile(cache, 'utf8')).not.toContain('tres.txt');
  });

  it('si no puede guardar la caché, comprueba igual', async () => {
    await writeFile(join(base, 'repositorio'), 'un archivo donde iría la carpeta');
    expect(await verificar()).toEqual({ archivos: 3, leidos: 3, problemas: [] });
  });
});
