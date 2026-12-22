/** Construye la memoria de una franja con las reglas de su lenguaje. */
import type { Configuracion, Modo, Mundo } from '../tipos.ts';
import { mundoDeC } from './c.ts';
import { mundoDeCpp } from './cpp.ts';
import { mundoDeFunction } from './function.ts';
import { mundoDeJava } from './java.ts';
import { mundoDeRust } from './rust.ts';

export function crearMundo(franja: string, modo: Modo, configuracion: Configuracion): Mundo {
  switch (modo.lenguaje) {
    case 'c':
      return mundoDeC(franja, modo, configuracion);
    case 'cpp':
      return modo.llamada === 'function'
        ? mundoDeFunction(franja, configuracion)
        : mundoDeCpp(franja, modo, configuracion);
    case 'java':
      return mundoDeJava(franja, modo, configuracion);
    case 'rust':
      return mundoDeRust(franja, modo, configuracion);
  }
}
