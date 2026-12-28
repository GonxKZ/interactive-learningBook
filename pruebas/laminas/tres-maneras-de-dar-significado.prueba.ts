/** Los pasos de `lam-tres-maneras-de-dar-significado` son los que da el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import {
  erreTras,
  PASOS,
  pasosDeLaVuelta,
  VUELTAS,
} from '#contenido/laminas/lam-tres-maneras-de-dar-significado/pasos.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/semantica-formal/de-l/resultados.json', 'utf8')));
const siete = (pasos.find(({ id }) => id === 'siete')?.salida ?? '').trimEnd().split('\n');
/** De un renglón de la salida, lo que vale `r`. */
const erre = (renglon: string): number | null => {
  const hallada = /\br: (\d+)/u.exec(renglon)?.[1];
  return hallada === undefined ? null : Number(hallada);
};

it('hay tantos pasos como cuenta el programa', () => {
  expect(siete.at(-1)).toBe(`${String(PASOS)} pasos`);
});

it('el resto es el de la salida en los primeros pasos y en los últimos', () => {
  const corte = siete.indexOf('…');
  const [primeros, ultimos] = [siete.slice(1, corte), siete.slice(corte + 1, -1)];
  expect(primeros.map((_, i) => erreTras(i + 1))).toEqual(primeros.map(erre));
  expect(ultimos.map((_, i) => erreTras(PASOS - ultimos.length + 1 + i))).toEqual(ultimos.map(erre));
});

it('las vueltas van seguidas, y fuera de ellas quedan las tres declaraciones y el paso en que se acaba', () => {
  const todas = Array.from({ length: VUELTAS }, (_, vuelta) => pasosDeLaVuelta(vuelta)).flat();
  expect(todas).toEqual(Array.from({ length: PASOS - 4 }, (_, i) => i + 4));
});
