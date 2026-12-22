/** Lo que une la simulación de partículas de los ejemplos con la del libro. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { huellaTras } from '#dominio/particulas/bufer.ts';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/particulas/${ruta}`, 'utf8');

it('la GPU parte del mismo sitio que la CPU: su cabecera es una copia exacta', async () => {
  expect(await leer('gpu/comun.hpp')).toBe(await leer('cpu/comun.hpp'));
});

it.each(['modelo', 'con-clase', 'cpu', 'gpu'])(
  'la huella que calcula el libro es la que escribió %s',
  async (ejemplo) => {
    expect(await leer(`${ejemplo}/resultados.json`)).toContain(huellaTras(4096, 100, 2026));
  },
);
