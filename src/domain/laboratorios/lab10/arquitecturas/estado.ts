/**
 * El estado de la mesa de las arquitecturas: qué se elige antes de empezar, qué cambia mientras los
 * programas corren y qué puede ocurrir.
 */
import type { ClaseDeParticula } from '../../../particulas/clases.ts';
import { crearCache } from '../../lab02/comun/cache.ts';
import type { EstadoDeCache } from '../../lab02/comun/cache.ts';
import { recordar } from '../comun/recordar.ts';
import { claveDeMundo, disponer, PROGRAMAS } from './disposicion.ts';
import type { Disposicion, IdPrograma, Mundo, Sistema } from './disposicion.ts';
import type { NivelDeZen4 } from './pisada.ts';
import { ordenDePartida } from './empujones.ts';
import type { Orden } from './empujones.ts';
import { cargar, palabraEn } from './programas.ts';
import type { Memoria } from './programas.ts';
import { cacheEnMiniatura, RASTRO_VACIO } from './rastro.ts';
import type { Rastro } from './rastro.ts';

/** Qué pasa en cada paso si nadie toca nada. */
export type Ritmo = 'fotograma' | 'visita' | 'duplicar';

export interface Configuracion extends Mundo {
  /** El programa que se mira al empezar. */
  readonly primero: IdPrograma;
  /** Si hay un sexto programa que junta el ECS con los objetos. */
  readonly conMezcla: boolean;
  readonly ritmo: Ritmo;
  /** Cuántos fotogramas o duplicaciones se dan antes de parar. */
  readonly pasos: number;
  /** Lo que guarda la L1 en miniatura. La L2 es 32 veces mayor, como en un Zen 4. */
  readonly bytesDeL1: number;
}

export interface ProgramaEnMarcha {
  readonly programa: IdPrograma;
  readonly memoria: Memoria;
  /** En qué orden recorre las partículas quien calcula los empujones. */
  readonly orden: Orden;
  readonly cache: EstadoDeCache;
  /** Lo que ha tocado en el último fotograma, o en lo que lleva del que está haciendo. */
  readonly rastro: Rastro;
}

export interface Estado {
  readonly configuracion: Configuracion;
  /** Fotogramas terminados por todos los programas. */
  readonly fotograma: number;
  /** Visitas que lleva el programa que se mira en un fotograma a medias; `null` si no hay ninguno. */
  readonly visita: number | null;
  readonly mirado: IdPrograma;
  readonly programas: readonly ProgramaEnMarcha[];
  /** Con cuántas partículas se cuentan las líneas en la escala de la caché. */
  readonly poblacion: number;
  readonly duplicaciones: number;
}

export type Accion =
  /** Mover todas las partículas una vez, o terminar el fotograma empezado. */
  | { readonly tipo: 'fotograma' }
  /** Una vuelta del bucle del programa que se mira. */
  | { readonly tipo: 'visita' }
  | { readonly tipo: 'mirar'; readonly programa: IdPrograma }
  | { readonly tipo: 'duplicar' }
  | { readonly tipo: 'reducir' };

interface Recuento {
  readonly programa: IdPrograma;
  readonly lineas: number;
}

export type Suceso =
  | {
      readonly tipo: 'fotograma';
      readonly numero: number;
      readonly cuantas: number;
      readonly iguales: boolean;
    }
  | (Recuento & {
      readonly tipo: 'recorrido';
      readonly fallos: number;
      readonly bytes: number;
      readonly otros: readonly Recuento[];
    })
  | {
      readonly tipo: 'visita';
      readonly programa: IdPrograma;
      readonly sistema: Sistema;
      readonly particula: number;
      readonly clase: ClaseDeParticula;
      readonly cambia: boolean;
      readonly lineas: number;
      readonly deL2: number;
      readonly deMemoria: number;
    }
  | (Recuento & {
      readonly tipo: 'mirado';
      readonly bytes: number;
      /** Había un fotograma empezado, y se ha acabado antes de cambiar. */
      readonly aMedias: boolean;
    })
  | { readonly tipo: 'ya-se-mira'; readonly programa: IdPrograma }
  | { readonly tipo: 'no-esta'; readonly programa: IdPrograma }
  | {
      readonly tipo: 'poblacion';
      readonly cuantas: number;
      readonly programas: readonly (Recuento & { readonly nivel: NivelDeZen4 })[];
    }
  | { readonly tipo: 'sin-mas-poblacion'; readonly cuantas: number };

export const LIMITES = {
  cuantas: { minimo: 1, maximo: 96 },
  bytesFrios: { minimo: 0, maximo: 128 },
  poblacion: { minimo: 64, maximo: 2 ** 21 },
  pasos: { minimo: 1, maximo: 240 },
  tamanosDeL1: [512, 1024, 2048, 4096],
} as const;

const acotar = (valor: number, { minimo, maximo }: { minimo: number; maximo: number }): number =>
  Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, Math.round(valor))) : minimo;

/** La misma configuración con cada número dentro de lo que se puede simular. */
function ajustar(configuracion: Configuracion): Configuracion {
  const { cuantas, bytesFrios, pasos, semilla, bytesDeL1, conMezcla, primero } = configuracion;
  return {
    ...configuracion,
    cuantas: acotar(cuantas, LIMITES.cuantas),
    bytesFrios: Math.floor(acotar(bytesFrios, LIMITES.bytesFrios) / 4) * 4,
    pasos: acotar(pasos, LIMITES.pasos),
    semilla: Number.isFinite(semilla) ? semilla >>> 0 : 0,
    bytesDeL1: LIMITES.tamanosDeL1.find((uno) => uno === bytesDeL1) ?? 1024,
    primero: primero === 'mezcla' && !conMezcla ? 'ecs' : primero,
  };
}

/** Dónde está todo en cada programa. No cambia mientras corren, así que se calcula una vez por mundo. */
export const disposicionDe: (mundo: Mundo, programa: IdPrograma) => Disposicion = recordar(
  (mundo: Mundo, programa: IdPrograma) => `${programa} ${claveDeMundo(mundo)}`,
  (mundo: Mundo, programa: IdPrograma) => disponer(programa, mundo),
);

export function iniciar(pedida: Configuracion): Estado {
  const configuracion = ajustar(pedida);
  const cache = crearCache(cacheEnMiniatura(configuracion.bytesDeL1));
  return {
    configuracion,
    fotograma: 0,
    visita: null,
    mirado: configuracion.primero,
    programas: PROGRAMAS.filter((programa) => programa !== 'mezcla' || configuracion.conMezcla).map(
      (programa) => ({
        programa,
        memoria: cargar(disposicionDe(configuracion, programa), configuracion),
        orden: ordenDePartida(configuracion.cuantas),
        cache,
        rastro: RASTRO_VACIO,
      }),
    ),
    poblacion: LIMITES.poblacion.minimo,
    duplicaciones: 0,
  };
}

/** Los bits de las partículas de un programa, para compararlos con los de otro. */
function bitsDeParticulas({ configuracion }: Estado, { programa, memoria }: ProgramaEnMarcha) {
  const disposicion = disposicionDe(configuracion, programa);
  return disposicion.fichas.flatMap(({ quietos, x, y, vx, vy, brillo }) =>
    [quietos[0]?.direccion ?? x, x, y, vx, vy, brillo].map((donde) => palabraEn(disposicion, memoria, donde)),
  );
}

/** ¿Guardan estos programas las mismas partículas, bit a bit? */
export function coinciden(estado: Estado, programas: readonly ProgramaEnMarcha[]): boolean {
  const [primero = [], ...otros] = programas.map((uno) => bitsDeParticulas(estado, uno));
  return otros.every((bits) => bits.every((palabra, lugar) => palabra === primero[lugar]));
}
