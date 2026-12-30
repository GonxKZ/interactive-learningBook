/** Qué trozo de la regla se ve y dónde cae cada cosa en él. Los sitios van de 0, la primera raya, a 1, la última. */
import type { Configuracion, Manera } from '#dominio/instrumentos/ins-unidades-chrono/estado.ts';
import { conDecimales, enLaRegla, loQueSale } from '#dominio/instrumentos/ins-unidades-chrono/reglas.ts';

const TROZOS = 3;

/** Las cuatro rayas que se ven. El tiempo cae en la segunda o entre ella y la tercera. */
export const rayasDe = (tiempo: Configuracion): readonly number[] => {
  const { abajo } = enLaRegla(tiempo);
  return Array.from({ length: TROZOS + 1 }, (_, i) => abajo - 1 + i);
};

const sitioDe = (cuenta: number, tiempo: Configuracion): number =>
  (cuenta - (enLaRegla(tiempo).abajo - 1)) / TROZOS;

/** Donde cae el tiempo, sin cortar nada. */
export const dondeCae = (tiempo: Configuracion): number => {
  const { resto, cada } = enLaRegla(tiempo);
  return (1 + resto / cada) / TROZOS;
};

export interface Salto {
  readonly desde: number;
  readonly largo: number;
  readonly hacia: 'abajo' | 'arriba' | 'aqui';
}

/** De donde cae a la raya a la que va, o `null` si no compila. */
export function saltoDe(manera: Manera, tiempo: Configuracion): Salto | null {
  const sale = loQueSale(manera, tiempo);
  if (sale === null) return null;
  const cae = dondeCae(tiempo);
  const exacto = conDecimales(tiempo);
  if (sale === exacto) return { desde: cae, largo: 0, hacia: 'aqui' };
  const acaba = sitioDe(sale, tiempo);
  return sale < exacto
    ? { desde: acaba, largo: cae - acaba, hacia: 'abajo' }
    : { desde: cae, largo: acaba - cae, hacia: 'arriba' };
}
