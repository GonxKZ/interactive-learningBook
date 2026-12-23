import { LINEA, lineaDe, lugares, particulasDe } from './disposicion.ts';
import type { Disposicion, Recorrido } from './disposicion.ts';

export interface Configuracion {
  readonly disposicion: Disposicion;
  readonly recorrido: Recorrido;
}

export interface Estado extends Configuracion {
  /** Cuántas partículas se han tratado ya. */
  readonly hechas: number;
  /** Las líneas que se han traído, por orden de llegada. */
  readonly traidas: readonly number[];
  readonly accesos: number;
}

export type Accion =
  /** Trata la partícula siguiente. */
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'colocar'; readonly disposicion: Disposicion }
  | { readonly tipo: 'recorrer'; readonly recorrido: Recorrido };

export const partida = ({ disposicion, recorrido }: Configuracion): Estado => ({
  disposicion,
  recorrido,
  hechas: 0,
  traidas: [],
  accesos: 0,
});

export const quedan = ({ recorrido, hechas }: Estado): number => particulasDe(recorrido).length - hechas;

/** Los bytes distintos que se han usado de una línea. Todos los campos miden cuatro. */
export function usadosDe({ disposicion, recorrido, hechas }: Estado, linea: number): number {
  const tocados = particulasDe(recorrido)
    .slice(0, hechas)
    .flatMap((particula) => lugares(disposicion, recorrido, particula))
    .filter((lugar) => lineaDe(lugar) === linea);
  return new Set(tocados).size * 4;
}

export interface Cuenta {
  readonly lineas: number;
  readonly traidos: number;
  readonly usados: number;
}

export function cuentaDe(estado: Estado): Cuenta {
  return {
    lineas: estado.traidas.length,
    traidos: estado.traidas.length * LINEA,
    usados: estado.traidas.reduce((suma, linea) => suma + usadosDe(estado, linea), 0),
  };
}
