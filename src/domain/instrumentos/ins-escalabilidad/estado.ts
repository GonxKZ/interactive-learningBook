/** Cuánto rinden varios hilos según la ley universal de escalabilidad, sumando de uno en uno. */

/** Sigma o kappa, en milésimas, para que las cuentas del ajuste sean siempre las mismas. */
export type Milesimas = number;

export interface Coeficientes {
  /** Lo que se espera por turno. */
  readonly sigma: Milesimas;
  /** Lo que cuesta ponerse de acuerdo. */
  readonly kappa: Milesimas;
}

export interface Configuracion extends Coeficientes {
  /** `fijo`: siempre el mismo trabajo, repartido. `crece`: cada hilo trae el suyo y lo que no cambia es el tiempo. */
  readonly trabajo: 'fijo' | 'crece';
  /** Hasta cuántos hilos se cuentan. */
  readonly hasta: number;
  /** Lo que rinden de verdad uno, dos, tres… hilos, si se ha medido. */
  readonly medidos: readonly number[];
}

export interface Estado extends Configuracion {
  /** Con cuántos hilos vamos. */
  readonly hilos: number;
}

export type Accion =
  | { readonly tipo: 'otro-hilo' }
  | { readonly tipo: 'mover'; readonly cual: keyof Coeficientes; readonly en: Milesimas }
  | { readonly tipo: 'ajustar' };

export const TOPE: Coeficientes = { sigma: 1000, kappa: 200 };

export const partida = (configuracion: Configuracion): Estado => ({ ...configuracion, hilos: 1 });

/** Lo que cuesta un pedido con esos hilos, en veces lo que cuesta con uno solo. */
export interface Coste {
  readonly propio: number;
  readonly turno: number;
  readonly acuerdo: number;
}

export const costeCon = ({ sigma, kappa }: Coeficientes, hilos: number): Coste => ({
  propio: 1,
  turno: (sigma * (hilos - 1)) / 1000,
  acuerdo: (kappa * hilos * (hilos - 1)) / 1000,
});

export const ley = (coeficientes: Coeficientes, hilos: number): number => {
  const { propio, turno, acuerdo } = costeCon(coeficientes, hilos);
  return hilos / (propio + turno + acuerdo);
};

/** Cuántas veces más trabajo sale por segundo que con un hilo. */
export const rinden = (estado: Estado, hilos = estado.hilos): number =>
  estado.trabajo === 'fijo' ? ley(estado, hilos) : estado.sigma / 1000 + (1 - estado.sigma / 1000) * hilos;

/** El número de hilos con el que más rinde de los que ya se han contado. */
export function mejorHastaAhora(estado: Estado): number {
  let mejor = 1;
  for (let hilos = 2; hilos <= estado.hilos; hilos++)
    if (rinden(estado, hilos) > rinden(estado, mejor)) mejor = hilos;
  return mejor;
}

const cuadrados = (medidos: readonly number[], coeficientes: Coeficientes): number =>
  medidos.reduce((total, medido, i) => total + (medido - ley(coeficientes, i + 1)) ** 2, 0);

/** Lo que se aparta la ley de lo medido, de media, por punto. */
export const desvio = ({ medidos, ...coeficientes }: Estado): number =>
  medidos.length === 0 ? 0 : Math.sqrt(cuadrados(medidos, coeficientes) / medidos.length);

const entre = (valor: number, tope: number): number => Math.min(tope, Math.max(0, valor));

export const conCambio = (estado: Estado, cual: keyof Coeficientes, en: Milesimas): Estado => ({
  ...estado,
  [cual]: entre(estado[cual] + en, TOPE[cual]),
});

/** Los coeficientes que menos se apartan de lo medido, de todos los que se escriben con milésimas. */
export function ajuste(medidos: readonly number[]): Coeficientes {
  let mejor: Coeficientes = { sigma: 0, kappa: 0 };
  let menor = Infinity;
  for (let sigma = 0; sigma <= TOPE.sigma; sigma++)
    for (let kappa = 0; kappa <= TOPE.kappa; kappa++) {
      let error = 0;
      for (const [i, medido] of medidos.entries())
        error += (medido - (i + 1) / (1 + (sigma * i + kappa * (i + 1) * i) / 1000)) ** 2;
      if (error < menor) [mejor, menor] = [{ sigma, kappa }, error];
    }
  return mejor;
}
