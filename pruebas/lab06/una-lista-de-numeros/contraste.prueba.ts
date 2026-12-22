/**
 * La mesa frente a los compiladores de verdad. `medir.ts` guarda lo que dan; aquí se calcula lo mismo con
 * el modelo y se compara, sin necesidad de tenerlos instalados.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { tipoDeLista } from '#dominio/laboratorios/lab06/una-lista-de-numeros/nombres.ts';
import { casosDe, SEMILLA, VARIANTES } from './casos.ts';
import { huellaDe, imagenDe } from './imagen.ts';

const medidas = z
  .object({
    semilla: z.number(),
    resumen: z.array(
      z.object({
        tipo: z.string(),
        herramienta: z.string(),
        listas: z.number(),
        lineas: z.number(),
        distintas: z.number(),
      }),
    ),
    lecturas: z.object({ cajas: z.array(z.string()), enteros: z.array(z.string()) }),
    huellas: z.array(z.string()),
  })
  .parse(JSON.parse(readFileSync(new URL('medidas.json', import.meta.url), 'utf8')));

describe('la memoria de las listas', () => {
  it('se midió con todos los tipos sin que ninguna saliera distinta', () => {
    expect(medidas.semilla).toBe(SEMILLA);
    expect(medidas.resumen.map(({ tipo }) => tipo)).toEqual(VARIANTES.map(tipoDeLista));
    expect(medidas.resumen.filter(({ distintas }) => distintas > 0)).toEqual([]);
  });

  it('es, byte a byte, la que dejaron GCC, `rustc` y HotSpot', () => {
    const delModelo = VARIANTES.flatMap((lista, indice) =>
      casosDe(lista, indice).map((caso) => huellaDe(imagenDe(caso))),
    );
    expect(delModelo).toEqual(medidas.huellas);
  });
});

describe('el bucle que suma en Java', () => {
  const { cajas, enteros } = medidas.lecturas;
  const referencia = /^mov \w+,DWORD PTR \[\w+\+\w+\*4\+0x10\]$/u;

  it('con cajas lee la referencia, la clase de la caja y el número', () => {
    const primera = cajas.findIndex((linea) => referencia.test(linea));
    const clase = cajas.findIndex((linea, cual) => cual > primera && linea.endsWith('+0x8]'));
    const comprueba = cajas.findIndex((linea, cual) => cual > clase && /^cmp \w+,0x[0-9a-f]+$/u.test(linea));
    const numero = cajas.findIndex((linea, cual) => cual > comprueba && linea.endsWith('+0xc]'));
    expect([primera, clase, comprueba, numero].every((cual) => cual >= 0)).toBe(true);
  });

  it('sin cajas lee cuántos hay y después solo números, sin comprobar ninguna clase', () => {
    const cuantos = enteros.findIndex((linea) => linea.endsWith('+0xc]'));
    const primero = enteros.findIndex((linea) => /^movsxd \w+,DWORD PTR \[\w+\+\w+\*4\+0x10\]$/u.test(linea));
    expect(cuantos).toBeGreaterThanOrEqual(0);
    expect(primero).toBeGreaterThan(cuantos);
    expect(enteros.slice(cuantos + 1).filter((linea) => /^cmp|\+0x8\]$|\+0xc\]$/u.test(linea))).toEqual([]);
  });
});
