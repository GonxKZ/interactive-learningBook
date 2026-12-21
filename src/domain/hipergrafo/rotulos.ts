/**
 * Rótulos que no se pisan a ningún acercamiento.
 *
 * Un dibujo de la historia se mira de lejos o de cerca, y el acercamiento k dice cuántas unidades
 * ocupa un año. Cada cosa del dibujo tiene un borde izquierdo y uno derecho que se mueven con él:
 * x = k · año + desfase. Las marcas y los hilos se separan al acercarse; un rótulo mide siempre lo
 * mismo, pegado a su marca.
 *
 * Cada rótulo recibe el acercamiento a partir del cual se ve. Al acercarse aparecen rótulos y ninguno
 * desaparece. A cualquier acercamiento, los rótulos que se ven no se pisan entre sí, no pisan ningún
 * obstáculo y no se salen del dibujo. Es la colocación «coherente» de Been, Daiches y Yap (2006),
 * resuelta con prioridades: los primeros de la lista eligen antes.
 */

/** Un borde que se mueve con el acercamiento: x = k · anio + desfase. */
export interface Punto {
  readonly anio: number;
  readonly desfase: number;
}

export interface Caja {
  readonly izquierda: Punto;
  readonly derecha: Punto;
}

export type Lado = 'derecha' | 'izquierda';

export interface Candidato {
  readonly lado: Lado;
  readonly caja: Caja;
}

/** Un rótulo y los sitios donde puede ir, del preferido al último recurso. */
export interface Rotulo {
  readonly id: string;
  /** Solo chocan entre sí las cosas del mismo carril: una franja horizontal del dibujo. */
  readonly carril: string;
  readonly candidatos: readonly Candidato[];
}

export interface Obstaculo {
  readonly carril: string;
  readonly caja: Caja;
}

/** Ningún rótulo empieza antes del borde izquierdo ni acaba después del derecho. */
export interface Limites {
  readonly izquierda: Punto;
  readonly derecha: Punto;
}

/** Acercamientos desde `desde` (incluido o no) hasta `hasta` (excluido). */
export interface Tramo {
  readonly desde: number;
  readonly hasta: number;
}

export interface RotuloColocado {
  readonly id: string;
  /** `null` si no tenía dónde ir. */
  readonly lado: Lado | null;
  /** Acercamiento a partir del cual se ve; infinito si no se ve nunca. */
  readonly desde: number;
}

const NUNCA = Number.POSITIVE_INFINITY;

/** Los acercamientos k ≥ 0 en los que a · k < b. */
function dondeMenor(a: number, b: number): Tramo | null {
  if (a > 0) return b > 0 ? { desde: 0, hasta: b / a } : null;
  if (b > 0) return { desde: 0, hasta: NUNCA };
  if (a < 0) return { desde: Math.max(0, b / a), hasta: NUNCA };
  return null;
}

function cruce(a: Tramo | null, b: Tramo | null): Tramo | null {
  if (a === null || b === null) return null;
  const desde = Math.max(a.desde, b.desde);
  const hasta = Math.min(a.hasta, b.hasta);
  return desde < hasta ? { desde, hasta } : null;
}

/**
 * Los acercamientos en que dos cajas quedan a menos de `holgura` la una de la otra: un solo tramo,
 * porque cada borde se mueve en línea recta con el acercamiento.
 */
export function conflicto(a: Caja, b: Caja, holgura: number): Tramo | null {
  // b empieza antes de que a acabe (más la holgura)…
  const bAntes = dondeMenor(
    b.izquierda.anio - a.derecha.anio,
    holgura - b.izquierda.desfase + a.derecha.desfase,
  );
  // …y a empieza antes de que b acabe.
  const aAntes = dondeMenor(
    a.izquierda.anio - b.derecha.anio,
    holgura - a.izquierda.desfase + b.derecha.desfase,
  );
  return cruce(bAntes, aAntes);
}

interface Puesto {
  readonly caja: Caja;
  readonly desde: number;
}

export function colocarRotulos(
  rotulos: readonly Rotulo[],
  obstaculos: readonly Obstaculo[],
  limites: Limites,
  holgura: number,
): readonly RotuloColocado[] {
  const fijos = new Map<string, Caja[]>();
  for (const { carril, caja } of obstaculos) {
    const lista = fijos.get(carril);
    if (lista === undefined) fijos.set(carril, [caja]);
    else lista.push(caja);
  }
  const puestos = new Map<string, Puesto[]>();

  const acercamientoMinimo = (caja: Caja, carril: string): number => {
    let minimo = 0;
    const apartar = (tramo: Tramo | null): void => {
      if (tramo !== null) minimo = Math.max(minimo, tramo.hasta);
    };
    apartar(
      dondeMenor(
        caja.izquierda.anio - limites.izquierda.anio,
        limites.izquierda.desfase - caja.izquierda.desfase,
      ),
    );
    apartar(
      dondeMenor(limites.derecha.anio - caja.derecha.anio, caja.derecha.desfase - limites.derecha.desfase),
    );
    for (const fijo of fijos.get(carril) ?? []) apartar(conflicto(caja, fijo, holgura));
    for (const puesto of puestos.get(carril) ?? []) {
      apartar(cruce(conflicto(caja, puesto.caja, holgura), { desde: puesto.desde, hasta: NUNCA }));
    }
    return minimo;
  };

  return rotulos.map(({ id, carril, candidatos }) => {
    let mejor: (Candidato & { readonly desde: number }) | null = null;
    for (const candidato of candidatos) {
      const desde = acercamientoMinimo(candidato.caja, carril);
      if (mejor === null || desde < mejor.desde) mejor = { ...candidato, desde };
    }
    if (mejor === null) return { id, lado: null, desde: NUNCA };
    const lista = puestos.get(carril);
    const puesto = { caja: mejor.caja, desde: mejor.desde };
    if (lista === undefined) puestos.set(carril, [puesto]);
    else lista.push(puesto);
    return { id, lado: mejor.lado, desde: mejor.desde };
  });
}
