/**
 * El motor BigInt IEEE 754 contra lo que calculó GCC 15.2 en `_Float16`, `float` y `double` en los
 * cuatro modos de redondeo: `contrastar.ts` guardó una huella SHA-256 por grupo en `coma-flotante.json`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gruposDeContraste } from './casos.ts';
import { huellaDeGrupoMotor } from './contrastar.ts';

interface GrupoGuardado {
  readonly formato: string;
  readonly modo: string;
  readonly operacion: string;
  readonly casos: number;
  readonly huella: string;
}

const guardado: unknown = JSON.parse(readFileSync(join(import.meta.dirname, 'coma-flotante.json'), 'utf8'));

function leerInforme(datos: unknown): {
  semilla: bigint;
  muestras: number;
  grupos: readonly GrupoGuardado[];
} {
  if (typeof datos !== 'object' || datos === null) throw new Error('coma-flotante.json no es un objeto');
  const { semilla, muestras, grupos } = Object.fromEntries(Object.entries(datos));
  if (typeof semilla !== 'string' || typeof muestras !== 'number' || !Array.isArray(grupos)) {
    throw new Error('coma-flotante.json no tiene semilla, muestras y grupos');
  }
  const leidos = grupos.map((grupo: unknown): GrupoGuardado => {
    if (typeof grupo !== 'object' || grupo === null) throw new Error('Grupo mal formado');
    const { formato, modo, operacion, casos, huella } = Object.fromEntries(Object.entries(grupo));
    if (
      typeof formato !== 'string' ||
      typeof modo !== 'string' ||
      typeof operacion !== 'string' ||
      typeof casos !== 'number' ||
      typeof huella !== 'string'
    ) {
      throw new Error('Grupo mal formado');
    }
    return { formato, modo, operacion, casos, huella };
  });
  return { semilla: BigInt(semilla), muestras, grupos: leidos };
}

const informe = leerInforme(guardado);
const grupos = gruposDeContraste();

describe('el motor IEEE 754 coincide bit a bit con GCC 15.2 en los cuatro modos de redondeo', () => {
  it('reproduce exactamente los mismos grupos contrastados', () => {
    expect(grupos.map(({ formato, modo, operacion }) => ({ formato, modo, operacion }))).toEqual(
      informe.grupos.map(({ formato, modo, operacion }) => ({ formato, modo, operacion })),
    );
  });

  it.each(
    grupos.map(
      (clave, indice) => [`${clave.formato} ${clave.modo} ${clave.operacion}`, clave, indice] as const,
    ),
  )('%s', (_, clave, indice) => {
    const calculado = huellaDeGrupoMotor(clave, informe.semilla, informe.muestras);
    expect(calculado.casos).toBe(informe.grupos[indice]?.casos);
    expect(calculado.huella).toBe(informe.grupos[indice]?.huella);
  });
});
