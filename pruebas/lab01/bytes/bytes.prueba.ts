/**
 * El motor contra lo que hicieron el procesador, GCC y los detectores de Clang, sin compilador:
 * `contrastar.ts` ejecutó estos mismos casos y guardó en `bytes.json` una huella de cada grupo.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { huella } from '../comun/herramientas.ts';
import {
  enUnaLinea,
  finalEnElMotor,
  movimientoEnElMotor,
  movimientos,
  patronesDeRed,
  permisos,
  programasEscritos,
  redEnElMotor,
  reglaEnElMotor,
} from './casos.ts';

const guardado: unknown = JSON.parse(readFileSync(join(import.meta.dirname, 'bytes.json'), 'utf8'));

function campo(datos: unknown, ...camino: readonly string[]): unknown {
  return camino.reduce<unknown>((actual, nombre) => {
    if (typeof actual !== 'object' || actual === null) throw new Error(`Falta «${nombre}»`);
    return Object.entries(actual).find(([clave]) => clave === nombre)?.[1];
  }, datos);
}

const semilla = BigInt(String(campo(guardado, 'semilla')));

describe('los bytes del laboratorio van donde los pone la máquina', () => {
  it('cada tipo en cada sitio, leído con cada tipo, en los dos órdenes', { timeout: 60_000 }, () => {
    expect(huella([...movimientos(semilla)].map(movimientoEnElMotor))).toBe(
      campo(guardado, 'mover', 'huella'),
    );
  });

  it('el orden de la red', () => {
    const cuantos = Number(campo(guardado, 'patronesDeRed'));
    expect(huella([...patronesDeRed(semilla, cuantos)].map(redEnElMotor))).toBe(
      campo(guardado, 'red', 'huella'),
    );
  });

  it('las líneas que se leen en la mesa, compiladas, dejan los mismos bytes', { timeout: 60_000 }, () => {
    const escritos = programasEscritos(semilla, Number(campo(guardado, 'escritos', 'alAzar')));
    expect(escritos.length).toBe(campo(guardado, 'escritos', 'programas'));
    expect(huella([...escritos.map(enUnaLinea), ...escritos.map(finalEnElMotor)])).toBe(
      campo(guardado, 'escritos', 'huella'),
    );
  });

  it('lo que C permite leer con un puntero, según TypeSanitizer y UBSan', { timeout: 60_000 }, () => {
    expect(huella([...permisos()].map(reglaEnElMotor))).toBe(campo(guardado, 'permisos', 'huella'));
  });
});
