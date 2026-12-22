/**
 * Lo que una partícula tiene alrededor justo antes de un paso: a quién mira, quién la empuja y con cuánta
 * fuerza.
 */
import { leerParticula, type Bufer } from './bufer.ts';
import { f32 } from './binario32.ts';
import { celdaDe, celdasVecinas, empujar, type Empuje, type Particula } from './modelo.ts';

export interface Vecina extends Particula {
  readonly sitio: number;
  /** Lo que empuja a la partícula del centro, o `null` si está demasiado lejos o es ella misma. */
  readonly empuje: Empuje | null;
}

export interface Vecindario {
  readonly centro: Vecina;
  readonly celda: number;
  /** Las celdas que mira, en el orden del modelo. Vacía si no hay rejilla. */
  readonly celdas: readonly number[];
  /** Cuántas hay en su celda, ella incluida. */
  readonly enSuCelda: number;
  /** El sitio de la primera de su celda y el suyo, cuando el paso siguiente las ordene. */
  readonly primerSitio: number;
  readonly sitioAlOrdenar: number;
  /** Todas a las que mira, ella incluida, en el orden en que suma sus empujes. */
  readonly vecinas: readonly Vecina[];
  /** La suma de los empujes, sin la gravedad. */
  readonly total: Empuje;
}

/**
 * Si `conRejilla` es falso, mira a todas. La celda de cada una sale de dónde está ahora, y no de la última
 * vez que se repartieron.
 */
export function vecindarioDe(bufer: Bufer, sitio: number, conRejilla: boolean): Vecindario {
  const { cuantas, celdasPorLado } = bufer;
  const yo = leerParticula(bufer, sitio);
  const celda = celdaDe(yo.x, yo.y, celdasPorLado);
  const celdas = conRejilla ? celdasVecinas(celda, celdasPorLado) : [];
  const turnos = new Map(celdas.map((vecina, turno) => [vecina, turno]));

  const vecinas: (Vecina & { readonly turno: number })[] = [];
  let enSuCelda = 0;
  let primerSitio = 0;
  let delante = 0;
  for (let j = 0; j < cuantas; j += 1) {
    const otra = leerParticula(bufer, j);
    const suya = celdaDe(otra.x, otra.y, celdasPorLado);
    if (suya < celda) primerSitio += 1;
    if (suya === celda) {
      enSuCelda += 1;
      if (j < sitio) delante += 1;
    }
    const turno = conRejilla ? turnos.get(suya) : 0;
    if (turno === undefined) continue;
    vecinas.push({ ...otra, sitio: j, turno, empuje: j === sitio ? null : empujar(yo, otra) });
  }
  vecinas.sort((a, b) => a.turno - b.turno);

  const total = vecinas.reduce<Empuje>(
    (suma, { empuje }) =>
      empuje === null ? suma : { fx: f32(suma.fx + empuje.fx), fy: f32(suma.fy + empuje.fy) },
    { fx: 0, fy: 0 },
  );
  return {
    centro: { ...yo, sitio, empuje: null },
    celda,
    celdas,
    enSuCelda,
    primerSitio,
    sitioAlOrdenar: primerSitio + delante,
    vecinas,
    total,
  };
}

/** Cuántas parejas se comparan en un paso. Con rejilla, cada partícula mira a las de sus nueve celdas. */
export function comparacionesPorPaso(bufer: Bufer, conRejilla: boolean): number {
  const { cuantas, celdasPorLado } = bufer;
  if (!conRejilla) return cuantas * (cuantas - 1);
  const porCelda = new Map<number, number>();
  for (let i = 0; i < cuantas; i += 1) {
    const { x, y } = leerParticula(bufer, i);
    const celda = celdaDe(x, y, celdasPorLado);
    porCelda.set(celda, (porCelda.get(celda) ?? 0) + 1);
  }
  let comparaciones = 0;
  for (const [celda, aqui] of porCelda) {
    for (const vecina of celdasVecinas(celda, celdasPorLado)) {
      comparaciones += aqui * (porCelda.get(vecina) ?? 0);
    }
  }
  return comparaciones - cuantas;
}
