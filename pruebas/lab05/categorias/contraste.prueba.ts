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
import { ARGUMENTOS, decidir, PARAMETROS, PAREJAS, vale } from './elecciones.ts';
import { tasar, tasarJuntas } from './generador.ts';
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

const elecciones = z
  .object({ casos: z.number(), diferencias: z.literal(0), resultados: z.array(z.string()) })
  .parse(leer('./contraste-elecciones.json'));

describe('el contraste con Clang y GCC', () => {
  it('de cada pareja de versiones elige la misma', () => {
    const suyos = [
      ...PARAMETROS.map((tipo) => ARGUMENTOS.map((dado) => (vale(dado, tipo) ? '1' : '0')).join('')),
      ...PAREJAS.map((pareja) => ARGUMENTOS.map((dado) => String(decidir(dado, pareja))).join('')),
    ];
    const nombres = [...PARAMETROS, ...PAREJAS.map((pareja) => pareja.join('  /  '))];
    const distintas = nombres.filter((_, posicion) => suyos[posicion] !== elecciones.resultados[posicion]);
    expect(distintas).toEqual([]);
    expect(elecciones.resultados).toHaveLength(nombres.length);
    expect(elecciones.casos).toBe(nombres.length * ARGUMENTOS.length);
  });

  it('cada expresión tiene la categoría y el tipo que les dieron', { timeout: 60_000 }, () => {
    const buenas = expresiones.muestra.filter(({ decltype }) => decltype !== null);
    const suyos = tasarJuntas(buenas.map(({ texto }) => texto)).map((juicio) =>
      juicio === null ? null : escribirTipo(decltypeDe(juicio).conParentesis),
    );
    const distintas = buenas.filter(({ decltype }, posicion) => decltype !== suyos[posicion]);
    expect(distintas).toEqual([]);
    expect(expresiones.muestra.length).toBeGreaterThan(500);
    expect(expresiones.casos).toBeGreaterThanOrEqual(2000);
  });

  it('las expresiones que no compilaron tampoco pasan aquí', { timeout: 60_000 }, () => {
    const malas = expresiones.muestra.filter(({ decltype }) => decltype === null).slice(0, 120);
    expect(malas.filter(({ texto }) => tasar(texto).juicio !== null)).toEqual([]);
    expect(malas).toHaveLength(120);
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
