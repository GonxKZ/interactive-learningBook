/**
 * Lo que hace nvcc V13.4.92 con cada kernel. Lo escribe `pruebas/lab12/ocupacion/contrastar.ts`: no se edita a
 * mano.
 */
import type { Compilado } from './programa.ts';

export const COMPILADOS: Readonly<Record<string, Compilado>> = {
  'cadenas-1': { registros: 12, derramados: 0 },
  'cadenas-2': { registros: 12, derramados: 0 },
  'cadenas-4': { registros: 14, derramados: 0 },
  'cadenas-8': { registros: 22, derramados: 0 },
  'tesela-4': { registros: 54, derramados: 0 },
  'tesela-4-40': { registros: 40, derramados: 0 },
  'tesela-6': { registros: 64, derramados: 0 },
  'tesela-6-40': { registros: 40, derramados: 15 },
  'tesela-8': { registros: 95, derramados: 0 },
  'tesela-8-64': { registros: 64, derramados: 28 },
  'tesela-12': { registros: 182, derramados: 0 },
};
