/**
 * Lo que el lector marca a lápiz en una casilla impresa. Cada casilla se marca con su propio pulso, y
 * siempre con el mismo: sale de una semilla.
 */
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';

/** Lado del dibujo de una casilla. El cuadro impreso deja un margen por el que asoma el lápiz. */
export const LADO = 24;

/** Un número fijo para cada texto (FNV-1a de 32 bits). */
export function semillaDe(texto: string): number {
  let semilla = 0x811c9dc5;
  for (const letra of texto) semilla = Math.imul(semilla ^ (letra.codePointAt(0) ?? 0), 0x01000193);
  return semilla >>> 0;
}

/** Un pulso: valores alrededor de cero, de −`cuanto` a `cuanto`. */
function crearPulso(semilla: number): (cuanto: number) => number {
  let azar = crearAzar(semilla);
  return (cuanto) => {
    const tirada = tirarReal(azar);
    azar = tirada.azar;
    return (tirada.valor * 2 - 1) * cuanto;
  };
}

const redondo = (valor: number): number => Math.round(valor * 10) / 10;

/** Las dos rayas de un aspa, un poco curvas y un poco salidas de la casilla. */
export function aspa(semilla: number): readonly string[] {
  const pulso = crearPulso(semilla);
  const [cerca, lejos, medio] = [3.5, LADO - 3.5, LADO / 2];
  const trazo = (x1: number, x2: number): string => {
    const [desde, hasta] = [
      [x1 + pulso(1.8), cerca + pulso(1.8)],
      [x2 + pulso(1.8), lejos + pulso(1.8)],
    ].map((punto) => punto.map(redondo).join(' '));
    return `M${desde ?? ''}Q${redondo(medio + pulso(2.4))} ${redondo(medio + pulso(2.4))} ${hasta ?? ''}`;
  };
  return [trazo(cerca, lejos), trazo(lejos, cerca)];
}

/** La vuelta que se da alrededor de una casilla para señalarla. Sale de arriba y se pasa un poco del cierre. */
export function cerco(semilla: number): string {
  const pulso = crearPulso(semilla);
  const [cuantos, salida] = [15, -Math.PI / 2 + pulso(0.35)];
  const vuelta = Array.from({ length: cuantos + 1 }, (_, i): readonly [number, number] => {
    const parte = i / cuantos;
    const angulo = salida + parte * 2 * Math.PI * 1.07;
    // Empieza por dentro y acaba por fuera: las dos puntas se cruzan sin taparse.
    const radio = 13.6 + parte * 2 + pulso(0.35);
    return [LADO / 2 + radio * 1.06 * Math.cos(angulo), LADO / 2 + radio * 0.96 * Math.sin(angulo)];
  });
  const escribir = ([x, y]: readonly [number, number]): string => `${redondo(x)} ${redondo(y)}`;
  const [primero = [0, 0], ...resto] = vuelta;
  // Curva suave: cada punto tira de ella y pasa por el medio de cada dos.
  const tramos = resto.map((punto, i) => {
    const siguiente = resto[i + 1];
    if (siguiente === undefined) return `T${escribir(punto)}`;
    return `Q${escribir(punto)} ${escribir([(punto[0] + siguiente[0]) / 2, (punto[1] + siguiente[1]) / 2])}`;
  });
  return `M${escribir(primero)}${tramos.join('')}`;
}
