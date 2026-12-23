/**
 * Dónde va cada tarjeta y por dónde pasa cada mensaje, y las tres curvas de la gráfica. El dibujo de las tarjetas mide
 * 100 × 56 y la gráfica 100 × 44, y las hojas de estilo usan las mismas medidas.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import {
  cruceDe,
  enBytes,
  enTiempo,
  sumaDe,
  tiempoDe,
} from '#dominio/instrumentos/ins-coste-de-un-allreduce/cuenta.ts';
import type { Cuantas, Manera } from '#dominio/instrumentos/ins-coste-de-un-allreduce/cuenta.ts';
import { cuantasLleva, idDeTarjeta } from '#dominio/instrumentos/ins-coste-de-un-allreduce/motor.ts';
import type {
  Configuracion,
  Estado,
  Mensaje,
} from '#dominio/instrumentos/ins-coste-de-un-allreduce/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const LAMINA = { ancho: 100, alto: 56 } as const;
export const GRAFICA = { ancho: 100, alto: 44 } as const;

// — Las tarjetas ————————————————————————————————————————————————————————————————————

const ALTO_DE_TARJETA = 20;
const ANCHO_DE_TARJETA: Readonly<Record<Cuantas, number>> = { 2: 36, 4: 36, 8: 20 };

export interface Lugar {
  /** El centro de la tarjeta. */
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

/** El anillo, aplastado en dos filas: la de arriba va hacia la derecha y la de abajo vuelve. */
export function lugarDe(numero: number, cuantas: Cuantas): Lugar {
  const ancho = ANCHO_DE_TARJETA[cuantas];
  const columnas = cuantas === 2 ? 2 : cuantas / 2;
  const arriba = numero < columnas;
  const columna = arriba ? numero : cuantas - 1 - numero;
  return {
    x: ancho / 2 + (columna * (LAMINA.ancho - ancho)) / (columnas - 1),
    y: cuantas === 2 ? LAMINA.alto / 2 : arriba ? ALTO_DE_TARJETA / 2 : LAMINA.alto - ALTO_DE_TARJETA / 2,
    ancho,
    alto: ALTO_DE_TARJETA,
  };
}

const n = (numero: number): string => String(Math.round(numero * 100) / 100);

/** Un camino y la punta que dice hacia dónde va. */
export interface Flecha {
  readonly camino: string;
  readonly punta: string;
}

const PUNTA = 1.4;

function flecha(camino: string, x: number, y: number, dx: number, dy: number): Flecha {
  const [ax, ay] = [x - dx * PUNTA * 1.4, y - dy * PUNTA * 1.4];
  const esquinas = [
    [x, y],
    [ax - dy * PUNTA, ay + dx * PUNTA],
    [ax + dy * PUNTA, ay - dx * PUNTA],
  ] as const;
  return { camino, punta: `M${esquinas.map(([px, py]) => `${n(px)} ${n(py)}`).join('L')}Z` };
}

/** De una tarjeta a otra: recta si son vecinas, y si no, por el pasillo que queda entre las dos filas. */
export function flechaEntre({ de, a }: Pick<Mensaje, 'de' | 'a'>, cuantas: Cuantas): Flecha {
  const [desde, hacia] = [lugarDe(de, cuantas), lugarDe(a, cuantas)];
  const lado = Math.sign(hacia.x - desde.x);
  const mismaFila = desde.y === hacia.y;
  const lejos = Math.abs(hacia.x - desde.x);
  const pasoDeColumna = cuantas === 8 ? (LAMINA.ancho - desde.ancho) / 3 : LAMINA.ancho - desde.ancho;
  if (mismaFila && lejos <= pasoDeColumna + 0.01) {
    // Con dos tarjetas van y vienen a la vez, cada mensaje por su lado.
    const y = desde.y + (cuantas === 2 ? 4 * lado : 0);
    const [x1, x2] = [desde.x + (lado * desde.ancho) / 2, hacia.x - (lado * hacia.ancho) / 2];
    return flecha(`M${n(x1)} ${n(y)}L${n(x2)} ${n(y)}`, x2, y, lado, 0);
  }
  const borde = ({ y, alto }: Lugar): number => y + ((y < LAMINA.alto / 2 ? 1 : -1) * alto) / 2;
  const [y1, y2] = [borde(desde), borde(hacia)];
  if (!mismaFila && lejos < 0.01)
    return flecha(`M${n(desde.x)} ${n(y1)}L${n(hacia.x)} ${n(y2)}`, hacia.x, y2, 0, Math.sign(y2 - y1));
  // Sale y llega un poco hacia el otro lado, para no pisar a la vecina de la misma columna.
  const [x1, x2] = [desde.x + lado * desde.ancho * 0.25, hacia.x - lado * hacia.ancho * 0.25];
  const medio = mismaFila ? y1 + (LAMINA.alto / 2 - y1) * 1.5 : LAMINA.alto / 2;
  return flecha(
    `M${n(x1)} ${n(y1)}C${n(x1)} ${n(medio)} ${n(x2)} ${n(medio)} ${n(x2)} ${n(y2)}`,
    x2,
    y2,
    0,
    Math.sign(y2 - medio),
  );
}

export interface Trozo {
  readonly numero: number;
  readonly lleva: number;
  /** Los que llevaba en el paso de antes. */
  readonly llevaba: number;
  /** Le ha llegado algo en la última ronda. */
  readonly llega: boolean;
}

/** Los trozos de una tarjeta, con lo que acaba de cambiar. */
export function trozosDe(estado: Estado, anterior: Estado | null, tarjeta: number): readonly Trozo[] {
  const mensaje = estado.ultimos.find(({ a }) => a === tarjeta);
  return (estado.tarjetas[tarjeta] ?? []).map((sumadas, numero) => ({
    numero,
    lleva: cuantasLleva(sumadas),
    llevaba: cuantasLleva(anterior?.tarjetas[tarjeta]?.[numero] ?? sumadas),
    llega: mensaje !== undefined && (mensaje.trozo === null || mensaje.trozo === numero),
  }));
}

/** Lo que viaja en una ronda: el número del trozo, o el vector entero. */
export const viajesDe = (estado: Estado): readonly Viaje[] =>
  estado.ultimos.map(({ de, a, trozo }) => ({
    desde: idDeTarjeta(de),
    hacia: idDeTarjeta(a),
    que: trozo === null ? 'todo' : String(trozo),
  }));

/** La parte de la regla que ocupa cada ronda, y lo que mide la regla. */
export function reglaDe(configuracion: Configuracion): {
  readonly mide: number;
  readonly fijo: number;
  readonly pasar: number;
} {
  const mide = configuracion.regla ?? sumaDe(tiempoDe(configuracion, configuracion, configuracion.bytes));
  const { fijo, pasar } = tiempoDe(configuracion, configuracion, configuracion.bytes, 1);
  return { mide, fijo: (100 * fijo) / mide, pasar: (100 * pasar) / mide };
}

// — La gráfica ——————————————————————————————————————————————————————————————————————

const MENOR = 4096;
const MAYOR = 1024 ** 3;
/** Los márgenes: a la izquierda van los tiempos, a la derecha los nombres y abajo los tamaños. */
const MARCO = { izquierda: 17, derecha: 74, arriba: 3, abajo: 37 } as const;
const MANERAS = [
  { manera: 'todas-a-la-0', nombre: 'todas a la 0' },
  { manera: 'arbol', nombre: 'árbol' },
  { manera: 'anillo', nombre: 'anillo' },
] as const satisfies readonly { readonly manera: Manera; readonly nombre: string }[];
export interface Marca {
  readonly donde: number;
  readonly rotulo: string;
}

export interface Curva {
  readonly manera: Manera;
  readonly nombre: string;
  readonly suya: boolean;
  readonly d: string;
  /** Donde acaba, a la derecha, que es donde va su nombre. */
  readonly acaba: number;
  /** El punto del tamaño que se está probando. */
  readonly ahora: number;
}

export interface Grafica {
  readonly curvas: readonly Curva[];
  readonly tiempos: readonly Marca[];
  readonly tamanos: readonly Marca[];
  /** El tamaño que se está probando. */
  readonly ahora: Marca;
  /** Donde el anillo alcanza al árbol, si se cruzan dentro de la gráfica. */
  readonly cruce: { readonly x: number; readonly y: number } | null;
}

/** Los tiempos que se escriben al lado: uno por cada diez veces más, o 1, 2 y 5 si con eso no hay bastantes. */
function tiemposDelEje(menos: number, mas: number): readonly number[] {
  const decenas = Array.from(
    { length: Math.floor(mas) - Math.floor(menos) + 1 },
    (_, i) => Math.floor(menos) + i,
  );
  const caben = (finos: readonly number[]): readonly number[] =>
    decenas
      .flatMap((decena) => finos.map((fino) => fino * 10 ** decena))
      .filter((micros) => micros >= 10 ** menos && micros <= 10 ** mas);
  const gruesos = caben([1]);
  const tiempos = gruesos.length > 2 ? gruesos : caben([1, 2, 5]);
  const cadaCuantos = Math.ceil(tiempos.length / 5);
  return tiempos.filter((_, lugar) => lugar % cadaCuantos === 0);
}

export function graficaDe(configuracion: Configuracion): Grafica {
  const tarda = (manera: Manera, bytes: number): number =>
    sumaDe(tiempoDe({ ...configuracion, manera }, configuracion, bytes));
  const extremos = MANERAS.flatMap(({ manera }) => [tarda(manera, MENOR), tarda(manera, MAYOR)]);
  const [menos, mas] = [Math.log10(Math.min(...extremos)), Math.log10(Math.max(...extremos))];
  const { izquierda, derecha, arriba, abajo } = MARCO;
  const enX = (bytes: number): number =>
    izquierda + ((derecha - izquierda) * Math.log2(bytes / MENOR)) / Math.log2(MAYOR / MENOR);
  const enY = (micros: number): number =>
    abajo - ((abajo - arriba) * (Math.log10(micros) - menos)) / (mas - menos);

  const octavas = Array.from({ length: Math.log2(MAYOR / MENOR) * 2 + 1 }, (_, i) => MENOR * 2 ** (i / 2));
  const cruce = cruceDe(configuracion.tarjetas, configuracion);
  return {
    curvas: MANERAS.map(({ manera, nombre }) => ({
      manera,
      nombre,
      suya: manera === configuracion.manera,
      d: `M${octavas.map((bytes) => `${n(enX(bytes))} ${n(enY(tarda(manera, bytes)))}`).join('L')}`,
      acaba: enY(tarda(manera, MAYOR)),
      ahora: enY(tarda(manera, configuracion.bytes)),
    })),
    tiempos: tiemposDelEje(menos, mas).map((micros) => ({ donde: enY(micros), rotulo: enTiempo(micros) })),
    tamanos: [MENOR, 256 * 1024, 16 * 1024 ** 2, MAYOR].map((bytes) => ({
      donde: enX(bytes),
      rotulo: enBytes(bytes),
    })),
    ahora: { donde: enX(configuracion.bytes), rotulo: enBytes(configuracion.bytes) },
    cruce: cruce > MENOR && cruce < MAYOR ? { x: enX(cruce), y: enY(tarda('anillo', cruce)) } : null,
  };
}

export const MARGENES = MARCO;

/** Las líneas por las que alguna vez pasa algo, para verlas antes de que se usen. */
export function enlacesDe({ manera, tarjetas }: Configuracion): readonly Pick<Mensaje, 'de' | 'a'>[] {
  const otras = Array.from({ length: tarjetas - 1 }, (_, i) => i + 1);
  switch (manera) {
    case 'anillo':
      return Array.from({ length: tarjetas }, (_, de) => ({ de, a: (de + 1) % tarjetas }));
    case 'arbol':
      // Cada una habla con la que sale de quitarle a su número el último uno que tenga en binario.
      return otras.map((de) => ({ de, a: de & (de - 1) }));
    case 'todas-a-la-0':
      return otras.map((de) => ({ de, a: 0 }));
  }
}

export const tarjetasDe = ({
  configuracion: { tarjetas },
}: Estado): readonly { numero: number; id: IdPieza }[] =>
  Array.from({ length: tarjetas }, (_, numero) => ({ numero, id: idDeTarjeta(numero) }));
