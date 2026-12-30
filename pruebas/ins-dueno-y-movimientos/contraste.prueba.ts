/** El orden en que se destruyen los textos, contra el que sigue `rustc` en `realidad.json`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { ejecutar } from '#dominio/instrumentos/ins-dueno-y-movimientos/ejecutar.ts';
import { leerPrograma } from '#dominio/laboratorios/lab07/prestamos/leer.ts';
import { comprobarPrograma, erroresDe } from '#dominio/laboratorios/lab07/prestamos/rust.ts';
import { PROGRAMAS } from './programas.ts';

const { version, destruyen } = z
  .object({ version: z.string(), destruyen: z.array(z.array(z.string())) })
  .parse(JSON.parse(readFileSync(new URL('realidad.json', import.meta.url), 'utf8')));

it('hay un resultado por programa', () => {
  expect(version).toContain('1.98');
  expect(destruyen).toHaveLength(PROGRAMAS.length);
});

it.each(PROGRAMAS.map((codigo, cual) => ({ cual, codigo, suyo: codigo.slice(codigo.indexOf('fn main')) })))(
  'programa $cual: $suyo',
  ({ cual, codigo }) => {
    const veredicto = comprobarPrograma(codigo);
    const programa = leerPrograma(codigo);
    if ('porque' in veredicto || 'porque' in programa) throw new Error('El laboratorio no lo entiende');
    expect(erroresDe(veredicto)).toEqual([]);
    const { pasos, final } = ejecutar(programa);
    // Lo que tiene dentro un vector o una estructura se escribe en el orden en que se destruye.
    const textos = pasos
      .flatMap(({ hechos }) => hechos)
      .flatMap((hecho) =>
        hecho.que === 'destruye'
          ? [...hecho.valor.dice.matchAll(/"([^"]*)"/gu)].map(([, texto = '']) => texto)
          : [],
      );
    expect(final).toBe('bien');
    expect(textos).toEqual(destruyen[cual]);
  },
);
