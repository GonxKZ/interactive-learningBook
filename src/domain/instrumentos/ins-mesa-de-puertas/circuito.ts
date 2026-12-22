/** La red de un tablero de la mesa. Aplanar cuesta, y el tablero solo cambia cuando el lector construye. */
import { BIBLIOTECA } from '../../circuitos/biblioteca.ts';
import { aplanar, type Caja, type Cajon, type Red, type Tablero } from '../../circuitos/red.ts';

interface ConCircuito {
  readonly tablero: Tablero;
  readonly cajas: readonly Caja[];
}

export const cajonDe = (cajas: readonly Caja[]): Cajon => ({
  ...BIBLIOTECA,
  ...Object.fromEntries(cajas.map((caja) => [caja.id, caja])),
});

const redes = new WeakMap<Tablero, { readonly cajas: readonly Caja[]; readonly red: Red }>();

export function redDe({ tablero, cajas }: ConCircuito): Red {
  const guardada = redes.get(tablero);
  if (guardada?.cajas === cajas) return guardada.red;
  const red = aplanar(tablero, cajonDe(cajas));
  redes.set(tablero, { cajas, red });
  return red;
}

/** Más entradas darían una tabla de más de dieciséis filas, que nadie va a leer. */
export const ENTRADAS_CON_TABLA = 4;
