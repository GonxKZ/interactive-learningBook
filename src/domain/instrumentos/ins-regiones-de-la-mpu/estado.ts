import type { RegionDeMpu } from '#dominio/cortex-m/mpu.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';

/** Dónde empiezan la caja y `quietas`, y desde dónde crece la pila hacia abajo. */
export interface Sitios {
  readonly caja: number;
  readonly quietas: number;
  readonly pila: number;
}

export interface Configuracion extends Sitios {
  /** La única región de la MPU; sin ella, la MPU está apagada. */
  readonly guardia: RegionDeMpu | null;
}

export type Fase =
  | { readonly tipo: 'llenar' | 'guardar' | 'contar' | 'fin' }
  /** Los puntos se borran de abajo arriba: `desde` es la próxima dirección. */
  | { readonly tipo: 'borrar'; readonly desde: number }
  /** `desde` es la próxima partícula. */
  | { readonly tipo: 'dibujar'; readonly desde: number };

export interface Fallo {
  /**
   * `mpu`: la región no lo permite. `nadie`: en esa dirección no hay memoria. `vuelta`: la dirección de
   * vuelta que estaba en la pila ya no es la que se guardó.
   */
  readonly clase: 'mpu' | 'nadie' | 'vuelta';
  readonly direccion: number;
  /** Cuántas partículas habían cambiado ya de valor. */
  readonly estropeadas: number;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly fase: Fase;
  /** Los bytes de la SRAM en hexadecimal, dos cifras cada uno. Donde no se sabe qué hay, dos puntos medios. */
  readonly sram: string;
  readonly fallo: Fallo | null;
  /** Las partículas quietas que ha contado `main`, si ha llegado. */
  readonly cuenta: number | null;
}

export type Colocable = keyof Sitios;

export type Accion =
  | { readonly tipo: 'avanzar' }
  | { readonly tipo: 'colocar'; readonly que: Colocable; readonly en: number }
  | { readonly tipo: 'poner-region'; readonly base: number; readonly tamano: number }
  | { readonly tipo: 'quitar-region' };

export type DefectoDeSitio = 'mal-alineado' | 'fuera' | 'se-pisan' | 'pila-encima';

export type Rechazo = DefectoDeSitio | 'tamano' | 'alineacion' | 'tapa-el-programa' | 'no-hay-region';

/** Qué variable o qué registros había en las direcciones que se acaban de escribir. */
export type Pisado = 'caja' | 'quietas' | 'registros' | null;

export type Hecho =
  | { readonly tipo: 'llena'; readonly particulas: number }
  | { readonly tipo: 'guarda'; readonly en: number }
  | { readonly tipo: 'borra'; readonly desde: number; readonly cuantos: number; readonly pisa: Pisado }
  | {
      readonly tipo: 'dibuja';
      /** La primera y la última partícula de este paso. */
      readonly desde: number;
      readonly hasta: number;
      /** Dónde ha caído el punto de la última. */
      readonly direccion: number;
      readonly pisa: Pisado;
    }
  | { readonly tipo: 'cuenta'; readonly quietas: number }
  | { readonly tipo: 'falla'; readonly fallo: Fallo }
  | { readonly tipo: 'coloca'; readonly que: Colocable; readonly en: number }
  | { readonly tipo: 'pone-region'; readonly region: RegionDeMpu }
  | { readonly tipo: 'quita-region' }
  | { readonly tipo: 'rechaza'; readonly por: Rechazo }
  | { readonly tipo: 'acabado' };

/** Un hecho y las piezas que ya no están como estaban. */
export type Suceso = Hecho & { readonly piezas: readonly IdPieza[] };
