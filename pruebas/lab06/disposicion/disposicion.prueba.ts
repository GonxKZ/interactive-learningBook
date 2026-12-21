/**
 * Las reglas de disposición del laboratorio 6 contra lo que midieron los compiladores, la glibc y la
 * JVM la última vez que se pasó `medir.ts`. Aquí no hace falta ninguno de ellos: se vuelven a generar
 * los mismos casos y se comparan con lo guardado.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  interfacesDeJava,
  jerarquiasDeCpp,
  jerarquiasDeJava,
  pedidosDeMemoria,
  SEMILLA,
  structsDeC,
  structsDeRust,
} from './casos.ts';
import {
  huellaDeC,
  huellaDeCpp,
  huellaDeInterfaces,
  huellaDeJava,
  huellaDeMalloc,
  huellaDeRust,
} from './huella.ts';

const MEDIDAS = z.object({
  semilla: z.literal(SEMILLA),
  volcadoDeGcc: z.object({ casos: z.number().int(), diferencias: z.literal(0) }),
  contrastes: z.record(
    z.string(),
    z.object({
      herramienta: z.string().min(1),
      casos: z.number().int().min(1000),
      diferencias: z.literal(0),
      medidas: z.array(z.string()).min(100),
    }),
  ),
});

const { contrastes } = MEDIDAS.parse(
  JSON.parse(readFileSync(new URL('medidas.json', import.meta.url), 'utf8')),
);

const deCpp = (cuantos: number): readonly string[] =>
  jerarquiasDeCpp(cuantos).map((clases) => {
    const { objeto, punteros, tablas } = huellaDeCpp(clases);
    return [objeto, punteros, tablas].join('\t');
  });

const MODELOS: Readonly<Record<string, (cuantos: number) => readonly string[]>> = {
  'c-gcc': (cuantos) => structsDeC(cuantos).map(huellaDeC),
  'c-clang': (cuantos) => structsDeC(cuantos).map(huellaDeC),
  malloc: (cuantos) => pedidosDeMemoria(cuantos).map(huellaDeMalloc),
  'cpp-gcc': deCpp,
  'cpp-clang': deCpp,
  java: (cuantos) => jerarquiasDeJava(cuantos).map(huellaDeJava),
  'java-interfaces': (cuantos) => interfacesDeJava(cuantos).map(huellaDeInterfaces),
  rust: (cuantos) => structsDeRust(cuantos).map(huellaDeRust),
};

/** Una interrogación marca lo que no se puede medir: una clase abstracta no tiene objetos. */
const taparLoNoMedido = (modelo: string, medido: string): string => {
  const partes = medido.split('\t');
  return modelo
    .split('\t')
    .map((parte, posicion) => (partes[posicion] === '?' ? '?' : parte))
    .join('\t');
};

describe('las reglas de disposición frente a las herramientas de verdad', () => {
  it('se contrastaron todas', () => {
    expect(Object.keys(contrastes).toSorted()).toEqual(Object.keys(MODELOS).toSorted());
  });

  it.each(Object.entries(MODELOS))('%s coloca cada cosa donde la coloca el modelo', (nombre, modelo) => {
    const medidas = contrastes[nombre]?.medidas ?? [];
    const esperadas = modelo(medidas.length).map((linea, indice) =>
      taparLoNoMedido(linea, medidas[indice] ?? ''),
    );
    expect(esperadas).toEqual(medidas);
  });

  it('las jerarquías de C++ medidas tienen de todo: varias tablas y funciones que ajustan `this`', () => {
    const medidas = contrastes['cpp-gcc']?.medidas ?? [];
    expect(medidas.filter((linea) => /,\d+>\d+/u.test(linea.split('\t')[1] ?? '')).length).toBeGreaterThan(
      20,
    );
    expect(
      medidas.filter((linea) => /~?[\w-]+-\d+(?:;|$)/u.test(linea.split('\t')[2] ?? '')).length,
    ).toBeGreaterThan(20);
  });
});
