/** Un dado con semilla para generar casos: siempre salen los mismos. */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';

export type Dado = (minimo: number, maximo: number) => number;

export function crearDado(semilla: number): Dado {
  let azar: Azar = crearAzar(semilla);
  return (minimo, maximo) => {
    const { valor, azar: siguiente } = tirarEntero(azar, minimo, maximo);
    azar = siguiente;
    return valor;
  };
}
