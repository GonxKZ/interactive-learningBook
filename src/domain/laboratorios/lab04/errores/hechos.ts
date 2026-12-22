/** Lo que puede pasar al ejecutar una instrucción con cada protección, en datos. */
import type { Ancho, Instruccion } from './programa.ts';

/** De quién es un byte que se toca fuera del bloque propio. */
export type Vecino =
  /** Los datos de otro bloque vivo. */
  | { readonly clase: 'datos'; readonly bloque: string }
  /** Las cuentas que el asignador guarda delante de un bloque. */
  | { readonly clase: 'cabecera'; readonly bloque: string }
  /** Un bloque libre: ahí dentro el asignador guarda enlaces. */
  | { readonly clase: 'libre'; readonly bloque: string }
  /** Sitio que no se ha repartido, o que sobra detrás de un bloque. */
  | { readonly clase: 'nada' };

export type Hecho =
  | {
      readonly tipo: 'entrega';
      readonly variable: string;
      readonly bloque: string;
      readonly bytes: number;
      readonly direccion: number;
      /** Los bloques que ya tuvieron esa dirección, si los hubo. */
      readonly antesDe: readonly string[];
      /** Otro bloque vivo que tiene la misma dirección. */
      readonly alMismoTiempoQue: string | null;
    }
  | { readonly tipo: 'sin-sitio'; readonly variable: string; readonly bytes: number }
  | { readonly tipo: 'libera'; readonly variable: string; readonly bloque: string }
  /** Se libera otra vez el mismo sitio, o el sitio de otro, sin que nadie se dé cuenta. */
  | { readonly tipo: 'libera-de-otro'; readonly variable: string; readonly bloque: string | null }
  | { readonly tipo: 'cabecera-pisada'; readonly variable: string }
  | { readonly tipo: 'libera-nulo'; readonly variable: string }
  | { readonly tipo: 'cuarentena'; readonly variable: string; readonly bloque: string }
  | { readonly tipo: 'copia'; readonly de: string; readonly a: string }
  | { readonly tipo: 'olvida'; readonly variable: string }
  | {
      readonly tipo: 'escribe';
      readonly variable: string;
      readonly desde: number;
      readonly bytes: number;
      /** Lo que ha pisado fuera del bloque que cree tener. */
      readonly pisa: readonly Vecino[];
    }
  | {
      readonly tipo: 'lee';
      readonly variable: string;
      readonly desde: number;
      readonly ancho: Ancho;
      readonly valor: number;
      readonly de: readonly Vecino[];
    }
  | { readonly tipo: 'enlaza'; readonly en: string; readonly variable: string }
  /** Cambia la cuenta de punteros que lleva el bloque. */
  | {
      readonly tipo: 'cuenta';
      readonly variable: string;
      readonly antes: number;
      readonly ahora: number;
      readonly de: readonly Vecino[];
    }
  | { readonly tipo: 'cambia-de-generacion'; readonly hueco: number; readonly generacion: number }
  | { readonly tipo: 'retira-el-hueco'; readonly hueco: number }
  | {
      readonly tipo: 'barrido';
      readonly bloques: readonly string[];
      /** Las variables que llevaban a lo liberado, y los bloques en los que había una copia guardada. */
      readonly anuladas: readonly string[];
      readonly copiasEn: readonly string[];
    }
  | { readonly tipo: 'acaba' };

/** El aviso con el que una protección para el programa. */
export type Aviso =
  | { readonly por: 'zona-roja'; readonly direccion: number; readonly sombra: number }
  | { readonly por: 'liberada'; readonly direccion: number; readonly sombra: number }
  | { readonly por: 'doble-liberacion'; readonly direccion: number }
  | { readonly por: 'libera-lo-que-no-es'; readonly direccion: number }
  | { readonly por: 'fugas'; readonly directas: readonly string[]; readonly indirectas: readonly string[] }
  | { readonly por: 'sin-valor'; readonly bytes: readonly number[] }
  | { readonly por: 'limites'; readonly desde: number; readonly bytes: number }
  | { readonly por: 'sin-etiqueta' }
  /** Toca una dirección que no existe, y el sanitizador recoge la señal del sistema operativo. */
  | { readonly por: 'no-existe'; readonly direccion: number };

export type Final =
  | { readonly clase: 'sigue' }
  /** La protección no hace lo que se le pide, y el programa sigue. */
  | {
      readonly clase: 'niega';
      readonly porque: 'caducado' | 'nulo' | 'no-cabe-en-la-casilla' | 'sin-huecos';
    }
  /** La protección ve el error y para el programa. */
  | { readonly clase: 'avisa'; readonly aviso: Aviso }
  /** Nadie ha visto nada, pero el programa toca una dirección que no existe. */
  | { readonly clase: 'muere'; readonly direccion: number };

export interface Resultado<Estado> {
  readonly estado: Estado;
  readonly hechos: readonly Hecho[];
  readonly final: Final;
}

export const SIGUE: Final = { clase: 'sigue' };

/** Liberar un sitio: el del bloque que la variable cree tener, el de otro o el de nadie. */
export const seLibera = (variable: string, bloque: string | null, propio: string | null): Hecho =>
  bloque !== null && bloque === propio
    ? { tipo: 'libera', variable, bloque }
    : { tipo: 'libera-de-otro', variable, bloque };

/** Copiar un puntero y ponerlo a `NULL` es igual con todas las protecciones: solo cambia lo que se copia. */
export function moverVariable<Valor, Estado extends { readonly variables: Readonly<Record<string, Valor>> }>(
  estado: Estado,
  instruccion: Extract<Instruccion, { tipo: 'copiar' | 'olvidar' }>,
  nulo: Valor,
): Resultado<Estado> {
  const { variables } = estado;
  if (instruccion.tipo === 'olvidar') {
    const { variable } = instruccion;
    return {
      estado: { ...estado, variables: { ...variables, [variable]: nulo } },
      hechos: [{ tipo: 'olvida', variable }],
      final: SIGUE,
    };
  }
  const { de, a } = instruccion;
  return {
    estado: { ...estado, variables: { ...variables, [a]: variables[de] ?? nulo } },
    hechos: [{ tipo: 'copia', de, a }],
    final: SIGUE,
  };
}
