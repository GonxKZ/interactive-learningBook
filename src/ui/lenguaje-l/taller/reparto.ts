/** Dónde empiezan las partículas del taller. Con la misma semilla salen siempre en el mismo sitio. */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';
import type { Particula } from '#dominio/lenguaje-l/anfitrion.ts';

export const LADO = 100;
export const RADIO = 0.6;
/** Las que se pueden elegir. Todas se mueven de verdad. */
export const CANTIDADES = [1, 100, 2000, 20_000] as const;

const SEMILLA = 7;

/**
 * Repartidas por el centro de la caja, con un empujón hacia la izquierda de su radio: así las que caen hacia el
 * centro empiezan girando y las demás se abren.
 */
export function repartirParticulas(cuantas: number): readonly Particula[] {
  let azar = crearAzar(SEMILLA);
  const tirar = (): number => {
    const { valor, azar: siguiente } = tirarReal(azar);
    azar = siguiente;
    return valor;
  };
  return Array.from({ length: cuantas }, (_, id) => {
    const angulo = 2 * Math.PI * tirar();
    const lejos = LADO * (0.12 + 0.32 * Math.sqrt(tirar()));
    const deprisa = Math.sqrt(9000 / lejos) * (0.8 + 0.3 * tirar());
    const [coseno, seno] = [Math.cos(angulo), Math.sin(angulo)];
    return {
      id: BigInt(id),
      x: LADO / 2 + lejos * coseno,
      y: LADO / 2 + lejos * seno,
      vx: -deprisa * seno,
      vy: deprisa * coseno,
      edad: 0n,
    };
  });
}
