import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CATALOGO_VACIO, GRAFO_VACIO } from './_pruebas/maestros.ts';
import { huella } from './instantanea.ts';
import { leerMaestros } from './maestros.ts';

let raiz = '';

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'estratos-maestros-'));
});

afterEach(async () => {
  await rm(raiz, { recursive: true, force: true });
});

const problemas = async (): Promise<readonly string[]> => {
  const leidos = await leerMaestros(raiz);
  return leidos.ok ? [] : leidos.problemas;
};

describe('los maestros', () => {
  it('tienen que estar los dos', async () => {
    expect(await problemas()).toEqual([
      'Falta CATALOGO_MAESTRO.json en la biblioteca.',
      'Falta GRAFO_RELACIONAL_Y_CRONOLOGIA.json en la biblioteca.',
    ]);
  });

  it('tienen que ser JSON en UTF-8', async () => {
    await writeFile(join(raiz, 'CATALOGO_MAESTRO.json'), '{"items": [');
    await writeFile(join(raiz, 'GRAFO_RELACIONAL_Y_CRONOLOGIA.json'), new Uint8Array([0x7b, 0xff, 0x7d]));
    expect(await problemas()).toEqual([
      'CATALOGO_MAESTRO.json no es JSON válido.',
      'GRAFO_RELACIONAL_Y_CRONOLOGIA.json no está en UTF-8.',
    ]);
  });

  it('pasan por su esquema, que dice dónde falla cada uno', async () => {
    await writeFile(join(raiz, 'CATALOGO_MAESTRO.json'), '{"schema_version": "1.0"}');
    await writeFile(join(raiz, 'GRAFO_RELACIONAL_Y_CRONOLOGIA.json'), '[]');
    const lista = await problemas();
    expect(lista[0]).toBe('CATALOGO_MAESTRO.json › schema_version: se esperaba «2.0» y hay el texto «1.0».');
    expect(lista.at(-1)).toBe('GRAFO_RELACIONAL_Y_CRONOLOGIA.json: se esperaba un objeto y hay una lista.');
  });

  it('dan su huella, la de los bytes tal como están en disco', async () => {
    const { leidos, catalogo, grafo } = await escribirMaestrosMinimos();
    expect(leidos.ok).toBe(true);
    if (!leidos.ok) return;
    expect(leidos.valor.huellas).toEqual({
      'CATALOGO_MAESTRO.json': huella(new TextEncoder().encode(catalogo)),
      'GRAFO_RELACIONAL_Y_CRONOLOGIA.json': huella(new TextEncoder().encode(grafo)),
    });
    expect(leidos.valor.catalogo.items).toEqual([]);
  });
});

async function escribirMaestrosMinimos() {
  const catalogo = `\uFEFF${JSON.stringify(CATALOGO_VACIO, null, 2)}`;
  const grafo = JSON.stringify(GRAFO_VACIO);
  await writeFile(join(raiz, 'CATALOGO_MAESTRO.json'), catalogo);
  await writeFile(join(raiz, 'GRAFO_RELACIONAL_Y_CRONOLOGIA.json'), grafo);
  return { leidos: await leerMaestros(raiz), catalogo, grafo };
}
