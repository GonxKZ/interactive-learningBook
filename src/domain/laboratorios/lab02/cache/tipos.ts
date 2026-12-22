/** El estado de la mesa `lab02/cache`: qué se elige al empezar, qué cambia y qué puede hacer el lector. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type {
  ClaseDeFallo,
  ConfiguracionDeCache,
  EstadoDeCache,
  Procedencia,
  SucesoDeCache,
} from '../comun/cache.ts';
import type { Datos } from './datos.ts';
import type { Efecto, Programa } from './programas.ts';

/** Un programa con su propia caché. Con varios, cada uno corre en la suya y se comparan. */
export interface CarrilConfigurado {
  /** Cómo se llama cuando hay más de uno: «Por filas». */
  readonly nombre: string;
  readonly cache: ConfiguracionDeCache;
  readonly programa: Programa;
}

/** Cuánto avanza la simulación sola en cada paso: un movimiento, un acceso entero o una vuelta del bucle. */
export type Ritmo = 'movimiento' | 'acceso' | 'vuelta';

export interface ConfiguracionDeMesa {
  readonly carriles: readonly [CarrilConfigurado, ...CarrilConfigurado[]];
  readonly ritmo: Ritmo;
  /** Ciclos hasta tener un dato que está en cada nivel, y al final los de la memoria. */
  readonly latencias: readonly [number, number, ...number[]];
  /** Si se enseña la caché gemela, sin conjuntos, con la que se decide la clase de cada fallo. */
  readonly gemela: boolean;
}

/** Lo que se le pide a la caché: un acceso del programa o uno del lector. */
export interface Peticion {
  readonly tipo: 'lectura' | 'escritura';
  readonly direccion: number;
  readonly bytes: number;
  /** El dato del programa que está ahí, por su posición; `null` si no hay ninguno. */
  readonly celda: number | null;
  /** Qué hace el programa con el dato; `null` si lo pide el lector. */
  readonly efecto: Efecto | null;
  /** Lo que se va a escribir. */
  readonly valor: number | null;
}

/** El acceso que se está resolviendo, movimiento a movimiento. */
export interface AccesoEnCurso {
  readonly peticion: Peticion;
  /** Lo que falta por ocurrir, en orden. */
  readonly pendientes: readonly SucesoDeCache[];
  /** Dónde estaba el dato: el nivel que lo tenía o la memoria. */
  readonly desde: Procedencia;
  readonly clase: ClaseDeFallo | null;
}

export type Marca = 'acierto' | ClaseDeFallo;

export interface AccesoTerminado {
  readonly peticion: Peticion;
  readonly marca: Marca;
  readonly desde: Procedencia;
  /** Lo que ha recibido el núcleo, y lo último que se había escrito ahí. Tienen que ser iguales. */
  readonly leido: number | null;
  readonly esperado: number | null;
}

export interface EstadoDeCarril {
  /** Accesos del programa que ya han empezado. */
  readonly empezados: number;
  readonly enCurso: AccesoEnCurso | null;
  readonly ultimo: AccesoTerminado | null;
  readonly cache: EstadoDeCache;
  readonly datos: Datos;
  /** Lo último que se ha escrito en cada dato, esté donde esté la copia buena. */
  readonly escrito: readonly number[];
  /** Los registros del núcleo: la suma que lleva y el último dato que guardó. */
  readonly suma: number;
  readonly guardado: number;
  /** Cómo fue cada acceso, en orden. */
  readonly marcas: readonly Marca[];
  readonly ciclos: number;
}

export interface EstadoDeMesa {
  readonly configuracion: ConfiguracionDeMesa;
  readonly carriles: readonly EstadoDeCarril[];
}

export type AccionDeMesa =
  /** Lo que haga la simulación, al ritmo que se diga. */
  | { readonly tipo: Ritmo }
  /** El lector lee el byte que quiera. */
  | { readonly tipo: 'leer'; readonly carril: number; readonly direccion: number }
  /** El lector escribe en el dato del programa que esté en esa dirección. */
  | {
      readonly tipo: 'escribir';
      readonly carril: number;
      readonly direccion: number;
      readonly valor: number;
    };

/**
 * Lo que ha pasado en un paso. La frase se escribe aquí, donde se sabe todo; `movimientos` dice qué línea
 * ha ido de dónde a dónde, para que el dibujo la mueva.
 */
export interface SucesoDeMesa {
  readonly tipo: 'peticion' | 'movimiento' | 'acceso' | 'vuelta' | 'no-procede';
  readonly carril: number | null;
  readonly texto: string;
  readonly movimientos: readonly SucesoDeCache[];
  readonly piezas: readonly IdPieza[];
}
