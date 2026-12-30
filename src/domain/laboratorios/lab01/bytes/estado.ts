/** El estado de la mesa `bytes`: una tira de 16 bytes, unas variables y un programa que copia entre ellas. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Huella, Regla, Suelto } from './norma.ts';
import type { Tipo } from './tipos.ts';

export const LARGO = 16;

/** Por qué extremo empieza la máquina a guardar un número de varios bytes. */
export type Orden = 'little' | 'big';

/** Copiar los bytes, o mirar la tira a través de un puntero de otro tipo. */
export type Acceso = 'memcpy' | 'puntero';
/** Armar el número a mano: el primer byte de la tira es el más importante, o el menos. */
export type AMano = 'primero-el-mas' | 'primero-el-menos';

export type Linea =
  /** `uint32_t x = 0x01234567;` */
  | { readonly clase: 'declara'; readonly nombre: string; readonly tipo: Tipo; readonly texto: string }
  /** `memcpy(p, &x, sizeof x);` o `*(uint32_t *)p = x;` */
  | { readonly clase: 'guarda'; readonly nombre: string; readonly en: number; readonly como: Acceso }
  /** `memcpy(p, "HOLA", 4);` */
  | { readonly clase: 'copia'; readonly en: number; readonly bytes: readonly number[] }
  /** `memcpy(&y, p, sizeof y);`, `y = *(uint32_t *)p;` o la suma de los bytes desplazados. */
  | {
      readonly clase: 'lee';
      readonly nombre: string;
      readonly tipo: Tipo;
      readonly en: number;
      readonly como: Acceso | AMano;
    }
  /** `x = htons(x);` */
  | { readonly clase: 'a-red'; readonly nombre: string };

export interface ConfiguracionDeBytes {
  /** La dirección del primer byte de la tira. */
  readonly direccion: number;
  readonly orden: Orden;
  readonly lineas: readonly Linea[];
  /** El byte desde el que se leen a la vez todos los tipos. */
  readonly mirando: number;
}

export interface Celda {
  readonly valor: number;
  readonly huella: Huella;
  /** Lo que dejó ahí el programa. Es otra cosa si el lector ha cambiado después algún bit. */
  readonly escrito: number;
}

export interface VariableDeBytes {
  readonly nombre: string;
  readonly tipo: Tipo;
  readonly patron: bigint;
  /** Qué bytes suyos ya tienen valor, contando desde el menos importante. */
  readonly llegados: readonly boolean[];
}

export interface EstadoDeBytes extends ConfiguracionDeBytes {
  readonly linea: number;
  /** Bytes que ya se han movido en la línea que toca. */
  readonly hechos: number;
  readonly memoria: readonly Celda[];
  readonly variables: readonly VariableDeBytes[];
  /** Qué regla de C se ha aplicado en cada línea; `null` si no toca la memoria o no se ha acabado. */
  readonly reglas: readonly (Regla | null)[];
}

export type AccionDeBytes =
  | { readonly tipo: 'paso' }
  | { readonly tipo: 'terminar-linea' }
  | { readonly tipo: 'reiniciar' }
  | { readonly tipo: 'cambiar-orden'; readonly orden: Orden }
  | { readonly tipo: 'escribir'; readonly linea: number; readonly texto: string }
  | { readonly tipo: 'cambiar-tipo'; readonly linea: number; readonly nuevo: Tipo }
  | { readonly tipo: 'mover'; readonly linea: number; readonly en: number }
  | { readonly tipo: 'cambiar-acceso'; readonly linea: number; readonly como: Acceso | AMano }
  | { readonly tipo: 'alternar-bit'; readonly byte: number; readonly bit: number }
  | { readonly tipo: 'mirar'; readonly en: number };

type LineaDe<Clase extends Linea['clase']> = Extract<Linea, { clase: Clase }>;

type Hecho =
  | {
      readonly tipo: 'byte-guardado';
      readonly linea: LineaDe<'guarda'>;
      readonly con: Tipo;
      readonly direccion: number;
      readonly valor: number;
      /** Qué byte de la variable es, contando desde el menos importante. */
      readonly peso: number;
      readonly de: number;
    }
  | {
      readonly tipo: 'byte-copiado';
      readonly linea: LineaDe<'copia'>;
      readonly direccion: number;
      readonly valor: number;
    }
  | {
      readonly tipo: 'byte-leido';
      readonly linea: LineaDe<'lee'>;
      readonly orden: Orden;
      readonly direccion: number;
      readonly valor: number;
      readonly peso: number;
      readonly de: number;
    }
  | { readonly tipo: 'declarada'; readonly variable: VariableDeBytes; readonly texto: string }
  | { readonly tipo: 'leida'; readonly variable: VariableDeBytes }
  | {
      readonly tipo: 'a-red';
      readonly orden: Orden;
      readonly antes: VariableDeBytes;
      readonly despues: VariableDeBytes;
    }
  | {
      readonly tipo: 'norma';
      readonly regla: Regla;
      readonly con: Tipo | null;
      readonly direccion: number;
      readonly lee: boolean;
      /** Con qué se habían escrito los bytes que se leen. */
      readonly habia: Tipo | Suelto | null;
    }
  | { readonly tipo: 'orden-elegido'; readonly orden: Orden }
  | { readonly tipo: 'linea-cambiada'; readonly linea: Linea }
  | {
      readonly tipo: 'bit-cambiado';
      readonly direccion: number;
      readonly bit: number;
      readonly valor: number;
    }
  | { readonly tipo: 'mirando'; readonly direccion: number }
  | { readonly tipo: 'desde-el-principio' }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

export type SucesoDeBytes = Hecho & { readonly piezas?: readonly IdPieza[] };
export type HechoDeBytes = Hecho;
