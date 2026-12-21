import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { leerRayosX, revisarRayosX } from './rayosx.ts';

let raiz = '';
const escribir = async (ruta: string, contenido: string): Promise<void> => {
  await mkdir(dirname(join(raiz, ruta)), { recursive: true });
  await writeFile(join(raiz, ruta), contenido);
};
const manifiesto = {
  id: 'rx-suma',
  titulo: 'Una suma',
  archivo: 'suma.c',
  capas: [{ id: 'o2', genera: 'ensamblador', opciones: '-O2' }],
  explicadas: [
    {
      id: 'norma',
      explica: 'semantica',
      variante: 'C23 · 6.5.7',
      categoria: 'norma',
      cita: { recurso: 'iso-c23', lugar: '§6.5.7' },
      lineas: [{ texto: 'Los dos operandos son int.', en: 'a + b', sigueEn: ['termino:entero'] }],
    },
  ],
  notas: [{ capa: 'o2', contiene: 'lea', de: 'a + b', texto: 'Suma sin tocar las banderas.' }],
};

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'estratos-rayosx-'));
  await escribir('rayosx/rx-suma/manifiesto.json', JSON.stringify(manifiesto));
  await escribir('rayosx/rx-suma/suma.c', 'int suma(int a, int b) {\n  return a + b;\n}\n');
});
afterEach(() => rm(raiz, { recursive: true, force: true }));

describe('revisar los rayos X del repositorio', () => {
  it('sin carpeta rayosx no hay nada que revisar', async () => {
    expect(await revisarRayosX(join(raiz, 'no-existe'))).toEqual([]);
  });

  it('unos rayos X bien escritos no tienen problemas', async () => {
    expect(await revisarRayosX(raiz)).toEqual([]);
    const lectura = await leerRayosX(raiz, 'rx-suma');
    expect(lectura.bien && lectura.carpeta.codigo).toBe('int suma(int a, int b) {\n  return a + b;\n}\n');
  });

  it('una clave mal escrita dice qué campo falla', async () => {
    await escribir(
      'rayosx/rx-suma/manifiesto.json',
      JSON.stringify({ ...manifiesto, capas: [{ id: 'o2', genra: 'ensamblador' }] }),
    );
    expect(await revisarRayosX(raiz)).toEqual([
      expect.stringMatching(/^rayosx\/rx-suma: manifiesto\.json no encaja con lo esperado \(capas\.0/u),
    ]);
  });

  it('pide una capa que existe y un elemento bien escrito', async () => {
    await escribir(
      'rayosx/rx-suma/manifiesto.json',
      JSON.stringify({ ...manifiesto, capas: [{ id: 'o2', genera: 'gimple' }], notas: [] }),
    );
    expect(await revisarRayosX(raiz)).toEqual([expect.stringContaining('capas.0.genera')]);
    const sinClase = { ...manifiesto.explicadas[0], lineas: [{ texto: 'x', sigueEn: ['entero'] }] };
    await escribir(
      'rayosx/rx-suma/manifiesto.json',
      JSON.stringify({ ...manifiesto, explicadas: [sinClase] }),
    );
    expect(await revisarRayosX(raiz)).toEqual([
      expect.stringContaining('explicadas.0.lineas.0.sigueEn.0: un elemento se escribe «clase:nombre»'),
    ]);
  });

  it('un manifiesto que no es JSON', async () => {
    await escribir('rayosx/rx-suma/manifiesto.json', '{ "id": ');
    expect(await revisarRayosX(raiz)).toEqual([
      expect.stringMatching(/^rayosx\/rx-suma: manifiesto\.json no es JSON válido \(/u),
    ]);
  });

  it('los defectos del dominio llevan delante su carpeta', async () => {
    await escribir('rayosx/rx-suma/a.out', '');
    await escribir('rayosx/rx-suma/suma.c', 'int suma(int x, int y) {\n  return x + y;\n}\n');
    expect(await revisarRayosX(raiz)).toEqual([
      'rayosx/rx-suma: sobra «a.out»: en la carpeta de unos rayos X solo van manifiesto.json, suma.c y capas.json',
      'rayosx/rx-suma: la nota de «lea» en la capa «o2»: «a + b» no aparece en suma.c',
      'rayosx/rx-suma: la capa «norma», línea 1: «a + b» no aparece en suma.c',
    ]);
  });

  it('lo que no es una carpeta con manifiesto sobra', async () => {
    await escribir('rayosx/notas.txt', '');
    await escribir('rayosx/rx-resta/resta.c', '');
    expect(await revisarRayosX(raiz)).toEqual([
      'rayosx/notas.txt: no es la carpeta de unos rayos X, porque le falta manifiesto.json; bórralo o escribe su manifiesto',
      'rayosx/rx-resta: no es la carpeta de unos rayos X, porque le falta manifiesto.json; bórralo o escribe su manifiesto',
    ]);
  });
});
