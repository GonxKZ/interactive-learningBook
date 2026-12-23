import type { Esquema, Fallo, NombreDeTramo, Operacion, Programa, Traduccion, Zona } from './reparto.ts';

export interface Configuracion {
  readonly esquema: Esquema;
  /** Solo cuenta con una base y un límite. Sin él, el procesador suma y no pregunta. */
  readonly conLimite: boolean;
  readonly programas: readonly Programa[];
  /** Lo que irá ocurriendo si nadie interviene. */
  readonly guion: readonly Orden[];
}

/** Lo que puede pedir el lector, y también lo que va en un guion. */
export type Orden =
  | { readonly tipo: 'cargar'; readonly programa: string }
  | { readonly tipo: 'descargar'; readonly programa: string }
  | {
      readonly tipo: 'acceder';
      readonly programa: string;
      readonly direccion: number;
      readonly operacion: Operacion;
    }
  /** Copia un programa a otro hueco y le cambia la base. */
  | { readonly tipo: 'mudar'; readonly programa: string }
  /** Baja todo lo que tenga hueco debajo, un trozo en cada paso. */
  | { readonly tipo: 'compactar' };

export type Accion =
  | Orden
  /** El paso siguiente de lo que está a medias. */
  | { readonly tipo: 'seguir' }
  /** La primera orden que queda en el guion. */
  | { readonly tipo: 'guion' };

export type Fase = 'elegir' | 'comprobar' | 'sumar' | 'hecho' | 'excepcion';

export interface Acceso extends Omit<Traduccion, 'fallo'> {
  readonly programa: string;
  readonly direccion: number;
  readonly operacion: Operacion;
  readonly fase: Fase;
  readonly fallo: Fallo | null;
  /** De quién es el byte al que ha llegado; `null` si no es de nadie o si no ha llegado a ninguno. */
  readonly cae: string | null;
}

/** Un trozo con un hueco justo debajo, y dónde empieza ese hueco. */
export interface Bajada {
  readonly zona: Zona;
  readonly hasta: number;
}

export type Tarea =
  /** `puestos` es cuántos trozos del programa ya están en la RAM. */
  | { readonly tipo: 'cargar'; readonly programa: string; readonly puestos: number }
  | { readonly tipo: 'acceder' }
  | { readonly tipo: 'compactar'; readonly copiados: number; readonly siguiente: Bajada };

export interface Estado {
  readonly esquema: Esquema;
  readonly conLimite: boolean;
  readonly programas: readonly Programa[];
  readonly zonas: readonly Zona[];
  readonly guion: readonly Orden[];
  /** Lo que está a medias. Mientras no acabe, no empieza otra cosa. */
  readonly tarea: Tarea | null;
  /** El último acceso, terminado o no. */
  readonly acceso: Acceso | null;
  /** Programas que se han querido cargar y no han cabido. Puede que ahora sí quepan. */
  readonly rechazados: readonly string[];
  /** Bytes que se han copiado para mover cosas de sitio. */
  readonly copiados: number;
}

export type Motivo =
  | 'no-existe'
  | 'ya-cargado'
  | 'sin-cargar'
  | 'direccion'
  | 'ocupado'
  | 'sin-sitio'
  | 'no-hace-falta'
  /** Con páginas, los huecos separados no estorban. */
  | 'huecos-sueltos'
  | 'nada-pendiente';

export type Suceso =
  | {
      readonly tipo: 'empieza';
      readonly programa: string;
      readonly esquema: Esquema;
      /** KiB de cada trozo o, con páginas, marcos de cada tramo. */
      readonly pide: readonly number[];
    }
  | {
      readonly tipo: 'coloca';
      readonly programa: string;
      readonly tramo: Zona['tramo'];
      readonly bases: readonly number[];
      readonly tamano: number;
      readonly paginas: readonly number[];
    }
  | { readonly tipo: 'cargado'; readonly programa: string; readonly usados: number; readonly tiene: number }
  | {
      readonly tipo: 'no-cabe';
      readonly programa: string;
      readonly tramo: Zona['tramo'];
      readonly pide: number;
      readonly libre: number;
      readonly mayorHueco: number;
      /** Bytes de este programa que ya estaban puestos y se quitan. */
      readonly quita: number;
    }
  /** Con páginas se sabe antes de empezar, porque basta con contar. */
  | {
      readonly tipo: 'faltan-marcos';
      readonly programa: string;
      readonly pide: number;
      readonly hay: number;
    }
  | { readonly tipo: 'descarga'; readonly programa: string; readonly libera: number }
  | {
      readonly tipo: 'pide';
      readonly programa: string;
      readonly direccion: number;
      readonly operacion: Operacion;
    }
  | {
      readonly tipo: 'elige';
      readonly programa: string;
      readonly direccion: number;
      readonly trozo: NombreDeTramo | number | null;
      readonly desplazamiento: number;
    }
  | {
      readonly tipo: 'pasa';
      readonly programa: string;
      readonly direccion: number;
      readonly operacion: Operacion;
      readonly trozo: Traduccion['trozo'];
      readonly desplazamiento: number;
      readonly limite: number;
    }
  | {
      readonly tipo: 'excepcion';
      readonly programa: string;
      readonly direccion: number;
      readonly operacion: Operacion;
      readonly trozo: Traduccion['trozo'];
      readonly desplazamiento: number;
      readonly limite: number | null;
      readonly fallo: Fallo;
    }
  | {
      readonly tipo: 'llega';
      readonly programa: string;
      readonly trozo: Traduccion['trozo'];
      readonly base: number;
      readonly limite: number;
      readonly desplazamiento: number;
      readonly fisica: number;
      readonly cae: string | null;
    }
  | {
      readonly tipo: 'muda';
      readonly programa: string;
      readonly de: number;
      readonly a: number;
      readonly copia: number;
    }
  | {
      readonly tipo: 'baja';
      readonly programa: string;
      readonly tramo: Zona['tramo'];
      readonly de: number;
      readonly a: number;
      readonly copia: number;
    }
  | { readonly tipo: 'compactado'; readonly copiados: number; readonly libre: number }
  | { readonly tipo: 'no-procede'; readonly motivo: Motivo; readonly programa: string | null };
