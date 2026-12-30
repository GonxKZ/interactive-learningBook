/**
 * El juego que mueve el bucle: alguien que corre hacia la derecha y salta. Cabe en cuatro números para que
 * lo único interesante sea cuánto tiempo se le da en cada paso.
 *
 * Las cuentas son de `double`, y `pruebas/lab10/bucle/bucle.cpp` hace las mismas en C++.
 */

export interface Cuerpo {
  readonly x: number;
  readonly y: number;
  readonly vy: number;
  /** Si tiene algo debajo: solo así puede saltar. */
  readonly apoyado: boolean;
}

/** Un bloque del escenario, apoyado en el suelo. En metros. */
export interface Obstaculo {
  readonly id: 'cornisa' | 'muro';
  readonly desde: number;
  readonly hasta: number;
  readonly alto: number;
}

export type IdNivel = 'cornisa' | 'muro' | 'llano';

export const NIVELES: Readonly<Record<IdNivel, readonly Obstaculo[]>> = {
  cornisa: [{ id: 'cornisa', desde: 2.5, hasta: 5.5, alto: 1.5 }],
  muro: [{ id: 'muro', desde: 1.5, hasta: 1.8, alto: 3 }],
  llano: [],
};

/** En metros y segundos. Un salto perfecto sube 8² / (2 · 20) = 1,6 m, diez centímetros más que la cornisa. */
export const GRAVEDAD = 20;
export const IMPULSO = 8;
export const CARRERA = 5;

export const EN_LA_SALIDA: Cuerpo = { x: 0, y: 0, vy: 0, apoyado: true };

export type Contacto =
  | { readonly tipo: 'aterriza'; readonly en: Obstaculo['id'] | 'suelo' }
  | { readonly tipo: 'choca'; readonly con: Obstaculo['id'] }
  /** Ha pasado de un lado a otro sin que ningún paso lo encontrase dentro. */
  | { readonly tipo: 'atraviesa'; readonly que: Obstaculo; readonly recorrido: number };

/**
 * Un paso de `dt` segundos: Euler semiimplícito, primero la velocidad y después la posición.
 *
 * Los choques se miran como en muchos juegos pequeños: dónde está al acabar el paso, y no por dónde ha
 * pasado. Con pasos cortos basta.
 */
export function avanzar(
  cuerpo: Cuerpo,
  nivel: IdNivel,
  dt: number,
  salta: boolean,
): { readonly cuerpo: Cuerpo; readonly contactos: readonly Contacto[] } {
  const contactos: Contacto[] = [];
  const impulso = salta && cuerpo.apoyado ? IMPULSO : cuerpo.vy;
  let vy = impulso - GRAVEDAD * dt;
  let x = cuerpo.x + CARRERA * dt;
  let y = cuerpo.y + vy * dt;
  let apoyado = false;
  for (const obstaculo of NIVELES[nivel]) {
    const { id, desde, hasta, alto } = obstaculo;
    const encima = x > desde && x < hasta;
    // Un paso de una trillonésima de segundo baja tan poco que la altura no cambia, y también tiene que sostenerlo.
    if (encima && vy <= 0 && cuerpo.y >= alto && y <= alto) {
      y = alto;
      vy = 0;
      apoyado = true;
      if (!cuerpo.apoyado) contactos.push({ tipo: 'aterriza', en: id });
    } else if (encima && y < alto) {
      if (cuerpo.x < desde) contactos.push({ tipo: 'choca', con: id });
      x = desde;
    } else if (cuerpo.x <= desde && x >= hasta && y < alto) {
      contactos.push({ tipo: 'atraviesa', que: obstaculo, recorrido: x - cuerpo.x });
    }
  }
  if (y <= 0) {
    y = 0;
    vy = 0;
    apoyado = true;
    if (!cuerpo.apoyado) contactos.push({ tipo: 'aterriza', en: 'suelo' });
  }
  return { cuerpo: { x, y, vy, apoyado }, contactos };
}
