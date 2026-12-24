import { Worker } from 'node:worker_threads';
import { afterEach, describe, expect, test } from 'vitest';
import { leerCapitulo } from '#infra/contenido/lector.ts';
import { abrirAnalizadores, cuantosHilos } from './analizadores.ts';
import type { Analizadores } from './analizadores.ts';

describe('cuantosHilos', () => {
  test.each([
    { capitulos: 1, procesadores: 16, hilos: 0 },
    { capitulos: 39, procesadores: 16, hilos: 0 },
    { capitulos: 40, procesadores: 16, hilos: 2 },
    { capitulos: 292, procesadores: 16, hilos: 8 },
    { capitulos: 292, procesadores: 4, hilos: 3 },
    { capitulos: 292, procesadores: 2, hilos: 0 },
  ])('$capitulos capítulos con $procesadores procesadores: $hilos', ({ capitulos, procesadores, hilos }) => {
    expect(cuantosHilos(capitulos, procesadores)).toBe(hilos);
  });
});

describe('abrirAnalizadores', () => {
  let abiertos: Analizadores | null = null;
  afterEach(async () => {
    await abiertos?.cerrar();
    abiertos = null;
  });

  test('en otro hilo se lee lo mismo que aquí, y cada entrega llega a quien la pidió', async () => {
    const textos = Array.from(
      { length: 9 },
      (_, n) => `## Apartado ${String(n)}\n\nUn <T id="t-${String(n)}">término</T>.\n`,
    );
    const { analizar } = (abiertos = abrirAnalizadores(2));
    const entregas = await Promise.all(textos.map((texto, n) => analizar(`cap-${String(n)}`, texto)));
    expect(entregas).toEqual(textos.map((texto, n) => leerCapitulo(`cap-${String(n)}`, texto)));
  });

  test('un hilo solo arranca cuando hay algo que analizar y los demás están ocupados', async () => {
    let arrancados = 0;
    const arrancar = (): Worker => {
      arrancados++;
      return new Worker(new URL('./hilo.ts', import.meta.url));
    };
    const { analizar } = (abiertos = abrirAnalizadores(3, arrancar));
    expect(arrancados).toBe(0);
    await analizar('uno', '## Uno\n');
    await analizar('dos', '## Dos\n');
    expect(arrancados).toBe(1);
    await Promise.all(['a', 'b', 'c', 'd', 'e'].map((id) => analizar(id, '## Más\n')));
    expect(arrancados).toBe(3);
  });

  test('un MDX ilegible es un defecto de su capítulo y no tumba el hilo', async () => {
    const { analizar } = (abiertos = abrirAnalizadores(2));
    const [roto, sano] = await Promise.all([analizar('roto', '<Nota>\n'), analizar('sano', '## Uno\n')]);
    expect(roto.legible).toBe(false);
    expect(sano.legible).toBe(true);
  });
});
