import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EvidenciaPendiente } from '#aplicacion/libro/evidencia-pendiente.ts';
import type { RayosX } from '#dominio/evidencia/evidencia.ts';
import { abrirEvidencia, EvidenciaInservible } from './evidencia.ts';
import { buscarRayosX, leerRayosX, rayosXSinGenerar, revisarRayosX } from './rayosx.ts';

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

/** Lo que dejaría «pnpm rayosx» con el manifiesto y el código que hay ahora en disco. */
async function sellar(): Promise<void> {
  const lectura = await leerRayosX(raiz, 'rx-suma', []);
  if (!lectura.bien || lectura.carpeta.huella === null) throw new Error('los rayos X de prueba están mal');
  const { huella } = lectura.carpeta;
  const generado: RayosX = {
    id: 'rx-suma',
    huella: huella.valor,
    huellas: huella.fuentes,
    generado: '2026-12-22T00:00:00.000Z',
    herramientas: { gcc: '15.2.0' },
    capas: [
      {
        id: 'o2',
        profundidad: 'ensamblador',
        variante: 'x86-64 · GCC 15.2 · -O2',
        gramatica: 'asm',
        procedencia: { clase: 'generada', orden: 'gcc -O2 -S -o - suma.c' },
        lineas: [
          { texto: 'suma:', origenes: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 23 }] },
          {
            texto: '\tleal\t(%rdi,%rsi), %eax',
            origenes: [{ linea: 2, columna: 10, lineaFinal: 2, columnaFinal: 15 }],
          },
        ],
      },
    ],
  };
  await escribir('rayosx/rx-suma/capas.json', JSON.stringify(generado));
}

beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'estratos-rayosx-'));
  await escribir('rayosx/rx-suma/manifiesto.json', JSON.stringify(manifiesto));
  await escribir('rayosx/rx-suma/suma.c', 'int suma(int a, int b) {\n  return a + b;\n}\n');
  await sellar();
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

  it('con el código cambiado o con un capas.json roto, dice qué orden dar', async () => {
    await escribir('rayosx/rx-suma/suma.c', '/* suma */\nint suma(int a, int b) { return a + b; }\n');
    expect(await revisarRayosX(raiz)).toEqual([
      'rayosx/rx-suma: capas.json es de una versión anterior (ha cambiado suma.c): vuelve a generarlo con «pnpm rayosx rx-suma»',
    ]);
    await escribir('rayosx/rx-suma/capas.json', '{ "id": "rx-suma" }');
    expect(await revisarRayosX(raiz)).toEqual([
      expect.stringMatching(/^rayosx\/rx-suma: capas\.json no se puede leer \(huella: /u),
    ]);
  });

  it('de los que no se han generado avisa sin fallar, y del manifiesto sigue protestando', async () => {
    expect(await rayosXSinGenerar(raiz)).toEqual([]);
    await rm(join(raiz, 'rayosx/rx-suma/capas.json'));
    expect(await revisarRayosX(raiz)).toEqual([]);
    expect(await rayosXSinGenerar(raiz)).toEqual([
      'rayosx/rx-suma: falta capas.json, y la página lo deja en obras: «pnpm rayosx rx-suma»',
    ]);
    await rm(join(raiz, 'rayosx/rx-suma/suma.c'));
    expect(await revisarRayosX(raiz)).toEqual([expect.stringContaining('falta «suma.c»')]);
  });

  it('corregir un texto no obliga a generar nada; cambiar una opción, sí', async () => {
    const nuevas = manifiesto.notas.map((nota) => ({ ...nota, texto: 'Suma sin acarreo.' }));
    await escribir(
      'rayosx/rx-suma/manifiesto.json',
      JSON.stringify({ ...manifiesto, titulo: 'Otra suma', notas: nuevas, explicadas: [] }),
    );
    expect(await revisarRayosX(raiz)).toEqual([]);
    const capas = [{ id: 'o2', genera: 'ensamblador', opciones: '-O3' }];
    await escribir('rayosx/rx-suma/manifiesto.json', JSON.stringify({ ...manifiesto, capas }));
    expect(await revisarRayosX(raiz)).toEqual([
      expect.stringContaining('ha cambiado el manifiesto en algo que afecta al resultado'),
    ]);
  });

  it('avisa del nombre de la máquina en lo guardado', async () => {
    expect(await revisarRayosX(raiz, ['leal'])).toEqual([
      expect.stringContaining('capas.json guarda el nombre «leal»'),
    ]);
  });

  it('separa los rayos X de lo que sobra', async () => {
    await escribir('rayosx/rx-antes/manifiesto.json', '{}');
    await escribir('rayosx/notas.txt', '');
    expect(await buscarRayosX(raiz)).toEqual({ ids: ['rx-antes', 'rx-suma'], sueltos: ['notas.txt'] });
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

describe('abrir unos rayos X', () => {
  const abrir = () => abrirEvidencia({ raiz, nombresDeLaMaquina: [] }).rayosX('rx-suma');

  it('trae el código, las capas con sus notas y lo que explica el autor', async () => {
    const { capas } = await abrir();
    expect(capas.map(({ id }) => id)).toEqual(['fuente', 'norma', 'o2']);
    expect(capas[2]?.lineas[1]?.nota).toBe('Suma sin tocar las banderas.');
  });

  it('se niega si algo no cuadra, y dice qué es', async () => {
    await rm(join(raiz, 'rayosx/rx-suma/capas.json'));
    await expect(abrir()).rejects.toThrow(EvidenciaPendiente);
    await expect(abrir()).rejects.toThrow('todavía no tiene sus capas: genéralas con «pnpm rayosx rx-suma»');
    await rm(join(raiz, 'rayosx/rx-suma'), { recursive: true });
    await expect(abrir()).rejects.toThrow(EvidenciaInservible);
    await expect(abrir()).rejects.toThrow('no hay ningunos rayos X «rx-suma»');
  });
});
