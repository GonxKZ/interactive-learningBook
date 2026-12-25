/** Lo que dice cada margen es lo que imprimió `elecciones.py`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { MARGENES, MEDIDAS, PLAZO } from '#dominio/instrumentos/ins-plazos-de-eleccion/elecciones.ts';

const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = RESULTADOS.parse(
  JSON.parse(readFileSync('ejemplos/raft/servidor/resultados.json', 'utf8')),
);

it.each(MARGENES)('la fila de %s milisegundos de margen', (margen) => {
  const salida = pasos.find(({ id }) => id === 'plazos')?.salida ?? '';
  const renglon = salida.split('\n').find((uno) => uno.startsWith(`150 a ${PLAZO + margen} `)) ?? '';
  const [, mitad] = /^150 a \d+\s+(?:(\d+) ms|más de 10 s)/u.exec(renglon) ?? [];
  const [, primera] = /(\d+) %$/u.exec(renglon.trim()) ?? [];
  expect({ mitad: mitad === undefined ? null : Number(mitad), primera: Number(primera) }).toEqual(
    MEDIDAS[margen],
  );
});
