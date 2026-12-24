import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import type { Programa } from './programa.ts';
import { abrirRecuerdo, LECTURAS_POR_COSA } from './recuerdo.ts';

interface Lectura {
  readonly palabras: number;
}
const vale = (valor: unknown): valor is Lectura =>
  typeof valor === 'object' && valor !== null && 'palabras' in valor && typeof valor.palabras === 'number';

let carpeta = '';
beforeEach(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'recuerdo-'));
});
afterEach(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

const programaDe = (huella: string, igual = true): Programa => ({
  huella,
  sigueIgual: () => Promise.resolve(igual),
});

/** Un lector que cuenta palabras y apunta cuántas veces ha tenido que leer. */
function lector(programa = 'v1', donde = carpeta) {
  const leidos: string[] = [];
  const { recordar } = abrirRecuerdo({ carpeta: donde, programa: programaDe(programa) });
  return {
    leidos,
    leer: (de: string, texto: string) =>
      recordar({
        de,
        texto,
        vale,
        calcular: () => {
          leidos.push(texto);
          return { palabras: texto.split(' ').length };
        },
      }),
  };
}

const guardados = async (de: string): Promise<readonly string[]> => readdir(join(carpeta, de));

describe('lo que ya se ha leído', () => {
  test('no se vuelve a leer, tampoco desde otro proceso', async () => {
    expect(await lector().leer('la-pila', 'crece hacia abajo')).toEqual({ palabras: 3 });
    const otro = lector();
    expect(await otro.leer('la-pila', 'crece hacia abajo')).toEqual({ palabras: 3 });
    expect(otro.leidos).toEqual([]);
  });

  test.each([
    { que: 'cambia el texto', de: 'la-pila', texto: 'crece', programa: 'v1' },
    { que: 'es de otra cosa', de: 'el-monton', texto: 'crece hacia abajo', programa: 'v1' },
    { que: 'cambia quien lo lee', de: 'la-pila', texto: 'crece hacia abajo', programa: 'v2' },
  ])('se lee otra vez si $que', async ({ de, texto, programa }) => {
    await lector().leer('la-pila', 'crece hacia abajo');
    const otro = lector(programa);
    await otro.leer(de, texto);
    expect(otro.leidos).toEqual([texto]);
  });

  test('vuelve tal como era, sea lo que sea', async () => {
    const cualquiera = (_: unknown): _ is unknown => true;
    let vez = 0;
    await fc.assert(
      fc.asyncProperty(
        fc.anything({ withMap: true, withSet: true, withBigInt: true, withDate: true }),
        async (valor) => {
          const peticion = { de: 'x', texto: String(vez++), vale: cualquiera };
          const { recordar } = abrirRecuerdo({ carpeta, programa: programaDe('v1') });
          await recordar({ ...peticion, calcular: () => valor });
          const vuelto = await recordar({ ...peticion, calcular: () => 'otra vez' });
          expect(vuelto).toEqual(valor);
        },
      ),
      { numRuns: 60 },
    );
  });
});

describe('si algo va mal', () => {
  test('un archivo que no se entiende se calcula otra vez y queda bien guardado', async () => {
    await lector().leer('la-pila', 'crece');
    const [archivo = ''] = await guardados('la-pila');
    await writeFile(join(carpeta, 'la-pila', archivo), 'a medias');
    const segundo = lector();
    expect(await segundo.leer('la-pila', 'crece')).toEqual({ palabras: 1 });
    expect(segundo.leidos).toEqual(['crece']);
    const tercero = lector();
    await tercero.leer('la-pila', 'crece');
    expect(tercero.leidos).toEqual([]);
  });

  test('lo guardado que no es lo que se espera no se da por bueno', async () => {
    const { recordar } = abrirRecuerdo({ carpeta, programa: programaDe('v1') });
    const cualquiera = (_: unknown): _ is unknown => true;
    await recordar({ de: 'la-pila', texto: 'crece', vale: cualquiera, calcular: () => 'otra cosa' });
    const otro = lector();
    expect(await otro.leer('la-pila', 'crece')).toEqual({ palabras: 1 });
    expect(otro.leidos).toEqual(['crece']);
  });

  test('si el programa cambia mientras se calcula, se devuelve lo calculado y no se guarda', async () => {
    const { recordar } = abrirRecuerdo({ carpeta, programa: programaDe('v1', false) });
    const calcular = () => ({ palabras: 7 });
    expect(await recordar({ de: 'la-pila', texto: 'crece', vale, calcular })).toEqual({ palabras: 7 });
    expect(await readdir(carpeta)).toEqual([]);
  });

  test('un fallo al leer llega a quien lo pidió y no se guarda', async () => {
    const { recordar } = abrirRecuerdo({ carpeta, programa: programaDe('v1') });
    const mal = recordar({
      de: 'la-pila',
      texto: 'crece',
      vale,
      calcular: () => Promise.reject(new Error('no se lee')),
    });
    await expect(mal).rejects.toThrow('no se lee');
    const otro = lector();
    await otro.leer('la-pila', 'crece');
    expect(otro.leidos).toEqual(['crece']);
  });

  test('sin sitio donde guardar, se lee igual', async () => {
    const ocupado = join(carpeta, 'esto-es-un-archivo');
    await writeFile(ocupado, 'x');
    const { leer, leidos } = lector('v1', ocupado);
    expect(await leer('la-pila', 'crece hacia abajo')).toEqual({ palabras: 3 });
    expect(await leer('la-pila', 'crece hacia abajo')).toEqual({ palabras: 3 });
    expect(leidos).toHaveLength(2);
    expect(await readFile(ocupado, 'utf8')).toBe('x');
  });

  test('muchos a la vez con lo mismo dejan un solo archivo, y entero', async () => {
    const lectores = Array.from({ length: 24 }, () => lector());
    const leidos = await Promise.all(lectores.map(({ leer }) => leer('la-pila', 'crece hacia abajo')));
    expect(leidos).toEqual(Array.from({ length: 24 }, () => ({ palabras: 3 })));
    expect(await guardados('la-pila')).toHaveLength(1);
    const ultimo = lector();
    await ultimo.leer('la-pila', 'crece hacia abajo');
    expect(ultimo.leidos).toEqual([]);
  });
});

describe('cuánto ocupa', () => {
  test('de cada cosa quedan solo sus últimas lecturas', async () => {
    const { leer } = lector();
    for (let n = 0; n < LECTURAS_POR_COSA + 5; n++) await leer('la-pila', `versión ${String(n)}`);
    await leer('el-monton', 'una');
    expect(await guardados('la-pila')).toHaveLength(LECTURAS_POR_COSA);
    expect(await guardados('el-monton')).toHaveLength(1);
    const otro = lector();
    await otro.leer('la-pila', `versión ${String(LECTURAS_POR_COSA + 4)}`);
    expect(otro.leidos).toEqual([]);
  });

  test('lo que otros tengan en la carpeta no se toca', async () => {
    await mkdir(join(carpeta, 'de-otro'));
    await writeFile(join(carpeta, 'de-otro', 'nota.txt'), 'mía');
    await lector().leer('la-pila', 'crece');
    expect(await readFile(join(carpeta, 'de-otro', 'nota.txt'), 'utf8')).toBe('mía');
  });
});
