/** Lo que hacen igual todas las tablas cuando se llenan: pedir otra, pasar las claves y soltar la vieja. */
import type { ClaveMudada, GrabadoraDeTabla } from './hechos.ts';
import {
  CAPACIDAD_MAXIMA,
  bytesDeTabla,
  devolver,
  maximoDe,
  principioDe,
  reservar,
  tablaEn,
} from './modelo.ts';
import type { Forma, Tabla } from './modelo.ts';

export interface Traslado {
  /** Cuántas casillas de la vieja se pasan en cada paso. */
  readonly tanda: number;
  /** Deja la tabla nueva como recién estrenada. */
  readonly limpiar: (g: GrabadoraDeTabla, tabla: Tabla) => void;
  /** Pasa las claves de la casilla `desde` a la `hasta`, sin incluirla, y dice cuáles eran. */
  readonly mudar: (
    g: GrabadoraDeTabla,
    vieja: Tabla,
    nueva: Tabla,
    desde: number,
    hasta: number,
  ) => readonly ClaveMudada[];
}

/**
 * Dobla la tabla o, si lo que la llena son marcas de claves borradas, la rehace del mismo tamaño. Después
 * cabe por lo menos una clave más.
 */
export function crecer(g: GrabadoraDeTabla, forma: Forma, { tanda, limpiar, mudar }: Traslado): void {
  const { tabla: vieja, n } = g.cabecera();
  const antes = vieja.capacidad;
  const bastaLimpiar = 2 * (n + 1) <= maximoDe(forma, antes);
  const capacidad = bastaLimpiar ? antes : Math.min(CAPACIDAD_MAXIMA, 2 * antes);
  const bytes = bytesDeTabla(forma, capacidad);
  const que = forma.estrategia === 'listas' ? 'cubos' : 'casillas';
  const tabla = tablaEn(forma, capacidad, reservar(g, forma, bytes));
  limpiar(g, tabla);
  g.ponerCabecera({ tabla, vieja, libres: maximoDe(forma, capacidad) });
  g.paso({ tipo: 'pide-tabla', que, antes, capacidad, bytes, n, conControl: tabla.control !== null });
  for (let desde = 0; desde < antes; desde += tanda) {
    const hasta = Math.min(antes, desde + tanda);
    const claves = mudar(g, vieja, tabla, desde, hasta);
    g.ponerCabecera({ libres: g.cabecera().libres - claves.length });
    g.paso({ tipo: 'muda', que, desde, hasta: hasta - 1, claves });
  }
  devolver(g, forma, principioDe(vieja));
  g.ponerCabecera({ vieja: null });
  g.paso({ tipo: 'suelta-vieja', que, capacidad: antes });
}
