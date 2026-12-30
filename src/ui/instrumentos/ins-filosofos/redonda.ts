/** La mesa vista desde arriba, en un cuadrado de 100 por 100, y dónde cae cada cosa. */
import {
  aQuienEspera,
  CUANTOS,
  duenoDe,
  elQueLeFalta,
  TODOS,
} from '#dominio/instrumentos/ins-filosofos/mesa.ts';
import type { Estado } from '#dominio/instrumentos/ins-filosofos/motor.ts';

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Lejos del centro: el borde del tablero, los que están sentados y los que se han levantado a pensar. */
export const TABLERO = 33;
const SENTADO = 41;
const DE_PIE = 43;
const PLATO = 20;
/** El número de un palillo, que va hacia el extremo por el que se coge. */
const PALILLO = 26;

/** Lo que mide de lado la caja de un filósofo y la de un palillo. Son rectas aunque lo de dentro esté girado. */
export const CABEZA = 13;
export const AGARRE = 11.5;

const redondo = (numero: number): number => Math.round(numero * 100) / 100;

/**
 * Un punto, por los grados que hay desde arriba en el sentido de las agujas y lo lejos que está del centro. Con `alLado` se
 * aparta de esa línea, hacia donde van las agujas.
 */
export function puntoEn(grados: number, lejos: number, alLado = 0): Punto {
  const angulo = (grados * Math.PI) / 180;
  const [seno, coseno] = [Math.sin(angulo), Math.cos(angulo)];
  return {
    x: redondo(50 + lejos * seno + alLado * coseno),
    y: redondo(50 - lejos * coseno + alLado * seno),
  };
}

const VUELTA = 360 / CUANTOS;

/**
 * Dónde se sienta cada uno. A su izquierda está el palillo que lleva su número, y quien mira al centro desde lo alto de la
 * hoja tiene la izquierda a la derecha del papel. Por eso los números dan la vuelta al revés que las agujas.
 */
export const gradosDe = (quien: number): number => (CUANTOS - quien) * VUELTA;

export const cabezaDe = ({ van }: Estado, quien: number): Punto =>
  puntoEn(gradosDe(quien), van[quien] === 'piensa' ? DE_PIE : SENTADO);

// — Los palillos ————————————————————————————————————————————————————————————————————————————————

/** Lo que hay del plato a cada palillo cogido, y lo que se acerca uno a quien lo tiene reservado, en grados. */
const AL_LADO = 8.5;
const RESERVADO = 9;

export interface Puesto extends Punto {
  readonly grados: number;
  readonly como: 'libre' | 'cogido' | 'reservado';
}

export function puestoDe(estado: Estado, palillo: number): Puesto {
  const dueno = duenoDe(estado, palillo, estado.plan);
  const deQuien = dueno ?? estado.colas[palillo]?.[0] ?? null;
  const enMedio = gradosDe(palillo) + VUELTA / 2;
  // Quien lleva su número lo tiene a la izquierda. El otro está una vuelta más allá, y lo tiene a la derecha.
  const hacia = deQuien === palillo ? -1 : 1;
  if (dueno !== null) {
    const grados = enMedio + (hacia * VUELTA) / 2;
    return { ...puntoEn(grados, PALILLO, -hacia * AL_LADO), grados, como: 'cogido' };
  }
  const grados = deQuien === null ? enMedio : enMedio + hacia * RESERVADO;
  return { ...puntoEn(grados, PALILLO), grados, como: deQuien === null ? 'libre' : 'reservado' };
}

/** Un brazo por cada palillo cogido, del hombro al extremo de fuera. */
export const brazosDe = (estado: Estado, quien: number): readonly (readonly [Punto, Punto])[] =>
  TODOS.filter((palillo) => duenoDe(estado, palillo, estado.plan) === quien).map((palillo) => {
    const lado = palillo === quien ? AL_LADO : -AL_LADO;
    return [puntoEn(gradosDe(quien), SENTADO - 1.5, lado), puntoEn(gradosDe(quien), TABLERO - 1.5, lado)];
  });

// — Los que esperan ————————————————————————————————————————————————————————————————————————————————

/** Lo que ocupan los hombros a cada lado, en grados. */
const HOMBROS = 16.5;

export interface Espera {
  readonly de: number;
  readonly a: number;
  readonly traza: string;
  readonly punta: Punto;
  /** Hacia dónde mira la punta, desde la derecha y en el sentido de las agujas. */
  readonly grados: number;
}

/** Una flecha por fuera de la mesa, de hombro a hombro. Si esperan los cinco, dan la vuelta entera. */
export function espera(de: number, a: number): Espera {
  const sentido = a === (de + 1) % CUANTOS ? -1 : 1;
  const en = (grados: number): number => gradosDe(de) + sentido * grados;
  const llega = en(VUELTA - HOMBROS);
  const [sale, acaba, punta] = [
    puntoEn(en(HOMBROS), SENTADO),
    puntoEn(en(VUELTA - HOMBROS - 3), SENTADO),
    puntoEn(llega, SENTADO),
  ];
  return {
    ...{ de, a, punta, grados: redondo(sentido === 1 ? llega : llega + 180) },
    traza: `M${sale.x} ${sale.y}A${SENTADO} ${SENTADO} 0 0 ${sentido === 1 ? 1 : 0} ${acaba.x} ${acaba.y}`,
  };
}

export const esperasDe = (estado: Estado): readonly Espera[] =>
  TODOS.flatMap((quien) => {
    const delante = aQuienEspera(estado, quien, estado.plan);
    return delante === null ? [] : [espera(quien, delante)];
  });

/** Las rayas que caben entre dos. Desde ahí se dibujan las mismas. */
const LAS_QUE_CABEN = 8;

/** Una raya por cada vez que ha mirado en vano, del lado del palillo que le falta. */
export function rayasDe(estado: Estado, quien: number): readonly (readonly [Punto, Punto])[] {
  const cuantas = Math.min(estado.enVano[quien] ?? 0, LAS_QUE_CABEN);
  const lado = elQueLeFalta(estado, quien, estado.plan) === quien ? 1 : -1;
  return Array.from({ length: cuantas }, (_, cual) => {
    const grados = gradosDe(quien) + lado * (HOMBROS + 1.5 + cual * 2.2);
    return [puntoEn(grados, SENTADO + 2.5), puntoEn(grados, SENTADO + 6.5)];
  });
}

// — Los que piensan y los que comen ———————————————————————————————————————————————————————————————————

/** Las burbujas de quien piensa, de menor a mayor. */
export const burbujasDe = (quien: number): readonly (Punto & { readonly radio: number })[] =>
  [
    { grados: 11.5, radio: 0.9 },
    { grados: 15, radio: 1.5 },
    { grados: 20, radio: 2.3 },
  ].map(({ grados, radio }) => ({ ...puntoEn(gradosDe(quien) + grados, 46.5), radio }));

/** Un plato por cada vez que ha comido, y el vacío si todavía ninguna. Se apilan hacia el centro. */
export function platosDe({ comidas }: Estado, quien: number): readonly Punto[] {
  const cuantos = Math.min(Math.max(1, comidas[quien] ?? 0), LAS_QUE_CABEN);
  const seCorre = Math.min(1.4, 4 / Math.max(1, cuantos - 1));
  return Array.from({ length: cuantos }, (_, cual) => puntoEn(gradosDe(quien), PLATO - cual * seCorre));
}
