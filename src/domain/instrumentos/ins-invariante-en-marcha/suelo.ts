/**
 * El suelo que se embaldosa en el capítulo. Cada vuelta de Euclides corta de la tira que queda unos
 * cuantos cuadrados, todos los que caben, y deja una tira más pequeña. Aquí se calcula dónde cae cada
 * uno, en centímetros y contando desde la esquina de arriba a la izquierda.
 */
import type { Ejecucion, Vuelta } from './bucle.ts';

export interface Corte {
  /** La esquina del primer cuadrado. */
  readonly x: number;
  readonly y: number;
  readonly lado: number;
  /** Cuántos cuadrados seguidos. Puede ser 0: si el lado corto va delante, no cabe ninguno. */
  readonly cuantos: number;
  readonly hacia: 'derecha' | 'abajo';
}

export interface Tira {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export interface Suelo {
  readonly ancho: number;
  readonly alto: number;
  /** Uno por vuelta. */
  readonly cortes: readonly Corte[];
  /** El trozo que falta por cubrir, o `null` si ya no queda nada. */
  readonly queda: Tira | null;
}

function cortar(tira: Tira, lado: number, cuantos: number, aLoAncho: boolean): readonly [Corte, Tira] {
  const { x, y, ancho, alto } = tira;
  const largo = lado * cuantos;
  return aLoAncho
    ? [
        { x, y, lado, cuantos, hacia: 'derecha' },
        { x: x + largo, y, ancho: ancho - largo, alto },
      ]
    : [
        { x, y, lado, cuantos, hacia: 'abajo' },
        { x, y: y + largo, ancho, alto: alto - largo },
      ];
}

/** `null` si lo que hace el cuerpo del bucle no es cortar cuadrados, o si no había suelo. */
export function cortarSuelo({ configuracion, inicial, vueltas }: Ejecucion): Suelo | null {
  const { cuerpo } = configuracion;
  if (inicial.a === 0 || inicial.b === 0) return null;
  if (cuerpo !== 'resto' && cuerpo !== 'restas') return null;

  const entero: Tira = { x: 0, y: 0, ancho: inicial.a, alto: inicial.b };
  const cortes: Corte[] = [];
  let tira = entero;
  // En la primera vuelta `a` es el ancho. Con restos, los dos números se cambian el sitio en cada una.
  let aEsElAncho = true;
  const cuadrados = ({ antes: { a, b } }: Vuelta): readonly [Corte, Tira] =>
    cuerpo === 'resto'
      ? cortar(tira, b, Math.floor(a / b), aEsElAncho)
      : cortar(tira, Math.min(a, b), 1, a > b);
  for (const vuelta of vueltas) {
    const [corte, resto] = cuadrados(vuelta);
    cortes.push(corte);
    tira = resto;
    aEsElAncho = !aEsElAncho;
  }
  return {
    ancho: entero.ancho,
    alto: entero.alto,
    cortes,
    queda: tira.ancho === 0 || tira.alto === 0 ? null : tira,
  };
}
