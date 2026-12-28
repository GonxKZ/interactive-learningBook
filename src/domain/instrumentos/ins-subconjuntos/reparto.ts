/**
 * A cada cliente le tocan unos pocos servidores. Puede elegirlos al azar, o pueden ir por rondas: los de una ronda miran todos la
 * misma lista, se corta en trozos y cada uno se queda con el suyo. Son las tres funciones de `subconjuntos.py`, con otra baraja.
 */
import { barajar, crearAzar } from '#dominio/azar/azar.ts';

export type Manera = 'azar' | 'rondas' | 'orden';
export interface Plan {
  readonly manera: Manera;
  readonly servidores: number;
  /** Cuántos le tocan a cada cliente. */
  readonly cuantos: number;
}

const enOrden = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i);
const barajada = (servidores: number, semilla: number): readonly number[] =>
  barajar(crearAzar(semilla), enOrden(servidores)).valor;
/** Para que la baraja de un cliente no sea la misma que la de una ronda. */
const DE_CLIENTE = 1001;

export const trozosDe = ({ servidores, cuantos }: Plan): number => Math.floor(servidores / cuantos);
export interface Turno {
  /** La lista que mira este cliente, en el orden en que la mira. */
  readonly lista: readonly number[];
  readonly ronda: number;
  /** Qué trozo de la lista es el suyo. */
  readonly trozo: number;
}
export function turnoDe(plan: Plan, cliente: number): Turno {
  const { manera, servidores } = plan;
  const trozos = trozosDe(plan);
  const [ronda, trozo] = [Math.floor(cliente / trozos), cliente % trozos];
  switch (manera) {
    case 'azar':
      return { lista: barajada(servidores, DE_CLIENTE + cliente), ronda, trozo: 0 };
    case 'rondas':
      return { lista: barajada(servidores, ronda + 1), ronda, trozo };
    case 'orden':
      return { lista: enOrden(servidores), ronda, trozo };
  }
}
/** Los servidores de un cliente. */
export function losDe(plan: Plan, cliente: number): readonly number[] {
  const { lista, trozo } = turnoDe(plan, cliente);
  return lista.slice(trozo * plan.cuantos, (trozo + 1) * plan.cuantos);
}
/** Los de cada uno de los primeros clientes. */
export const repartir = (plan: Plan, clientes: number): readonly (readonly number[])[] =>
  enOrden(clientes).map((cliente) => losDe(plan, cliente));

/** Lo que un cliente manda a un servidor, si se ha llevado `parte` de lo suyo. */
export interface Trozo {
  readonly cliente: number;
  readonly parte: number;
}
/** Lo que recibe cada servidor. Quien pierde uno de los suyos reparte lo mismo entre los que le quedan. */
export function cargaDe(
  reparto: readonly (readonly number[])[],
  { servidores }: Plan,
  apagados: number,
): readonly (readonly Trozo[])[] {
  const carga: Trozo[][] = Array.from({ length: servidores }, () => []);
  for (const [cliente, suyos] of reparto.entries()) {
    const quedan = suyos.filter((servidor) => servidor >= apagados);
    for (const servidor of quedan) carga[servidor]?.push({ cliente, parte: 1 / quedan.length });
  }
  return carga;
}
export const sumaDe = (trozos: readonly Trozo[]): number =>
  trozos.reduce((suma, { parte }) => suma + parte, 0);
/** Los que no tienen ya a quién llamar. */
export const losQueSeQuedanSin = (
  reparto: readonly (readonly number[])[],
  apagados: number,
): readonly number[] =>
  reparto.flatMap((suyos, cliente) => (suyos.every((servidor) => servidor < apagados) ? [cliente] : []));
