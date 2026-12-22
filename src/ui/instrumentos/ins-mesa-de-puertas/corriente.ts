/**
 * Por dónde llega la tensión a cada hilo y por dónde pasa la corriente. El motor dice lo que hay en cada sitio; para
 * dibujarlo hace falta además el camino, y sale de la misma red y de los mismos interruptores.
 */
import {
  bitDe,
  comoEsta,
  gastaEnReposo,
  TENSIONES,
  type Averias,
  type Lectura,
  type Lecturas,
} from '#dominio/circuitos/conduccion.ts';
import { GND, VDD, type Nodo, type Red, type Resistencia } from '#dominio/circuitos/red.ts';

interface Puente {
  readonly id: string;
  readonly arriba: Nodo;
  readonly abajo: Nodo;
  /** Lo que deja pasar. Una resistencia, mucho menos que un interruptor. */
  readonly paso: number;
}

const PASO_DE_RESISTENCIA = 0.001;

const puentesDe = (red: Red, lecturas: Lecturas, averias: Averias): readonly Puente[] => [
  ...red.interruptores
    .filter((pieza) => comoEsta(pieza, lecturas, averias) === 'conduce')
    .map(({ id, arriba, abajo }) => ({ id, arriba, abajo, paso: 1 })),
  ...red.resistencias.map(({ id, arriba, abajo }) => ({ id, arriba, abajo, paso: PASO_DE_RESISTENCIA })),
];

/** Cómo le ha llegado a un hilo lo que tiene. */
export interface Llegada {
  /** Cuántos interruptores hay entre el hilo y la pila, o la entrada, de la que viene. */
  readonly saltos: number;
  /** El último que lo ha dejado pasar, o `null` si el hilo es ya una de esas fuentes. */
  readonly por: string | null;
}

/** De dónde sale lo que llega a cada hilo: los altos, de la alimentación, y los bajos, de tierra. */
export function llegadas(
  red: Red,
  { antes, ahora }: { readonly antes: Lecturas; readonly ahora: Lecturas },
  averias: Averias,
): ReadonlyMap<Nodo, Llegada> {
  const puentes = puentesDe(red, antes, averias).toSorted((uno, otro) => otro.paso - uno.paso);
  const esAlto = (nodo: Nodo): boolean => (ahora[nodo]?.mv ?? 0) >= TENSIONES.vdd / 2;
  const fuentes = [VDD, GND, ...red.entradas.map((entrada) => red.nodoDe[entrada] ?? entrada)];
  const todas = new Map<Nodo, Llegada>(fuentes.map((nodo) => [nodo, { saltos: 0, por: null }]));
  for (const alto of [true, false]) {
    const alcanzados = new Map<Nodo, Llegada>(
      fuentes.filter((nodo) => esAlto(nodo) === alto).map((nodo) => [nodo, { saltos: 0, por: null }]),
    );
    for (const [nodo, { saltos }] of alcanzados)
      for (const { id, arriba, abajo } of puentes) {
        if (arriba !== nodo && abajo !== nodo) continue;
        const otro = arriba === nodo ? abajo : arriba;
        if (!alcanzados.has(otro) && !fuentes.includes(otro))
          alcanzados.set(otro, { saltos: saltos + 1, por: id });
      }
    for (const [nodo, llegada] of alcanzados)
      if (esAlto(nodo) === alto && !todas.has(nodo)) todas.set(nodo, llegada);
  }
  return todas;
}

/**
 * Lo que pasa de más a menos por cada pieza, de su extremo de arriba al de abajo. Vacío si no gasta nada.
 *
 * Un interruptor se mueve antes de que cambie la tensión de los hilos que une. Mientras las tensiones que hay no sean
 * las que tendría el circuito así, por ese camino aún no pasa nada.
 */
export function corrientes(red: Red, lecturas: Lecturas, averias: Averias): ReadonlyMap<string, number> {
  if (!gastaEnReposo(red, lecturas, averias)) return new Map();
  const suelto = (nodo: Nodo): boolean =>
    nodo !== VDD && nodo !== GND && lecturas[nodo]?.estado === 'al-aire';
  const puentes = puentesDe(red, lecturas, averias).filter(
    ({ arriba, abajo }) => arriba !== abajo && !suelto(arriba) && !suelto(abajo),
  );
  const unidos = new Set<Nodo>([VDD, GND]);
  for (const nodo of unidos)
    for (const { arriba, abajo } of puentes) {
      if (arriba === nodo) unidos.add(abajo);
      if (abajo === nodo) unidos.add(arriba);
    }
  const incognitas = [...unidos].filter((nodo) => nodo !== VDD && nodo !== GND);
  const tensiones = resolver(incognitas, puentes);
  const de = (nodo: Nodo): number => (nodo === VDD ? 1 : nodo === GND ? 0 : (tensiones.get(nodo) ?? 0));
  /** Los hilos cuya tensión todavía es la de antes, y con ellos todo lo que depende de ese camino. */
  const atrasados = new Set(
    incognitas.filter((nodo) => {
      const mv = lecturas[nodo]?.mv ?? null;
      return (
        lecturas[nodo]?.estado !== 'en-corto' && Math.abs((mv ?? Infinity) / TENSIONES.vdd - de(nodo)) > 0.3
      );
    }),
  );
  for (const nodo of atrasados)
    for (const { arriba, abajo } of puentes) {
      if (arriba === nodo && incognitas.includes(abajo)) atrasados.add(abajo);
      if (abajo === nodo && incognitas.includes(arriba)) atrasados.add(arriba);
    }
  const todas = puentes
    .filter(({ arriba, abajo }) => unidos.has(arriba) && !atrasados.has(arriba) && !atrasados.has(abajo))
    .map(({ id, arriba, abajo, paso }): readonly [string, number] => [id, (de(arriba) - de(abajo)) * paso]);
  const mayor = Math.max(0, ...todas.map(([, cuanta]) => Math.abs(cuanta)));
  // Lo que queda por debajo es el error de las cuentas, no corriente.
  return new Map(todas.filter(([, cuanta]) => Math.abs(cuanta) > mayor * 1e-6));
}

/** Una bombilla luce si entre sus dos cabos hay ahora mismo tensión. */
export const luce = ({ arriba, abajo }: Resistencia, lecturas: Lecturas): boolean => {
  const [uno, otro] = [bitDe(lecturas[arriba]), bitDe(lecturas[abajo])];
  return uno !== null && otro !== null && uno !== otro;
};

/** Las leyes de Kirchhoff: en cada hilo entra tanto como sale. */
function resolver(incognitas: readonly Nodo[], puentes: readonly Puente[]): ReadonlyMap<Nodo, number> {
  const lugar = new Map(incognitas.map((nodo, i) => [nodo, i]));
  const cuantas = incognitas.length;
  const filas = incognitas.map(() => new Float64Array(cuantas + 1));
  const sumar = (fila: number, columna: number, cuanto: number): void => {
    const suya = filas[fila];
    if (suya !== undefined) suya[columna] = (suya[columna] ?? 0) + cuanto;
  };
  for (const { arriba, abajo, paso } of puentes)
    for (const [uno, otro] of [
      [arriba, abajo],
      [abajo, arriba],
    ] as const) {
      const fila = lugar.get(uno);
      if (fila === undefined) continue;
      sumar(fila, fila, paso);
      const columna = lugar.get(otro);
      if (columna !== undefined) sumar(fila, columna, -paso);
      else if (otro === VDD) sumar(fila, cuantas, paso);
    }
  for (let i = 0; i < cuantas; i += 1) {
    const pivote = filas[i];
    const suyo = pivote?.[i] ?? 0;
    if (pivote === undefined || suyo === 0) continue;
    filas.forEach((fila, otra) => {
      const veces = (fila[i] ?? 0) / suyo;
      if (otra === i || veces === 0) return;
      for (let j = i; j <= cuantas; j += 1) fila[j] = (fila[j] ?? 0) - veces * (pivote[j] ?? 0);
    });
  }
  return new Map(
    incognitas.map((nodo, i) => {
      const diagonal = filas[i]?.[i] ?? 0;
      return [nodo, diagonal === 0 ? 0 : (filas[i]?.[cuantas] ?? 0) / diagonal];
    }),
  );
}

/** Cómo se dibuja un hilo: cuánto lleva dentro el tubo y si alguien lo sujeta. */
export interface Aspecto {
  /** De 0, vacío, a 1, lleno. `null` si no se sabe. */
  readonly lleno: number | null;
  readonly como: Lectura['estado'];
}

export function aspectoDe(lectura: Lectura | undefined): Aspecto {
  const mv = lectura?.mv ?? null;
  return { lleno: mv === null ? null : mv / TENSIONES.vdd, como: lectura?.estado ?? 'al-aire' };
}

export const mismoAspecto = (uno: Aspecto, otro: Aspecto): boolean =>
  uno.lleno === otro.lleno && uno.como === otro.como;
