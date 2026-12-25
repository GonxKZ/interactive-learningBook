/** Los programas del capítulo miden y comparan las versiones de verdad, que copian de donde están todas. */
import { readdir, readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const DE_TODOS = 'ejemplos/particulas/cpu';
const DEL_CAPITULO = 'ejemplos/particulas-en-cpu';

const originales = (await readdir(DE_TODOS)).filter((archivo) => /\.[ch]pp$/u.test(archivo));
const copias = (await readdir(DEL_CAPITULO, { recursive: true })).filter((ruta) =>
  originales.some((original) => ruta.endsWith(`/${original}`)),
);

describe('las copias de las versiones de CPU', () => {
  it('están las que hacen falta para medirlas todas', () => {
    const medidas = copias.filter((ruta) => ruta.startsWith('tiempos/')).map((ruta) => ruta.slice(8));
    const versiones = originales.filter((archivo) => /^p\d/u.test(archivo) && !/^p[89]\./u.test(archivo));
    expect(medidas).toEqual(expect.arrayContaining(versiones));
  });

  it.each(copias)('%s es igual que el original', async (ruta) => {
    const original = ruta.slice(ruta.lastIndexOf('/') + 1);
    expect(await readFile(`${DEL_CAPITULO}/${ruta}`, 'utf8')).toBe(
      await readFile(`${DE_TODOS}/${original}`, 'utf8'),
    );
  });
});
