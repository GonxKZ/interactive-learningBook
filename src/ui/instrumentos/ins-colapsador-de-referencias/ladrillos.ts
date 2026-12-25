/** Cada `&` es un ladrillo. Aquí se cuentan los que hay en cada pila en cada momento. */
import type { Estado } from '#dominio/instrumentos/ins-colapsador-de-referencias/estado.ts';
import { MOLDES } from '#dominio/instrumentos/ins-colapsador-de-referencias/reglas.ts';
import type { Tipo } from '#dominio/instrumentos/ins-colapsador-de-referencias/reglas.ts';
import { hecha, viajeDe } from '#dominio/instrumentos/ins-colapsador-de-referencias/viaje.ts';

export interface Ladrillos {
  /** Lo que hay delante de las pilas: `T` mientras no se sabe qué es, y después lo que sea, con su `const`. */
  readonly base: string;
  readonly deT: Tipo['ref'];
  readonly delMolde: Tipo['ref'];
  /** Los que quedan, o `null` si no se sabe todavía. */
  readonly quedan: Tipo['ref'] | null;
}

const conConst = (nombre: string, { constante }: Tipo): string => (constante ? `${nombre} const` : nombre);

export function enElParametro(estado: Estado): Ladrillos {
  const molde = MOLDES[estado.parametro];
  if (!hecha(estado, 'poner')) {
    return { base: conConst('T', molde), deT: 0, delMolde: molde.ref, quedan: null };
  }
  const { t, parametro, seJuntan } = viajeDe(estado);
  return {
    base: conConst('Maleta', parametro),
    deT: t.ref,
    delMolde: molde.ref,
    quedan: seJuntan && !hecha(estado, 'juntar') ? null : parametro.ref,
  };
}

/** `null` si todavía no se ha entregado, si no compila o si se entrega por su nombre, que no pone ninguno. */
export function enLaEntrega(estado: Estado): Ladrillos | null {
  const { t, entregada } = viajeDe(estado);
  const { entrega } = estado;
  if (entregada === null || entrega === null || entrega === 'nombre' || !hecha(estado, 'entregar'))
    return null;
  const deT = entrega === 'forward' ? t.ref : 0;
  return {
    base: conConst('Maleta', entregada.tipo),
    deT,
    delMolde: 2,
    quedan: deT > 0 && !hecha(estado, 'juntar-la-entrega') ? null : entregada.tipo.ref,
  };
}
