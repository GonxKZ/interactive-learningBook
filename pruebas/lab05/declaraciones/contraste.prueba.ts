/**
 * Lo que Clang y GCC dijeron de una muestra de declaraciones, comprobado aquí sin los compiladores. La
 * muestra y las cifras las escribe `contrastar.ts`, y solo si no encuentra ninguna diferencia.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { CABECERA } from './generador.ts';

const cifras = z.object({
  casos: z.number(),
  aceptadas: z.number(),
  rechazadas: z.number(),
  diferencias: z.literal(0),
  muestra: z.array(z.object({ texto: z.string(), nombre: z.string(), tipo: z.string().nullable() })),
});
const deLosTipos = z
  .object({ cpp: cifras, c: cifras })
  .parse(JSON.parse(readFileSync(new URL('./contraste.json', import.meta.url), 'utf8')));
const deLasActividades = z
  .object({
    escribir: z.object({ casos: z.number() }),
    asignarEnCpp: z.object({ casos: z.number() }),
    asignarEnC: z.object({ casos: z.number() }),
    quitar: z.object({ casos: z.number() }),
    diferencias: z.literal(0),
  })
  .parse(JSON.parse(readFileSync(new URL('./contraste-actividades.json', import.meta.url), 'utf8')));

describe('el contraste con Clang y GCC', () => {
  it.each(['cpp', 'c'] as const)('el motor sigue diciendo lo que dijeron, en %s', (lenguaje) => {
    const { muestra } = deLosTipos[lenguaje];
    const distintas = muestra.filter(({ texto, nombre, tipo }) => {
      const { declarados, errores } = entender(analizar(`${CABECERA[lenguaje]}\n${texto}`, lenguaje));
      const suyo = declarados.find((uno) => uno.nombre === nombre)?.lectura.tipo ?? null;
      const dice = errores.length > 0 || suyo === null ? null : escribirTipo(suyo, '', { lenguaje });
      return dice !== tipo;
    });
    expect(distintas).toEqual([]);
    expect(muestra.length).toBeGreaterThan(500);
  });

  it('se hizo con decenas de miles de casos', () => {
    expect(deLosTipos.cpp.casos + deLosTipos.c.casos).toBeGreaterThanOrEqual(40_000);
    const { escribir, asignarEnCpp, asignarEnC, quitar } = deLasActividades;
    for (const { casos } of [escribir, asignarEnCpp, asignarEnC, quitar]) {
      expect(casos).toBeGreaterThanOrEqual(10_000);
    }
  });
});
