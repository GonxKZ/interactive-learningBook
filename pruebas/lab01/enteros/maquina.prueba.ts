/**
 * El motor contra lo que hizo la CPU de verdad, sin compilador: `contrastar.ts` ejecutó estos mismos
 * casos en un x86-64 y guardó en `maquina.json` una huella de cada grupo. Si el motor cambia lo que
 * calcula, alguna huella deja de coincidir.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gruposDeMaquina } from './casos.ts';
import { huella, registroDelMotor } from './contrastar.ts';

interface GrupoGuardado {
  readonly instruccion: string;
  readonly anchura: number;
  readonly hasta: number;
  readonly casos: number;
  readonly huella: string;
}

const guardado: unknown = JSON.parse(readFileSync(join(import.meta.dirname, 'maquina.json'), 'utf8'));

function leerInforme(datos: unknown): {
  semilla: bigint;
  muestras: number;
  grupos: readonly GrupoGuardado[];
} {
  if (typeof datos !== 'object' || datos === null) throw new Error('maquina.json no es un objeto');
  const { semilla, muestras, grupos } = Object.fromEntries(Object.entries(datos));
  if (typeof semilla !== 'string' || typeof muestras !== 'number' || !Array.isArray(grupos)) {
    throw new Error('maquina.json no tiene semilla, muestras y grupos');
  }
  const leidos = grupos.map((grupo: unknown): GrupoGuardado => {
    if (typeof grupo !== 'object' || grupo === null) throw new Error('Grupo mal formado');
    const { instruccion, anchura, hasta, casos, huella } = Object.fromEntries(Object.entries(grupo));
    if (
      typeof instruccion !== 'string' ||
      typeof anchura !== 'number' ||
      typeof hasta !== 'number' ||
      typeof casos !== 'number' ||
      typeof huella !== 'string'
    ) {
      throw new Error('Grupo mal formado');
    }
    return { instruccion, anchura, hasta, casos, huella };
  });
  return { semilla: BigInt(semilla), muestras, grupos: leidos };
}

const informe = leerInforme(guardado);
const grupos = [...gruposDeMaquina(informe.semilla, informe.muestras)];

describe('el motor de `enteros` hace lo mismo que la CPU', () => {
  it('con los mismos grupos de casos que se contrastaron', () => {
    expect(
      grupos.map(({ instruccion, anchura, hasta, casos }) => ({
        instruccion,
        anchura,
        hasta,
        casos: casos.length,
      })),
    ).toEqual(
      informe.grupos.map(({ instruccion, anchura, hasta, casos }) => ({
        instruccion,
        anchura,
        hasta,
        casos,
      })),
    );
  });

  it.each(
    grupos.map(
      (grupo, indice) => [`${grupo.instruccion} ${grupo.anchura}→${grupo.hasta}`, grupo, indice] as const,
    ),
  )('%s', (_, grupo, indice) => {
    expect(huella(grupo.casos.map(registroDelMotor))).toBe(informe.grupos[indice]?.huella);
  });
});
