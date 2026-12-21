import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { conObra, DATOS, ORIGEN } from '#dominio/hipergrafo/_pruebas/datos.ts';
import type { DatosOriginales } from '#dominio/hipergrafo/original.ts';
import { maestrosDe } from '#infra/biblioteca/_pruebas/maestros.ts';
import { repositorioDePrueba } from '#infra/biblioteca/_pruebas/repositorio.ts';
import type { RepositorioDePrueba } from '#infra/biblioteca/_pruebas/repositorio.ts';
import { cargarBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { instantanea } from './instantanea.ts';

let repositorio: RepositorioDePrueba | undefined;

afterEach(async () => {
  await repositorio?.borrar();
  repositorio = undefined;
});

/** Un repositorio sin instantánea con la biblioteca en `biblioteca/`. */
async function conBiblioteca(
  datos: DatosOriginales = DATOS,
): Promise<RepositorioDePrueba & { raiz: string }> {
  repositorio = await repositorioDePrueba(null);
  const { catalogo, grafo } = maestrosDe(datos);
  await repositorio.escribir('biblioteca/CATALOGO_MAESTRO.json', catalogo);
  await repositorio.escribir('biblioteca/GRAFO_RELACIONAL_Y_CRONOLOGIA.json', grafo);
  return { ...repositorio, raiz: join(repositorio.ruta, 'biblioteca') };
}

const ejecutar = (ruta: string, raiz: string, comprobar = false) =>
  instantanea({ repositorio: ruta, entorno: { BIBLIOTECA_RAIZ: raiz }, comprobar });

describe('pnpm instantanea', () => {
  it('escribe la instantánea de los maestros, que luego abre la biblioteca', async () => {
    const { ruta, raiz } = await conBiblioteca();
    const { codigo, lineas } = await ejecutar(ruta, raiz);
    expect(codigo).toBe(0);
    expect(lineas).toEqual([
      `Biblioteca: ${raiz}`,
      '✓ Instantánea regenerada en datos/instantanea: 6 obras, 2 hitos, 2 aristas, 1 hiperarista, 1 ruta y 3 carpetas.',
    ]);
    expect((await readdir(join(ruta, 'datos/instantanea'))).sort()).toEqual([
      'aristas.jsonl',
      'carpetas.jsonl',
      'hiperaristas.jsonl',
      'hitos.jsonl',
      'obras.jsonl',
      'rutas.jsonl',
      'sello.json',
    ]);
    const biblioteca = await cargarBiblioteca(ruta);
    expect(biblioteca.recursos.size).toBe(6);
  });

  it('no publica los datos personales de los documentos de origen', async () => {
    const personal = conObra(ORIGEN.id, {
      authors: ['Una Persona'],
      canonical_url: 'file:///home/usuario/Descargas/encargo.md',
    });
    const { ruta, raiz } = await conBiblioteca(personal);
    expect((await ejecutar(ruta, raiz)).codigo).toBe(0);
    const obras = await readFile(join(ruta, 'datos/instantanea/obras.jsonl'), 'utf8');
    expect(obras).not.toContain('Una Persona');
    expect(obras).not.toContain('Descargas');
  });

  it('borra lo que sobra de una instantánea anterior', async () => {
    const { ruta, raiz, escribir } = await conBiblioteca();
    await escribir('datos/instantanea/viejo.jsonl', '');
    await ejecutar(ruta, raiz);
    expect(await readdir(join(ruta, 'datos/instantanea'))).not.toContain('viejo.jsonl');
  });

  it('no escribe nada si la guardia de publicación lo rechazaría', async () => {
    const enorme = conObra('libro-abierto', { title: 'x'.repeat(5 * 1024 * 1024) });
    const { ruta, raiz } = await conBiblioteca(enorme);
    const { codigo, lineas } = await ejecutar(ruta, raiz);
    expect(codigo).toBe(1);
    expect(lineas.slice(1)).toEqual([
      '✗ datos/instantanea/obras.jsonl: pesa 5.0 MiB (máximo 4)',
      'No se ha escrito nada: el repositorio es público.',
    ]);
    await expect(readdir(join(ruta, 'datos/instantanea'))).rejects.toThrow();
  });

  it('dice qué falla en los maestros y no escribe nada', async () => {
    const { ruta, raiz, escribir } = await conBiblioteca();
    await escribir('biblioteca/GRAFO_RELACIONAL_Y_CRONOLOGIA.json', '[]');
    const { codigo, lineas } = await ejecutar(ruta, raiz);
    expect(codigo).toBe(1);
    expect(lineas.slice(1)).toEqual([
      '✗ GRAFO_RELACIONAL_Y_CRONOLOGIA.json: se esperaba un objeto y hay una lista.',
    ]);
  });

  it('sin biblioteca no puede regenerarla', async () => {
    repositorio = await repositorioDePrueba(null);
    const { codigo, lineas } = await ejecutar(repositorio.ruta, '/no/existe');
    expect(codigo).toBe(1);
    expect(lineas).toEqual([
      '✗ No encuentro la biblioteca: BIBLIOTECA_RAIZ no apunta a una carpeta con CATALOGO_MAESTRO.json, y sin ella no se puede regenerar la instantánea.',
    ]);
  });
});

describe('pnpm instantanea --comprobar', () => {
  it('con la biblioteca, compara la versionada con la que sale de los maestros', async () => {
    const { ruta, raiz, escribir } = await conBiblioteca();
    await ejecutar(ruta, raiz);
    expect((await ejecutar(ruta, raiz, true)).lineas.at(-1)).toBe(
      '✓ La instantánea coincide con los maestros.',
    );
    const { catalogo } = maestrosDe(conObra('norma-c', { title: 'Otro título' }));
    await escribir('biblioteca/CATALOGO_MAESTRO.json', catalogo);
    const { codigo, lineas } = await ejecutar(ruta, raiz, true);
    expect(codigo).toBe(1);
    expect(lineas.slice(1)).toEqual([
      '✗ datos/instantanea/obras.jsonl no coincide con los maestros desde la línea 4.',
      '✗ datos/instantanea/sello.json no coincide con los maestros desde la línea 5.',
      'La instantánea no está al día: se regenera con «pnpm instantanea».',
    ]);
  });

  it('sin la biblioteca, comprueba solo el sello y lo dice', async () => {
    const { ruta, raiz, escribir } = await conBiblioteca();
    await ejecutar(ruta, raiz);
    const sin = (await ejecutar(ruta, '/no/existe', true)).lineas;
    expect(sin).toEqual([
      'Sin biblioteca: se comprueba el sello de la instantánea, no si coincide con los maestros.',
      '✓ El sello de la instantánea es correcto.',
    ]);
    await escribir('datos/instantanea/rutas.jsonl', '');
    const { codigo, lineas } = await ejecutar(ruta, '/no/existe', true);
    expect(codigo).toBe(1);
    expect(lineas.slice(1)).toEqual([
      '✗ datos/instantanea/rutas.jsonl no coincide con su sello: se ha cambiado a mano. Se regenera con «pnpm instantanea», que lee los maestros.',
    ]);
  });
});
