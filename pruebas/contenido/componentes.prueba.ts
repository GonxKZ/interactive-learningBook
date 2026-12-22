/**
 * Quien comprueba el texto y la página tienen que conocer los mismos componentes. Si se añade uno a la
 * página y no a la lista de `src/domain/conexiones/capitulo.ts`, cada capítulo que lo use recibiría el
 * aviso de que «no es un componente del libro», y uno que se quita de la página pasaría sin avisar.
 */
import { readFile } from 'node:fs/promises';
import { expect, test } from 'vitest';
import { COMPONENTES } from '#dominio/conexiones/capitulo.ts';

const PAGINA = new URL('../../src/ui/composicion/componentes.ts', import.meta.url);

test('el comprobador conoce los mismos componentes que la página', async () => {
  const registrados = [...(await readFile(PAGINA, 'utf8')).matchAll(/^import (\w+) from/gmu)];
  expect(Object.keys(COMPONENTES).sort()).toEqual(registrados.map(([, nombre = '']) => nombre).sort());
});
