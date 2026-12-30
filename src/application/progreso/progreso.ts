/**
 * Lo que el dispositivo recuerda de la lectura: por dónde ibas, qué apostaste, qué apuntaste. Se guarda
 * en el navegador del lector y no sale de él.
 */
import type { IdCapitulo, IdSeccion } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';

/** Instante en milisegundos, como los da el reloj del navegador. */
export type Instante = number;

export type Marca =
  /** Apartado leído entero. */
  | { readonly clase: 'leido'; readonly elemento: `seccion:${IdSeccion}`; readonly cuando: Instante }
  /** Último punto de lectura de un capítulo, para poder seguir otro día. */
  | {
      readonly clase: 'posicion';
      readonly elemento: `capitulo:${IdCapitulo}`;
      /** Lo que va detrás de la almohadilla en el identificador de su sección. */
      readonly apartado: string;
      /** El título que tenía delante y cuántos bloques había desde él, por si cambia lo de antes. */
      readonly titulo?: string;
      readonly tras?: number;
      readonly cuando: Instante;
    }
  /** Lo que el lector apostó antes de ver la respuesta. */
  | {
      readonly clase: 'apuesta';
      readonly elemento: `prediccion:${string}` | `mito:${number}`;
      /** El texto que eligió, tal como lo leyó: las opciones pueden cambiar de orden o de redacción. */
      readonly opcion: string;
      readonly acierto: boolean;
      readonly cuando: Instante;
    }
  | {
      readonly clase: 'ejercicio';
      readonly elemento: `ejercicio:${string}`;
      readonly resuelto: boolean;
      readonly cuando: Instante;
    }
  | {
      readonly clase: 'nota';
      readonly elemento: Elemento;
      readonly texto: string;
      readonly cuando: Instante;
    }
  | { readonly clase: 'marcador'; readonly elemento: Elemento; readonly cuando: Instante };

export type ClaseDeMarca = Marca['clase'];

/** Hay como mucho una marca de cada clase por elemento: guardar otra sustituye la anterior. */
export interface AlmacenDeProgreso {
  readonly todas: () => Promise<readonly Marca[]>;
  readonly guardar: (marca: Marca) => Promise<void>;
  readonly quitar: (clase: ClaseDeMarca, elemento: Elemento) => Promise<void>;
  readonly vaciar: () => Promise<void>;
  /** Falso si no se ha podido leer lo guardado: puede haber más de lo que dice `todas`. */
  readonly completo: () => Promise<boolean>;
}

export interface Avance {
  readonly leidas: number;
  readonly total: number;
}

/** Cuántos de estos apartados se han leído. Los leídos que ya no existen no cuentan. */
export function avanceEn(secciones: readonly IdSeccion[], marcas: readonly Marca[]): Avance {
  const leidas = new Set(marcas.flatMap((marca) => (marca.clase === 'leido' ? [marca.elemento] : [])));
  return {
    leidas: secciones.filter((seccion) => leidas.has(`seccion:${seccion}`)).length,
    total: secciones.length,
  };
}

/** El sitio más reciente en el que se dejó de leer, para ofrecer seguir desde ahí. */
export function dondeSeguir(marcas: readonly Marca[]): IdSeccion | null {
  let ultima: Extract<Marca, { clase: 'posicion' }> | null = null;
  for (const marca of marcas) {
    if (marca.clase === 'posicion' && (ultima === null || marca.cuando > ultima.cuando)) ultima = marca;
  }
  return ultima === null ? null : `${ultima.elemento.slice('capitulo:'.length)}#${ultima.apartado}`;
}
