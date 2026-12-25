/** Las cifras del instrumento son las que imprimió `tornasol.cu` en la tarjeta del libro. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { TODAS, VALLAS } from '#dominio/instrumentos/ins-prueba-de-tornasol/reglas.ts';
import { MEDIDAS, VECES } from '#dominio/instrumentos/ins-prueba-de-tornasol/tarjeta.ts';

const RESULTADOS = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = RESULTADOS.parse(
  JSON.parse(readFileSync('ejemplos/modelo-de-memoria-de-gpu/tornasol/resultados.json', 'utf8')),
);

it('la tabla de las pruebas de tornasol', () => {
  const salida = pasos.find(({ id }) => id === 'tabla')?.salida ?? '';
  expect(salida).toContain(`de ${VECES}`);
  for (const prueba of TODAS) {
    const renglon = salida.split('\n').find((uno) => uno.startsWith(prueba.replace('-', ' ')));
    expect(renglon?.match(/\d+/gu)?.map(Number)).toEqual(VALLAS.map((valla) => MEDIDAS[prueba][valla]));
  }
});
