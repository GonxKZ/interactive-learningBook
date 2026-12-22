/**
 * Lo que Clang y GCC dijeron de una muestra de expresiones y de programas, comprobado aquí sin los
 * compiladores. Las muestras y las cifras las escriben `contrastar.ts` y `contrastar-programas.ts`, y solo si
 * no encuentran ninguna diferencia.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { decltypeDe } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import { ejecutar } from '#dominio/laboratorios/lab05/comun/programa.ts';
import { escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { tasar } from './generador.ts';
import { relato } from './programas-al-azar.ts';

const leer = (archivo: string): unknown =>
  JSON.parse(readFileSync(new URL(archivo, import.meta.url), 'utf8'));

const expresiones = z
  .object({
    casos: z.number(),
    diferencias: z.literal(0),
    soloDeGcc: z.number(),
    muestra: z.array(z.object({ texto: z.string(), decltype: z.string().nullable() })),
  })
  .parse(leer('./contraste.json'));

const modo = z.enum(['cpp23', 'cpp23-sin-elidir', 'cpp14-sin-elidir']);
const programas = z
  .object({
    cifras: z.record(modo, z.object({ casos: z.number(), rechazados: z.number() })),
    diferencias: z.literal(0),
    muestra: z.array(
      z.object({ lineas: z.string(), modo, relato: z.union([z.string(), z.array(z.string())]) }),
    ),
  })
  .parse(leer('./contraste-programas.json'));

describe('el contraste con Clang y GCC', () => {
  it('cada expresión tiene la categoría y el tipo que les dieron', () => {
    const distintas = expresiones.muestra.filter(({ texto, decltype }) => {
      const { juicio } = tasar(texto);
      return decltype !== (juicio === null ? null : escribirTipo(decltypeDe(juicio).conParentesis));
    });
    expect(distintas).toEqual([]);
    expect(expresiones.muestra.length).toBeGreaterThan(500);
    expect(expresiones.casos).toBeGreaterThanOrEqual(2000);
  });

  it('cada programa crea, copia, mueve y destruye lo mismo que al ejecutarlo', () => {
    const distintos = programas.muestra.filter(({ lineas, modo: como, relato: suyo }) => {
      const ejecucion = ejecutar(lineas, como);
      const cuenta = ejecucion.fallo?.mensaje ?? relato(ejecucion);
      return JSON.stringify(cuenta) !== JSON.stringify(suyo);
    });
    expect(distintos).toEqual([]);
    expect(programas.muestra.length).toBeGreaterThanOrEqual(150);
    for (const { casos, rechazados } of Object.values(programas.cifras)) {
      expect(casos).toBeGreaterThanOrEqual(400);
      expect(rechazados).toBeGreaterThan(casos / 10);
    }
  });
});
