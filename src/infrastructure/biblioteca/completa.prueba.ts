import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { conObra, DATOS } from '#dominio/hipergrafo/_pruebas/datos.ts';
import { bibliotecaDePrueba } from './_pruebas/completa.ts';
import type { BibliotecaDePrueba } from './_pruebas/completa.ts';
import { maestrosDe } from './_pruebas/maestros.ts';
import { ErrorDeBiblioteca } from './biblioteca.ts';
import { comprobarBiblioteca } from './completa.ts';

let preparada: BibliotecaDePrueba | undefined;

afterEach(async () => {
  await preparada?.borrar();
  preparada = undefined;
});

interface Orden {
  readonly repositorio: string;
  readonly entorno: Readonly<Record<string, string>>;
}

async function preparar(): Promise<BibliotecaDePrueba & { readonly orden: Orden }> {
  preparada = await bibliotecaDePrueba();
  const { repositorio, raiz } = preparada;
  return { ...preparada, orden: { repositorio, entorno: { BIBLIOTECA_RAIZ: raiz } } };
}

async function problemas(accion: Promise<unknown>): Promise<readonly string[]> {
  try {
    await accion;
  } catch (error) {
    if (error instanceof ErrorDeBiblioteca) return error.problemas;
    throw error;
  }
  return [];
}

describe('la comprobación de la biblioteca antes de construir', () => {
  it('con la biblioteca en disco, comprueba cada documento y da su raíz', async () => {
    const { raiz, orden } = await preparar();
    const conArchivo = DATOS.obras.filter((obra) => obra.local_path !== null).length;
    expect(await comprobarBiblioteca(orden)).toEqual({
      modo: 'completa',
      raiz,
      archivos: conArchivo,
      leidos: conArchivo,
    });
    expect(await comprobarBiblioteca(orden)).toMatchObject({ modo: 'completa', leidos: 0 });
  });

  it('sin ella, usa la instantánea', async () => {
    const { repositorio: ruta } = await preparar();
    expect(
      await comprobarBiblioteca({ repositorio: ruta, entorno: { BIBLIOTECA_RAIZ: '/no/existe' } }),
    ).toEqual({
      modo: 'instantanea',
    });
  });

  it('un documento cambiado detiene la construcción', async () => {
    const { raiz, orden } = await preparar();
    const [ruta = ''] = DATOS.obras.flatMap((obra) => (obra.local_path === null ? [] : [obra.local_path]));
    await rm(join(raiz, ruta));
    expect(await problemas(comprobarBiblioteca(orden))).toEqual([`Falta «${ruta}» en la biblioteca.`]);
  });

  it('una instantánea que no sale de los maestros también, y dice cómo se arregla', async () => {
    const { orden, escribir } = await preparar();
    const cambiados = conObra('norma-c', { title: 'Otro título' });
    await escribir('biblioteca/CATALOGO_MAESTRO.json', maestrosDe(cambiados).catalogo);
    const encontrados = await problemas(comprobarBiblioteca(orden));
    expect(encontrados.length).toBeGreaterThan(1);
    expect(encontrados.at(-1)).toBe('La instantánea no está al día: se regenera con «pnpm instantanea».');
  });

  it('unos maestros rotos también', async () => {
    const { orden, escribir } = await preparar();
    await escribir('biblioteca/CATALOGO_MAESTRO.json', '{');
    expect(await problemas(comprobarBiblioteca(orden))).toEqual(['CATALOGO_MAESTRO.json no es JSON válido.']);
  });
});
