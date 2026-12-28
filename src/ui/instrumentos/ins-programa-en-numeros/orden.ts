/** Lo que ha hecho la máquina en un paso, visto desde la memoria: qué celda ha obedecido y cuál nombraba. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { celdaDe, CELDAS, direccionDe, ordenDe } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Suceso } from '#dominio/instrumentos/ins-cpu-minima/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const POR_COLUMNA = CELDAS / 2;

export const idDeCelda = (celda: number): IdPieza => `memoria/celda-${celda}`;

type Ciclo = Extract<Suceso, { readonly tipo: 'ciclo' }>;

const ciclosDe = (sucesos: readonly Suceso[]): readonly Ciclo[] =>
  sucesos.filter((suceso) => suceso.tipo === 'ciclo');

export interface Obedecida {
  /** De dónde ha salido la orden. */
  readonly celda: number;
  /** La celda que lleva escrita, o `null` si no nombra ninguna, como HALT. */
  readonly nombra: number | null;
}

/** La orden que se ha obedecido en este paso, o `null` si no ha sido eso lo que ha pasado. */
export function obedecida(sucesos: readonly Suceso[]): Obedecida | null {
  const busqueda = ciclosDe(sucesos).find(({ mandos }) => mandos.instruccion);
  if (busqueda === undefined) return null;
  const numero = busqueda.despues.instruccion;
  const orden = ordenDe(numero);
  return {
    celda: busqueda.antes.contador,
    nombra: orden === null || orden === 'HALT' ? null : direccionDe(numero),
  };
}

/** Lo que se mueve: primero la orden, y después el dato que trae o que guarda, o la dirección a la que salta. */
export const viajesDe = (sucesos: readonly Suceso[]): readonly Viaje[] =>
  ciclosDe(sucesos).flatMap(({ antes, despues, mandos }): readonly Viaje[] => {
    const celda = celdaDe(antes, mandos);
    const tramo = mandos.instruccion ? ([0, 0.45] as const) : ([0.5, 0.95] as const);
    if (mandos.contador === 'salta')
      return [{ desde: 'instruccion/direccion', hacia: 'contador', que: String(despues.contador), tramo }];
    if (mandos.memoria === null || celda === null) return [];
    const que = String(despues.memoria[celda] ?? 0);
    if (mandos.memoria === 'escribe') return [{ desde: 'acumulador', hacia: idDeCelda(celda), que, tramo }];
    return [
      { desde: idDeCelda(celda), hacia: mandos.instruccion ? 'instruccion' : 'acumulador', que, tramo },
    ];
  });
