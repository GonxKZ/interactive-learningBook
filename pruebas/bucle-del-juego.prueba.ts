/** Los programas del capítulo que usan la simulación de partículas llevan una copia de sus archivos. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/${ruta}`, 'utf8');

it('la huella de diez mil pasos la calcula el programa de referencia', async () => {
  expect(await leer('bucle-del-juego/diez-mil-pasos/particulas.c')).toBe(
    await leer('particulas/modelo/particulas.c'),
  );
});

it.each(['comun.hpp', 'rejilla.hpp'])('las partículas en directo usan el mismo %s', async (archivo) => {
  expect(await leer(`bucle-del-juego/particulas-en-directo/${archivo}`)).toBe(
    await leer(`particulas/cpu/${archivo}`),
  );
});

it('y su caja es la de P1 sin su `main`', async () => {
  const caja = await leer('bucle-del-juego/particulas-en-directo/caja.hpp');
  expect(await leer('particulas/cpu/p1.cpp')).toBe(
    `${caja}\nint main(int argc, char** argv) { return principal<Caja>(argc, argv); }\n`,
  );
});
