/**
 * Dónde va cada cosa. A la izquierda, las variables, cada una a la altura del trozo al que lleva; en medio, la memoria;
 * a la derecha, lo que solo sigue el asignador. A lo alto se mide en `rem`.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDeErrores, Puesto } from '#dominio/laboratorios/lab04/errores/motor.ts';
import type { Clase } from '#dominio/laboratorios/lab04/errores/narrar.ts';
import { examinarPieza } from '#dominio/laboratorios/lab04/errores/piezas.ts';
import { GRANULO } from '#dominio/laboratorios/lab04/errores/sombra.ts';
import { contenidoDe } from './trozos.ts';
import type { Fila, Guardado, Renglon, Trozo } from './trozos.ts';

/** Lo que se toca con el dedo mide al menos esto. */
export const FILA = 1.5;
/** El título de un trozo que no tiene cabecera. */
const TITULO = 1;
const ENTRE_TROZOS = 0.375;

type ConSitio<Cosa> = Cosa & { readonly y: number };

export type TrozoEnSuSitio = ConSitio<Omit<Trozo, 'filas'>> & {
  readonly alto: number;
  readonly filas: readonly ConSitio<Fila>[];
};

export interface VariableEnSuSitio extends Guardado {
  readonly id: IdPieza;
  readonly nombre: string;
  readonly y: number;
  /** El bloque para el que se hizo ya no existe, diga lo que diga lo que guarda. */
  readonly vieja: boolean;
}

export interface Hilo {
  readonly desde: IdPieza;
  readonly hacia: IdPieza;
  readonly de: number;
  readonly a: number;
  readonly vieja: boolean;
}

/** Hasta dónde deja llegar una capacidad: una regla pegada a su trozo. */
export interface Limite {
  readonly variable: string;
  readonly y: number;
  readonly alto: number;
  readonly etiqueta: boolean;
}

export interface PuestoDibujado {
  readonly clase: Clase;
  readonly alto: number;
  readonly trozos: readonly TrozoEnSuSitio[];
  readonly variables: readonly VariableEnSuSitio[];
  readonly debajo: readonly ConSitio<Renglon>[];
  /** Dónde empiezan las listas de libres, si las lleva. También cuando todavía no hay ninguna. */
  readonly listasEn: number | null;
  readonly hilos: readonly Hilo[];
  /** Los del asignador: del enlace de un bloque libre al siguiente, de una lista a su primero. */
  readonly porDentro: readonly Hilo[];
  readonly limites: readonly Limite[];
}

function colocarTrozos(trozos: readonly Trozo[]): { suyos: readonly TrozoEnSuSitio[]; hasta: number } {
  let hasta = 0;
  const suyos = trozos.map((trozo): TrozoEnSuSitio => {
    const y = hasta;
    const primera = y + (trozo.cabecera === null ? TITULO : FILA);
    const alto = primera - y + trozo.filas.length * FILA;
    hasta = y + alto + ENTRE_TROZOS;
    return { ...trozo, y, alto, filas: trozo.filas.map((fila, i) => ({ ...fila, y: primera + i * FILA })) };
  });
  return { suyos, hasta };
}

/** Cada variable, a la altura de lo que señala. Si varias señalan lo mismo, una debajo de otra. */
function colocarVariables(
  guardado: Readonly<Record<string, Guardado>>,
  alturaDe: (nombre: string) => number | null,
  esVieja: (nombre: string) => boolean,
  clase: Clase,
): readonly VariableEnSuSitio[] {
  const enOrden = Object.entries(guardado)
    .map(([nombre, suyo], orden) => ({ nombre, suyo, orden, altura: alturaDe(nombre) ?? Infinity }))
    .toSorted((una, otra) =>
      una.altura === otra.altura ? una.orden - otra.orden : una.altura - otra.altura,
    );
  let libre = 0;
  return enOrden.map(({ nombre, suyo, altura }) => {
    const y = Number.isFinite(altura) ? Math.max(altura, libre) : libre;
    libre = y + FILA;
    return { ...suyo, id: `${clase}/variable/${nombre}`, nombre, y, vieja: esVieja(nombre) };
  });
}

export function dibujar(estado: EstadoDeErrores, puesto: Puesto): PuestoDibujado {
  const { clase } = puesto.memoria;
  const { trozos, guardado, debajo } = contenidoDe(puesto, estado.programa, estado.hechas);
  const { suyos, hasta } = colocarTrozos(trozos);
  const porId = new Map(suyos.map((trozo) => [trozo.id, trozo]));
  /** A qué trozo lleva una pieza, según el motor. */
  const destinosDe = (id: IdPieza): readonly TrozoEnSuSitio[] =>
    (examinarPieza(estado, id)?.relaciones ?? []).flatMap(({ hacia }) => porId.get(hacia) ?? []);
  const { bloques, variables: deVerdad } = estado.verdad;
  const esVieja = (nombre: string): boolean =>
    bloques.some((bloque) => bloque.nombre === deVerdad[nombre] && !bloque.vivo);
  const variables = colocarVariables(
    guardado,
    (nombre) => destinosDe(`${clase}/variable/${nombre}`)[0]?.y ?? null,
    esVieja,
    clase,
  );
  const renglones = debajo.map((renglon, i) => ({ ...renglon, y: hasta + i * FILA }));
  const listasEn = clase === 'nada' ? hasta + FILA : null;
  const hiloA = (desde: IdPieza, de: number, vieja: boolean): readonly Hilo[] =>
    destinosDe(desde).map((trozo) => ({ desde, hacia: trozo.id, de, a: trozo.y + FILA / 2, vieja }));
  return {
    clase,
    trozos: suyos,
    variables,
    debajo: renglones,
    listasEn,
    alto: Math.max(
      FILA,
      (listasEn ?? 0) + FILA,
      hasta + renglones.length * FILA,
      ...variables.map(({ y }) => y + FILA),
    ),
    hilos: variables.flatMap(({ id, y, vieja }) => hiloA(id, y + FILA / 2, vieja)),
    porDentro: [
      ...suyos.flatMap(({ filas }) => filas.flatMap(({ id, y }) => hiloA(id, y + FILA / 2, false))),
      ...renglones.flatMap(({ id, y }) => hiloA(id, y + FILA / 2, false)),
    ],
    limites: variables.flatMap(({ id, nombre, limite }) => {
      const primera = destinosDe(id)[0]?.filas[0];
      return limite === null || primera === undefined
        ? []
        : [
            {
              variable: nombre,
              y: primera.y,
              alto: (limite.bytes / GRANULO) * FILA,
              etiqueta: limite.etiqueta,
            },
          ];
    }),
  };
}

/** La curva de un hilo entre dos orillas, en un dibujo de 100 de ancho. */
export const curva = ({ de, a }: Hilo): string =>
  `M0 ${String(de)}C55 ${String(de)} 45 ${String(a)} 100 ${String(a)}`;

/** La de uno que sale por la derecha y vuelve a entrar por la derecha. Si acaba donde empieza, se ve la vuelta. */
export const vuelta = ({ de, a }: Hilo): string =>
  `M0 ${String(de)}C130 ${String(de)} 130 ${String(a)} 0 ${String(a)}`;
