/**
 * Una tabla repartida entre los hilos de una rejilla. Entran los bloques de uno en uno, en cualquier orden, y cada hilo
 * calcula con sus dos números qué casilla le toca. Los que caen fuera de la tabla no escriben.
 */
import { barajar, crearAzar } from '#dominio/azar/azar.ts';
import type { Invariante, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, narrar } from './relato.ts';

/** Un `dim3` sin la tercera. En una lista, la segunda vale siempre 1. */
export type Par = readonly [x: number, y: number];

export interface Configuracion {
  /** Las columnas y las filas de la tabla. Una lista es una tabla de una sola fila. */
  readonly datos: Par;
  /** `blockDim`: los hilos de un bloque, a lo ancho y a lo alto. */
  readonly bloque: Par;
  /** Si la división que dice cuántos bloques hacen falta se redondea hacia arriba. */
  readonly redondea: boolean;
  /** La casilla que se sigue de su bloque a su sitio en la memoria, si se sigue alguna. */
  readonly casilla: Par | null;
  /** Con qué se baraja el orden en que entran los bloques. */
  readonly semilla: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  /** Los bloques que se han lanzado, en el orden en que van a entrar. */
  readonly orden: readonly number[];
  readonly hechos: number;
}

export interface Accion {
  readonly tipo: 'entra';
}

export interface Reparto {
  /** Las columnas y las filas de la tabla que toca el bloque. */
  readonly dentro: Par;
  readonly trabajan: number;
  readonly sobran: number;
}

export type Suceso =
  | ({
      readonly tipo: 'entra';
      readonly numero: number;
      readonly en: Par;
      readonly esLista: boolean;
    } & Reparto)
  | { readonly tipo: 'no-quedan'; readonly bloques: number };

/** `gridDim`: los bloques que se lanzan, a lo ancho y a lo alto. */
export function rejillaDe({ datos, bloque, redondea }: Configuracion): Par {
  const cuantos = (eje: 0 | 1): number => {
    const justos = datos[eje] / bloque[eje];
    return redondea ? Math.ceil(justos) : Math.floor(justos);
  };
  return [cuantos(0), cuantos(1)];
}

/** El `blockIdx` del bloque que hace ese número, contando por filas. */
export function lugarDe(numero: number, configuracion: Configuracion): Par {
  const [ancho] = rejillaDe(configuracion);
  return [numero % ancho, Math.floor(numero / ancho)];
}

export function repartoDe(numero: number, configuracion: Configuracion): Reparto {
  const { datos, bloque } = configuracion;
  const lugar = lugarDe(numero, configuracion);
  const caben = (eje: 0 | 1): number =>
    Math.min(bloque[eje], Math.max(0, datos[eje] - lugar[eje] * bloque[eje]));
  const dentro: Par = [caben(0), caben(1)];
  const trabajan = dentro[0] * dentro[1];
  return { dentro, trabajan, sobran: bloque[0] * bloque[1] - trabajan };
}

/** Quién escribe una casilla, y en qué sitio de la memoria. */
export function quienEscribe(
  [x, y]: Par,
  { datos, bloque }: Configuracion,
): { readonly bloque: Par; readonly hilo: Par; readonly sitio: number } {
  return {
    bloque: [Math.floor(x / bloque[0]), Math.floor(y / bloque[1])],
    hilo: [x % bloque[0], y % bloque[1]],
    sitio: y * datos[0] + x,
  };
}

export const esLista = ({ datos }: Configuracion): boolean => datos[1] === 1;

/** Lo que llevan hecho los bloques que ya han entrado. */
export function cuentaDe({ configuracion, orden, hechos }: Estado): { escritas: number; sobran: number } {
  return orden.slice(0, hechos).reduce(
    (suma, numero) => {
      const { trabajan, sobran } = repartoDe(numero, configuracion);
      return { escritas: suma.escritas + trabajan, sobran: suma.sobran + sobran };
    },
    { escritas: 0, sobran: 0 },
  );
}

/** Los sitios de la memoria que escribe un bloque: un trozo seguido por cada fila de la tabla que toca. */
export function trozosDe(numero: number, configuracion: Configuracion): readonly Par[] {
  const { datos, bloque } = configuracion;
  const [bx, by] = lugarDe(numero, configuracion);
  const { dentro, trabajan } = repartoDe(numero, configuracion);
  if (trabajan === 0) return [];
  return Array.from({ length: dentro[1] }, (_, fila): Par => {
    const desde = (by * bloque[1] + fila) * datos[0] + bx * bloque[0];
    return [desde, desde + dentro[0] - 1];
  });
}

const alMenosUno = (n: number): number => Math.max(1, Math.floor(n));
const parDe = ([x, y]: Par): Par => [alMenosUno(x), alMenosUno(y)];

function iniciar(pedida: Configuracion): Estado {
  const datos = parDe(pedida.datos);
  const dentroDe = (eje: 0 | 1, n: number): number => Math.min(datos[eje] - 1, Math.max(0, Math.floor(n)));
  const configuracion: Configuracion = {
    ...pedida,
    datos,
    bloque: parDe(pedida.bloque),
    casilla:
      pedida.casilla === null ? null : [dentroDe(0, pedida.casilla[0]), dentroDe(1, pedida.casilla[1])],
  };
  const [ancho, alto] = rejillaDe(configuracion);
  const bloques = Array.from({ length: ancho * alto }, (_, i) => i);
  return { configuracion, orden: barajar(crearAzar(configuracion.semilla), bloques).valor, hechos: 0 };
}

function reducir(estado: Estado): Transicion<Estado, Suceso> {
  const { configuracion, orden, hechos } = estado;
  const numero = orden[hechos];
  if (numero === undefined) return { estado, sucesos: [{ tipo: 'no-quedan', bloques: orden.length }] };
  return {
    estado: { ...estado, hechos: hechos + 1 },
    sucesos: [
      {
        tipo: 'entra',
        numero,
        en: lugarDe(numero, configuracion),
        esLista: esLista(configuracion),
        ...repartoDe(numero, configuracion),
      },
    ],
  };
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'Ninguna casilla la escriben dos hilos',
    seCumple: (estado) => {
      const sitios = estado.orden
        .slice(0, estado.hechos)
        .flatMap((numero) => trozosDe(numero, estado.configuracion))
        .toSorted(([uno], [otro]) => uno - otro);
      return sitios.every(([desde], i) => i === 0 || desde > (sitios[i - 1]?.[1] ?? -1));
    },
  },
  {
    nombre: 'Cada hilo lanzado escribe una casilla o no escribe nada',
    seCumple: (estado) => {
      const [ancho, alto] = estado.configuracion.bloque;
      const { escritas, sobran } = cuentaDe(estado);
      return escritas + sobran === estado.hechos * ancho * alto;
    },
  },
  {
    nombre: 'Cuando han entrado todos los bloques, no queda ninguna casilla sin escribir',
    seCumple: (estado) => {
      const [ancho, alto] = estado.configuracion.datos;
      return estado.hechos < estado.orden.length || cuentaDe(estado).escritas === ancho * alto;
    },
    exigible: ({ configuracion }) => configuracion.redondea,
  },
];

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-de-indice-a-dato',
  iniciar,
  reducir,
  siguiente: ({ hechos, orden }) => (hechos < orden.length ? { tipo: 'entra' } : null),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes,
};
