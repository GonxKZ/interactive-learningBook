/** Todas las líneas que se pueden escribir en la mesa, y programas al azar hechos con ellas. */
import {
  NOMBRES_DE_PROGRAMA,
  NOMBRES_DE_VALOR,
  programaDe,
  VISTAS,
} from '#dominio/laboratorios/lab06/el-puente/programas.ts';
import type { NombreDePrograma } from '#dominio/laboratorios/lab06/el-puente/programas.ts';
import type { Configuracion, Linea } from '#dominio/laboratorios/lab06/el-puente/tipos.ts';
import { azar } from '../llamar-sin-saber-a-quien/casos.ts';

export const SEMILLA = 2004;
export const PROGRAMAS_AL_AZAR = 400;

export interface LineaSuelta {
  readonly programa: NombreDePrograma;
  readonly linea: Linea;
}

const lineasDe = (programa: NombreDePrograma): readonly Linea[] =>
  VISTAS.filter((como) => programaDe(programa).vistas[como] !== null).flatMap((como) => [
    { como, metodo: 'dame' } as const,
    ...NOMBRES_DE_VALOR.flatMap((argumento) => [
      { como, metodo: 'poner', argumento } as const,
      { como, metodo: 'compareTo', argumento } as const,
    ]),
  ]);

export const LINEAS: readonly LineaSuelta[] = NOMBRES_DE_PROGRAMA.flatMap((programa) =>
  lineasDe(programa).map((linea) => ({ programa, linea })),
);

const numero = azar(SEMILLA);

export const CASOS: readonly Configuracion[] = Array.from({ length: PROGRAMAS_AL_AZAR }, (_, cual) => {
  const programa = NOMBRES_DE_PROGRAMA[numero(NOMBRES_DE_PROGRAMA.length)] ?? 'nodo';
  const posibles = lineasDe(programa);
  const lineas = Array.from({ length: 1 + numero(8) }, () => posibles[numero(posibles.length)] ?? []).flat();
  return { programa, puentes: cual % 2 === 0, lineas };
});
