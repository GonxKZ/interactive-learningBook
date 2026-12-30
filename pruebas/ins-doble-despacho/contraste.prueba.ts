/** Lo que se dice de cada manera es lo que imprimió `nodos.sh`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { MANERAS, MEDIDAS, SALTOS } from '#dominio/instrumentos/ins-doble-despacho/despacho.ts';
import type { Manera } from '#dominio/instrumentos/ins-doble-despacho/despacho.ts';

const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = RESULTADOS.parse(
  JSON.parse(readFileSync('ejemplos/patrones-de-recorrido-y-creacion/expresiones/resultados.json', 'utf8')),
);
const EN_LA_TABLA: Readonly<Record<Manera, string>> = {
  'en-cada-clase': 'objetos',
  visitante: 'visitante',
  variante: 'variant',
};

it.each(MANERAS)('la fila de «%s»', (manera) => {
  const salida = pasos.find(({ id }) => id === 'nodos')?.salida ?? '';
  const renglon = salida.split('\n').find((uno) => uno.startsWith(`${EN_LA_TABLA[manera]} `)) ?? '';
  const [instrucciones, saltos] = (renglon.match(/\d+,\d+/gu) ?? []).map((uno) =>
    Number(uno.replace(',', '.')),
  );
  expect({ instrucciones, saltos }).toEqual(MEDIDAS[manera]);
  expect(SALTOS[manera]).toBe(saltos);
});
