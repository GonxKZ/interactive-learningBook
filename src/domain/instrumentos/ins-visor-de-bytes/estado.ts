/** Lo que guarda el visor de bytes, lo que se le puede pedir y lo que ocurre al pedírselo. */
import type { Orden, TipoDeNumero } from './numeros.ts';

/** Los bytes que hay en la tira. */
export const LARGO = 16;

export const LECTURAS = ['u8', 'u16', 'u32', 'u64', 'f32', 'f64', 'latin-1', 'utf-8'] as const;
export type Lectura = (typeof LECTURAS)[number];

/** Lo que puede hacer el lector con la tira. */
export type AccionSuelta =
  | { readonly tipo: 'leer-como'; readonly como: Lectura }
  | { readonly tipo: 'ordenar'; readonly orden: Orden }
  | { readonly tipo: 'ir-a'; readonly lugar: number }
  | { readonly tipo: 'escribir-byte'; readonly lugar: number; readonly valor: number }
  | { readonly tipo: 'escribir-texto'; readonly texto: string }
  | { readonly tipo: 'escribir-numero'; readonly como: TipoDeNumero; readonly numero: number | bigint }
  /** Leer el texto como Latin-1 y guardar en UTF-8 lo que se ha leído. */
  | { readonly tipo: 'romper' }
  /** Lo contrario: escribir en Latin-1 lo que se lee en UTF-8. */
  | { readonly tipo: 'arreglar' };

export type AccionDelVisor = AccionSuelta | { readonly tipo: 'seguir' };

export interface ConfiguracionDelVisor {
  /** Los primeros bytes de la tira. El resto son ceros. */
  readonly bytes: readonly number[];
  /** Desde qué byte se lee y se escribe. */
  readonly cursor: number;
  readonly orden: Orden;
  readonly como: Lectura;
  /** Lo que hace la escena por su cuenta, paso a paso. */
  readonly guion: readonly AccionSuelta[];
}

export interface EstadoDelVisor extends ConfiguracionDelVisor {
  /** Cuántos pasos del guion se han dado. */
  readonly dados: number;
}

/** Todos llevan ya escrito lo que se cuenta: el texto depende de los bytes de ese momento. */
export interface SucesoDelVisor {
  readonly tipo: AccionDelVisor['tipo'] | 'rechazo';
  readonly texto: string;
}
