/** Las quejas de cada manera, contra las que imprime `formulario.cpp`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { TODO_MAL } from '#dominio/instrumentos/ins-validar-de-dos-maneras/instrumento.ts';
import { MANERAS, quejaDe, quejasDe } from '#dominio/instrumentos/ins-validar-de-dos-maneras/validar.ts';
import type { Manera } from '#dominio/instrumentos/ins-validar-de-dos-maneras/validar.ts';

const RESULTADOS = readFileSync('ejemplos/patrones-funcionales/validar/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);
/** Los renglones con sangría que hay debajo de «atadas:» o de «juntas:». */
const impresas = (manera: Manera): readonly string[] =>
  (new RegExp(`${manera}:\\n((?: {2}.*\\n)+)`, 'u').exec(RESULTADOS)?.[1] ?? '')
    .split('\n')
    .map((renglon) => renglon.trim())
    .filter((renglon) => renglon !== '');

it.each(MANERAS)('%s: con todo mal, las mismas quejas y en el mismo orden', (manera) => {
  const suyas = quejasDe(manera, TODO_MAL).map((campo) => quejaDe(campo, TODO_MAL[campo]));
  expect(suyas).toEqual(impresas(manera));
  expect(suyas.length).toBeGreaterThan(0);
});

it('el formulario es el que escribe el programa', () => {
  const programa = readFileSync('ejemplos/patrones-funcionales/validar/formulario.cpp', 'utf8');
  expect(programa).toContain(
    `mal{${Object.values(TODO_MAL)
      .map((uno) => `"${uno}"`)
      .join(', ')}}`,
  );
});
