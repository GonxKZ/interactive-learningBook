/**
 * Lo que dicen de cada volumen su página y el índice del libro. Todo sale del plan, y los enlaces a los
 * capítulos, de `direccionDe`.
 */
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { IdCapitulo, NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

export const ROMANOS: Readonly<Record<NumeroDeVolumen, string>> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
};

export interface CapituloEnVolumen {
  readonly id: IdCapitulo;
  readonly numero: number;
  readonly etiqueta: string;
  readonly titulo: string;
  readonly pregunta: string;
  readonly promesa: string;
  readonly href: string;
  /** Si ya tiene texto: a un capítulo sin escribir no se enlaza. */
  readonly escrito: boolean;
}

export interface ResumenDeVolumen {
  readonly numero: NumeroDeVolumen;
  readonly romano: string;
  readonly nombre: string;
  readonly titulo: string;
  readonly resumen: string;
  readonly capitulos: number;
  readonly href: string;
}

export interface FichaDeVolumen {
  readonly numero: NumeroDeVolumen;
  readonly romano: string;
  readonly nombre: string;
  readonly titulo: string;
  readonly resumen: string;
  readonly capitulos: readonly CapituloEnVolumen[];
  /** Qué parte de los capítulos del libro va antes que este volumen, de 0 a 1. */
  readonly leido: number;
  readonly anterior: ResumenDeVolumen | null;
  readonly siguiente: ResumenDeVolumen | null;
}

export function direccionDeVolumen(numero: NumeroDeVolumen, raiz = '/'): string {
  return `${raiz}volumenes/${numero}/`;
}

function resumir(volumen: PlanDeVolumen, raiz: string): ResumenDeVolumen {
  return {
    numero: volumen.numero,
    romano: ROMANOS[volumen.numero],
    nombre: volumen.nombre,
    titulo: volumen.titulo,
    resumen: volumen.resumen,
    capitulos: volumen.capitulos.length,
    href: direccionDeVolumen(volumen.numero, raiz),
  };
}

/** Los volúmenes del plan ordenados del primero al último. */
export function indiceDeVolumenes(plan: readonly PlanDeVolumen[], raiz = '/'): readonly ResumenDeVolumen[] {
  return [...plan].sort((a, b) => a.numero - b.numero).map((volumen) => resumir(volumen, raiz));
}

/** `null` si ese número de volumen no está en el plan. */
export function fichaDeVolumen(
  plan: readonly PlanDeVolumen[],
  numero: NumeroDeVolumen,
  escritos: ReadonlySet<IdCapitulo>,
  raiz = '/',
): FichaDeVolumen | null {
  const ordenados = [...plan].sort((a, b) => a.numero - b.numero);
  const posicion = ordenados.findIndex((volumen) => volumen.numero === numero);
  const actual = ordenados[posicion];
  if (actual === undefined) return null;
  const anterior = ordenados[posicion - 1];
  const siguiente = ordenados[posicion + 1];
  const cuantos = (volumenes: readonly PlanDeVolumen[]): number =>
    volumenes.reduce((suma, { capitulos }) => suma + capitulos.length, 0);
  return {
    numero: actual.numero,
    romano: ROMANOS[actual.numero],
    nombre: actual.nombre,
    titulo: actual.titulo,
    resumen: actual.resumen,
    capitulos: actual.capitulos.map((capitulo, i) => ({
      id: capitulo.id,
      numero: i + 1,
      etiqueta: `${actual.numero}·${i + 1}`,
      titulo: capitulo.titulo,
      pregunta: capitulo.pregunta,
      promesa: capitulo.promesa,
      href: direccionDe(`capitulo:${capitulo.id}`, raiz),
      escrito: escritos.has(capitulo.id),
    })),
    leido: cuantos(ordenados.slice(0, posicion)) / Math.max(1, cuantos(ordenados)),
    anterior: anterior === undefined ? null : resumir(anterior, raiz),
    siguiente: siguiente === undefined ? null : resumir(siguiente, raiz),
  };
}
