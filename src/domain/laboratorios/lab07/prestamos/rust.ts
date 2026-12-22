/** Un programa entero: se lee, se baja y se comprueba, o se dice por qué la mesa no lo entiende. */
import { bajarFuncion } from './bajar.ts';
import { comprobarCuerpo } from './comprobar.ts';
import type { Codigo, Comprobacion, Reglas } from './comprobar.ts';
import { declarar } from './firmas.ts';
import type { ErrorDeDeclaracion } from './firmas.ts';
import { leerPrograma } from './leer.ts';
import { FueraDeLaMesa } from './lenguaje.ts';
import type { NoSeEntiende } from './lenguaje.ts';
import type { Cuerpo } from './mir.ts';

export interface FuncionComprobada {
  readonly cuerpo: Cuerpo;
  readonly comprobacion: Comprobacion;
}

export interface Veredicto {
  /** Sin las que usan algo mal declarado: `rustc` tampoco las comprueba. */
  readonly funciones: readonly FuncionComprobada[];
  readonly deDeclaraciones: readonly ErrorDeDeclaracion[];
}

/** Todos los errores de un programa. */
export const erroresDe = ({
  funciones,
  deDeclaraciones,
}: Veredicto): readonly {
  readonly codigo: Codigo | ErrorDeDeclaracion['codigo'] | null;
  readonly linea: number;
}[] => [...deDeclaraciones, ...funciones.flatMap(({ comprobacion }) => comprobacion.errores)];

export function comprobarPrograma(codigo: string, reglas: Reglas = 'usos'): Veredicto | NoSeEntiende {
  const programa = leerPrograma(codigo);
  if ('porque' in programa) return programa;
  try {
    const declaraciones = declarar(programa);
    const funciones = programa.funciones.flatMap((funcion) => {
      const cuerpo = bajarFuncion(funcion, declaraciones);
      return cuerpo.estropeado ? [] : [{ cuerpo, comprobacion: comprobarCuerpo(cuerpo, reglas) }];
    });
    return { funciones, deDeclaraciones: declaraciones.errores };
  } catch (error) {
    if (error instanceof FueraDeLaMesa) return error.contar();
    throw error;
  }
}
