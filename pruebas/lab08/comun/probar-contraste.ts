/**
 * Repite con el motor los casos que grabó lackey y compara las huellas. Así se comprueba en cualquier
 * máquina, sin compilador ni Valgrind.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { esquemaDeContraste } from './esquema.ts';
import { huella } from './huella.ts';
import type { OperacionObservada } from './huella.ts';

export interface ContrasteGuardado<Caso> {
  readonly nombre: string;
  /** El `resultados.json` que escribió `generar.ts`. */
  readonly archivo: URL;
  readonly semilla: number;
  readonly generarCasos: (cuantos: number) => readonly Caso[];
  readonly observarMotor: (caso: Caso) => readonly OperacionObservada[];
}

export function probarContraste<Caso>({
  nombre,
  archivo,
  semilla,
  generarCasos,
  observarMotor,
}: ContrasteGuardado<Caso>): void {
  const guardado = esquemaDeContraste.parse(JSON.parse(readFileSync(archivo, 'utf8')));
  describe(`${nombre} contra ${guardado.compilador} y ${guardado.herramienta}`, () => {
    it('coincide acceso por acceso en todos los casos', () => {
      expect(guardado.semilla).toBe(semilla);
      const observados = generarCasos(guardado.casos).map(observarMotor);
      expect(observados.flat()).toHaveLength(guardado.operaciones);
      expect(observados.flat().reduce((suma, { accesos }) => suma + accesos.length, 0)).toBe(
        guardado.accesos,
      );
      const distintos = observados.flatMap((observado, caso) =>
        huella(observado) === guardado.huellas[caso] ? [] : [caso],
      );
      expect(distintos).toEqual([]);
    });
  });
}
