import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { conObra, DATOS } from '#dominio/hipergrafo/_pruebas/datos.ts';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';
import { maestrosDe } from './_pruebas/maestros.ts';
import { repositorioDePrueba } from './_pruebas/repositorio.ts';
import type { RepositorioDePrueba } from './_pruebas/repositorio.ts';
import { ErrorDeBiblioteca } from './biblioteca.ts';
import { comprobarBiblioteca } from './completa.ts';
import { escribirInstantanea, proyectar, sha256 } from './instantanea.ts';
import { leerMaestros } from './maestros.ts';

let repositorio: RepositorioDePrueba | undefined;

afterEach(async () => {
  await repositorio?.borrar();
  repositorio = undefined;
});

/** Los datos de prueba con los archivos que de verdad se escriben en disco. */
const EN_DISCO: DatosOriginales = {
  ...DATOS,
  obras: DATOS.obras.map((obra) =>
    obra.local_path === null
      ? obra
      : { ...obra, sha256: sha256(obra.local_path), size_bytes: Buffer.byteLength(obra.local_path) },
  ),
};

async function preparar(
  datos: DatosOriginales = EN_DISCO,
): Promise<{ repositorio: string; entorno: Record<string, string>; raiz: string }> {
  repositorio = await repositorioDePrueba(null);
  const { catalogo, grafo } = maestrosDe(datos);
  await repositorio.escribir('biblioteca/CATALOGO_MAESTRO.json', catalogo);
  await repositorio.escribir('biblioteca/GRAFO_RELACIONAL_Y_CRONOLOGIA.json', grafo);
  for (const { local_path: ruta } of datos.obras) {
    if (ruta !== null) await repositorio.escribir(`biblioteca/${ruta}`, ruta);
  }
  const raiz = join(repositorio.ruta, 'biblioteca');
  const maestros = await leerMaestros(raiz);
  if (!maestros.ok) throw new Error(maestros.problemas.join('\n'));
  await repositorio.escribirInstantanea(
    escribirInstantanea(proyectar(maestros.valor.catalogo, maestros.valor.grafo), maestros.valor.huellas),
  );
  return { repositorio: repositorio.ruta, entorno: { BIBLIOTECA_RAIZ: raiz }, raiz };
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
    const { raiz, ...orden } = await preparar();
    const conArchivo = EN_DISCO.obras.filter((obra) => obra.local_path !== null).length;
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
    const orden = await preparar();
    const [ruta = ''] = EN_DISCO.obras.flatMap((obra) => (obra.local_path === null ? [] : [obra.local_path]));
    await rm(join(orden.raiz, ruta));
    expect(await problemas(comprobarBiblioteca(orden))).toEqual([`Falta «${ruta}» en la biblioteca.`]);
  });

  it('una instantánea que no sale de los maestros también, y dice cómo se arregla', async () => {
    const orden = await preparar();
    const cambiados = conObra('norma-c', { title: 'Otro título' });
    await repositorio?.escribir('biblioteca/CATALOGO_MAESTRO.json', maestrosDe(cambiados).catalogo);
    const encontrados = await problemas(comprobarBiblioteca(orden));
    expect(encontrados.length).toBeGreaterThan(1);
    expect(encontrados.at(-1)).toBe('La instantánea no está al día: se regenera con «pnpm instantanea».');
  });

  it('unos maestros rotos también', async () => {
    const orden = await preparar();
    await repositorio?.escribir('biblioteca/CATALOGO_MAESTRO.json', '{');
    expect(await problemas(comprobarBiblioteca(orden))).toEqual(['CATALOGO_MAESTRO.json no es JSON válido.']);
  });
});
