/** La mesa de `filosofos.py`: qué lleva cada uno, quién tiene cada palillo y qué hace el que tiene el turno. */

export const CUANTOS = 5;

/** Piensa o, si se ha sentado, cuántos palillos lleva. */
export type Lleva = 'piensa' | 0 | 1 | 2;

export interface Situacion {
  readonly van: readonly Lleva[];
  /** Quién tiene cada palillo y, detrás, quién lo ha pedido. */
  readonly colas: readonly (readonly number[])[];
}

export type NombreDePlan =
  'izquierdo' | 'uno-al-reves' | 'numerados' | 'una-silla-menos' | 'lo-suelta' | 'por-turno';

interface Plan {
  readonly empieza: 'izquierdo' | 'uno-al-reves' | 'el-menor';
  readonly sillas: number;
  /** Quien no consigue el segundo deja el primero en la mesa. */
  readonly suelta: boolean;
  /** Cada palillo se da por orden de llegada. */
  readonly porTurno: boolean;
}

const SIN_MAS: Plan = { empieza: 'izquierdo', sillas: CUANTOS, suelta: false, porTurno: false };

export const PLANES: Readonly<Record<NombreDePlan, Plan>> = {
  izquierdo: SIN_MAS,
  'uno-al-reves': { ...SIN_MAS, empieza: 'uno-al-reves' },
  numerados: { ...SIN_MAS, empieza: 'el-menor' },
  'una-silla-menos': { ...SIN_MAS, sillas: CUANTOS - 1 },
  'lo-suelta': { ...SIN_MAS, suelta: true },
  'por-turno': { ...SIN_MAS, empieza: 'el-menor', porTurno: true },
};

/** Los dos palillos de cada uno, por el orden en que los coge. El de su izquierda lleva su número. */
export function losSuyos(quien: number, plan: NombreDePlan): readonly [number, number] {
  const [izquierdo, derecho] = [quien, (quien + 1) % CUANTOS];
  const { empieza } = PLANES[plan];
  const alReves =
    (empieza === 'uno-al-reves' && quien === CUANTOS - 1) || (empieza === 'el-menor' && derecho < izquierdo);
  return alReves ? [derecho, izquierdo] : [izquierdo, derecho];
}

/** Cómo empieza todo: pensando, y con los palillos en la mesa. */
export const AL_PRINCIPIO: Situacion = {
  van: Array.from({ length: CUANTOS }, () => 'piensa'),
  colas: Array.from({ length: CUANTOS }, () => []),
};

export const sillasLibres = ({ van }: Situacion, plan: NombreDePlan): number =>
  PLANES[plan].sillas - van.filter((lleva) => lleva !== 'piensa').length;

/** Lo que hace uno cuando le toca. Si no puede hacer nada, `queda` es la misma situación. */
export interface Turno {
  readonly que: 'se-sienta' | 'coge' | 'pide' | 'suelta' | 'come' | 'espera';
  /** El palillo del que se trata. Al sentarse y al comer no hay uno solo. */
  readonly palillo: number | null;
  readonly queda: Situacion;
}

/** El palillo que le falta a alguien que se ha sentado. */
export function elQueLeFalta({ van }: Situacion, quien: number, plan: NombreDePlan): number | null {
  const lleva = van[quien];
  return lleva === 0 || lleva === 1 ? losSuyos(quien, plan)[lleva] : null;
}

export function turnoDe(situacion: Situacion, quien: number, plan: NombreDePlan): Turno {
  const { van, colas } = situacion;
  const { suelta, porTurno } = PLANES[plan];
  const lleva = van[quien] ?? 'piensa';
  const nada: Turno = { que: 'espera', palillo: null, queda: situacion };
  if (lleva === 'piensa') {
    if (sillasLibres(situacion, plan) === 0) return nada;
    return { que: 'se-sienta', palillo: null, queda: { van: van.with(quien, 0), colas } };
  }
  const [primero, segundo] = losSuyos(quien, plan);
  const sinElPrimero = (palillo: number): readonly number[] => (colas[palillo] ?? []).slice(1);
  if (lleva === 2) {
    const libres = colas.with(primero, sinElPrimero(primero)).with(segundo, sinElPrimero(segundo));
    return { que: 'come', palillo: null, queda: { van: van.with(quien, 'piensa'), colas: libres } };
  }
  const palillo = lleva === 0 ? primero : segundo;
  const cola = colas[palillo] ?? [];
  if (cola.length === 0 || (porTurno && cola[0] === quien)) {
    const suya = colas.with(palillo, cola.length === 0 ? [quien] : cola);
    return { que: 'coge', palillo, queda: { van: van.with(quien, lleva === 0 ? 1 : 2), colas: suya } };
  }
  if (porTurno && !cola.includes(quien)) {
    return { que: 'pide', palillo, queda: { van, colas: colas.with(palillo, [...cola, quien]) } };
  }
  if (suelta && lleva === 1) {
    const dejado = colas.with(primero, sinElPrimero(primero));
    return { que: 'suelta', palillo: primero, queda: { van: van.with(quien, 0), colas: dejado } };
  }
  return { ...nada, palillo };
}

export const TODOS = Array.from({ length: CUANTOS }, (_, quien) => quien);

export const puedenSeguir = (situacion: Situacion, plan: NombreDePlan): readonly number[] =>
  TODOS.filter((quien) => turnoDe(situacion, quien, plan).que !== 'espera');

/** Si tiene el palillo en la mano. En los planes con turno, el primero de la cola puede no haberlo cogido aún. */
export function loTiene({ van }: Situacion, quien: number, palillo: number, plan: NombreDePlan): boolean {
  const lleva = van[quien] ?? 'piensa';
  const lugar = losSuyos(quien, plan).indexOf(palillo);
  return lleva !== 'piensa' && lugar !== -1 && lugar < lleva;
}

export const duenoDe = (situacion: Situacion, palillo: number, plan: NombreDePlan): number | null =>
  TODOS.find((quien) => loTiene(situacion, quien, palillo, plan)) ?? null;

/** Quién ha pedido un palillo y todavía no lo tiene, si hay alguien. */
export function elSiguiente(situacion: Situacion, palillo: number, plan: NombreDePlan): number | null {
  const cola = situacion.colas[palillo] ?? [];
  return cola[duenoDe(situacion, palillo, plan) === null ? 0 : 1] ?? null;
}

/** Por quién va, en el palillo que le falta. Si está libre o le toca a él, no espera a nadie. */
export function aQuienEspera(situacion: Situacion, quien: number, plan: NombreDePlan): number | null {
  const palillo = elQueLeFalta(situacion, quien, plan);
  const delante = palillo === null ? undefined : situacion.colas[palillo]?.[0];
  return delante === undefined || delante === quien ? null : delante;
}
