/** El hilo de cada clave, de una de sus casillas a la otra. A lo ancho se cuenta en casillas y a lo alto, de 0 a 1. */
import type { Estado } from '#dominio/instrumentos/ins-cuco-expulsiones/motor.ts';
import { elGrupo } from '#dominio/instrumentos/ins-cuco-expulsiones/piezas.ts';
import {
  casillaDe,
  clavesDentro,
  dondeEsta,
  laOtra,
} from '#dominio/instrumentos/ins-cuco-expulsiones/tablas.ts';
import type { Sitio, Tabla } from '#dominio/instrumentos/ins-cuco-expulsiones/tablas.ts';

export interface Hilo {
  readonly clave: number;
  /** La casilla en la que no está: a la que iría si la echan, o a la que va si ya la han echado. */
  readonly hacia: Sitio;
  /** Dónde toca a la primera tabla y a la segunda. */
  readonly arriba: number;
  readonly abajo: number;
  readonly delGrupo: boolean;
}

const enSuCasilla = (clave: number, tabla: Tabla): number => casillaDe(clave, tabla) + 0.5;

export function hilosDe(estado: Estado): readonly Hilo[] {
  const { tablas, enElAire } = estado;
  const suyas = new Set(elGrupo(estado).claves);
  const hilo = (clave: number, tabla: Tabla): Hilo => ({
    clave,
    hacia: { tabla, casilla: casillaDe(clave, tabla) },
    ...{ arriba: enSuCasilla(clave, 0), abajo: enSuCasilla(clave, 1) },
    delGrupo: suyas.has(clave),
  });
  const quietas = clavesDentro(tablas).map((clave) =>
    hilo(clave, laOtra(dondeEsta(tablas, clave)?.tabla ?? 0)),
  );
  return enElAire === null ? quietas : [...quietas, hilo(enElAire.clave, enElAire.hacia)];
}

/** A qué altura va la que está en el aire: a mitad de su hilo, un poco más cerca de donde va. */
export const ALTURA: Readonly<Record<Tabla, number>> = { 0: 0.42, 1: 0.58 };

/** Dónde va la que está en el aire. */
export function enElAireDe({ enElAire }: Estado): { readonly x: number; readonly y: number } | null {
  if (enElAire === null) return null;
  const { clave, hacia } = enElAire;
  const y = ALTURA[hacia];
  return { x: enSuCasilla(clave, 0) + y * (enSuCasilla(clave, 1) - enSuCasilla(clave, 0)), y };
}
