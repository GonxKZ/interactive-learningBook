/**
 * El modelo de C23 del motor contra lo que hicieron GCC 15.2 y Clang 21 con UBSan: `contrastar.ts`
 * ejecutó estos mismos casos y guardó en `lenguaje.json` una huella de cada grupo.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gruposDeLenguaje, registroDeLenguaje } from './casos.ts';
import { huella } from './contrastar.ts';

interface GrupoDeLenguajeGuardado {
  readonly operador: string;
  readonly tipoA: string;
  readonly tipoB: string;
  readonly casos: number;
  readonly huella: string;
}

const guardado: unknown = JSON.parse(readFileSync(join(import.meta.dirname, 'lenguaje.json'), 'utf8'));

function leerInforme(datos: unknown): {
  semilla: bigint;
  muestras: number;
  grupos: readonly GrupoDeLenguajeGuardado[];
} {
  if (typeof datos !== 'object' || datos === null) throw new Error('lenguaje.json no es un objeto');
  const { semilla, muestras, grupos } = Object.fromEntries(Object.entries(datos));
  if (typeof semilla !== 'string' || typeof muestras !== 'number' || !Array.isArray(grupos)) {
    throw new Error('lenguaje.json no tiene semilla, muestras y grupos');
  }
  const leidos = grupos.map((grupo: unknown): GrupoDeLenguajeGuardado => {
    if (typeof grupo !== 'object' || grupo === null) throw new Error('Grupo mal formado');
    const { operador, tipoA, tipoB, casos, huella: resumen } = Object.fromEntries(Object.entries(grupo));
    if (
      typeof operador !== 'string' ||
      typeof tipoA !== 'string' ||
      typeof tipoB !== 'string' ||
      typeof casos !== 'number' ||
      typeof resumen !== 'string'
    ) {
      throw new Error('Grupo mal formado');
    }
    return { operador, tipoA, tipoB, casos, huella: resumen };
  });
  return { semilla: BigInt(semilla), muestras, grupos: leidos };
}

const informe = leerInforme(guardado);
const grupos = [...gruposDeLenguaje(informe.semilla, informe.muestras)];

describe('el modelo de C23 de `enteros` coincide con GCC y Clang con UBSan', () => {
  it('con los mismos grupos de casos que se contrastaron', () => {
    expect(
      grupos.map(({ operador, tipoA, tipoB, casos }) => ({
        operador,
        tipoA: tipoA.nombre,
        tipoB: tipoB.nombre,
        casos: casos.length,
      })),
    ).toEqual(informe.grupos.map(({ operador, tipoA, tipoB, casos }) => ({ operador, tipoA, tipoB, casos })));
  });

  it.each(
    grupos.map(
      (grupo, indice) =>
        [`${grupo.operador} (${grupo.tipoA.nombre}, ${grupo.tipoB.nombre})`, grupo, indice] as const,
    ),
  )('%s', (_, grupo, indice) => {
    expect(huella(grupo.casos.map(registroDeLenguaje))).toBe(informe.grupos[indice]?.huella);
  });
});
