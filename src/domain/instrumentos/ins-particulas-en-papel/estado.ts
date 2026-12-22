/**
 * Lo que hay que guardar de la caja para seguir otro día, y lo que se calcula a partir de ello: la hoja
 * entera, quién se sale primero y el examen de la frase puesta a prueba.
 */
import type { Caja, Sentido } from './caja.ts';
import { darPaso, estaDentro, huella } from './caja.ts';
import type { Examen, IdConjetura } from './conjeturas.ts';
import { examinarUnaVez } from './conjeturas.ts';

export interface Configuracion {
  readonly caja: Caja;
  readonly rebote: boolean;
  /** La frase que se pone a prueba, si la escena es de las de examinar frases. */
  readonly conjetura: IdConjetura | null;
}

export interface Estado {
  /** La caja en t = 0. Al mover una partícula con la mano, cambia. */
  readonly inicial: Caja;
  readonly ahora: Caja;
  readonly t: number;
  readonly rebote: boolean;
  readonly conjetura: IdConjetura | null;
  /** Cuántos de los tres pasos de la demostración se han mirado ya. */
  readonly probados: number;
}

export type Accion =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'poner'; readonly nombre: string; readonly casilla: number }
  | { readonly tipo: 'girar'; readonly nombre: string }
  | { readonly tipo: 'proponer'; readonly conjetura: IdConjetura }
  | { readonly tipo: 'probar' };

export type Suceso =
  | { readonly tipo: 'avanzan'; readonly t: number; readonly nombres: readonly string[] }
  | {
      readonly tipo: 'rebota';
      readonly nombre: string;
      readonly desde: number;
      readonly v: Sentido;
      readonly hasta: number;
    }
  | { readonly tipo: 'se-sale'; readonly nombre: string; readonly casilla: number }
  | { readonly tipo: 'coinciden'; readonly nombres: readonly string[]; readonly casilla: number }
  | {
      readonly tipo: 'se-cruzan';
      readonly nombres: readonly [string, string];
      readonly casillas: readonly [number, number];
    }
  | { readonly tipo: 'mismo-dibujo'; readonly porque: 'sentidos' | 'cambiadas' }
  | { readonly tipo: 'se-repite'; readonly como: number; readonly periodo: number }
  | { readonly tipo: 'puesta'; readonly nombre: string; readonly casilla: number }
  | { readonly tipo: 'girada'; readonly nombre: string; readonly v: Sentido }
  | { readonly tipo: 'ya-estaba'; readonly nombre: string; readonly casilla: number }
  | { readonly tipo: 'no-cabe'; readonly casilla: number; readonly ancho: number }
  | { readonly tipo: 'no-esta'; readonly nombre: string }
  | { readonly tipo: 'propuesta' | 'ya-propuesta'; readonly conjetura: IdConjetura }
  | {
      readonly tipo: 'probado';
      readonly paso: number;
      /** La caja del lector, para decirle qué tiene que cambiar en ella si quiere ver el fallo. */
      readonly inicial: Caja;
      readonly examen: Examen;
      readonly cuando: number | null;
    }
  | { readonly tipo: 'nada-que-probar'; readonly hayFrase: boolean };

export const PASOS_DE_LA_PRUEBA = 3;

/** Todas las filas escritas hasta ahora, la de t = 0 la primera. */
export function hojaDe({ inicial, t, rebote }: Estado): readonly Caja[] {
  const filas = [inicial];
  let actual = inicial;
  for (let paso = 1; paso <= t; paso += 1) {
    actual = darPaso(actual, rebote);
    filas.push(actual);
  }
  return filas;
}

/** Las que antes se han salido de la caja y cuándo, o `null` si siguen todas dentro. */
export function primeraSalida(
  estado: Estado,
): { readonly nombres: readonly string[]; readonly t: number } | null {
  for (const [t, { ancho, particulas }] of hojaDe(estado).entries()) {
    const nombres = particulas.filter(({ x }) => !estaDentro(x, ancho)).map(({ nombre }) => nombre);
    if (nombres.length > 0) return { nombres, t };
  }
  return null;
}

/** El instante en el que esta caja pasa por el contraejemplo, si pasa. */
export function cuandoFalla({ contraejemplo }: Examen, { inicial, rebote }: Estado): number | null {
  if (contraejemplo?.seLlega !== true) return null;
  const hoja = hojaDe({
    inicial,
    ahora: inicial,
    t: 2 * inicial.ancho,
    rebote,
    conjetura: null,
    probados: 0,
  });
  const buscada = huella(contraejemplo.antes);
  return hoja.findIndex((caja) => huella(caja) === buscada) + 1;
}

/** El examen de la frase que hay puesta. */
export const examenDe = ({ conjetura, inicial, rebote }: Estado): Examen | null =>
  conjetura === null ? null : examinarUnaVez(conjetura, inicial, rebote);
