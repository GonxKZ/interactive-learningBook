import type { Salto } from './predictores.ts';

/** Una tira de un solo salto, escrita con S cuando se toma y N cuando no. */
export const delTexto = (texto: string): readonly Salto[] =>
  Array.from(texto, (letra) => ({ sitio: 'A', tomado: letra === 'S' }));

/** Monedas al aire que caen siempre igual: un xorshift de 32 bits con la semilla fija. */
export function alAzar(semilla: number, cuantas: number): readonly boolean[] {
  let estado = semilla;
  return Array.from({ length: cuantas }, () => {
    estado ^= estado << 13;
    estado ^= estado >>> 17;
    estado ^= estado << 5;
    return ((estado >>> 16) & 1) === 1;
  });
}

const TERNAS = 80;

/** Dos saltos al azar y un tercero que se toma cuando los dos han hecho cosas distintas. */
export const SI_SON_DISTINTOS: readonly Salto[] = Array.from({ length: TERNAS }, (_, i) =>
  alAzar(2026, 2 * TERNAS).slice(2 * i, 2 * i + 2),
).flatMap(([a = false, b = false]) => [
  { sitio: 'A', tomado: a },
  { sitio: 'B', tomado: b },
  { sitio: 'C', tomado: a !== b },
]);
