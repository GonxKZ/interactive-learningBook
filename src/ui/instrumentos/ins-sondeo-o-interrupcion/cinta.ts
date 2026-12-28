/** Dónde está cada paquete y cómo se reparte la regla del tiempo. */
import {
  avisa,
  CAPACIDAD,
  DURACION,
  haTerminado,
  tareaDe,
} from '#dominio/instrumentos/ins-sondeo-o-interrupcion/maquina.ts';
import type { Estado, Tarea } from '#dominio/instrumentos/ins-sondeo-o-interrupcion/maquina.ts';

/** Lo que se ve venir: dieciséis microsegundos de cable. */
export const A_LA_VISTA = 64;

export interface PorLlegar {
  readonly numero: number;
  /** Lo que le falta, de 0 (está entrando en la tarjeta) a 1 (acaba de asomar). Si ya ha llegado, menos de 0. */
  readonly lejos: number;
  /** Lo que le faltaba en el paso anterior. */
  readonly antes: number;
}

/** Los paquetes que vienen por el cable, del más cercano al más lejano. Delante van los que han llegado en este paso. */
export function porLlegar(estado: Estado, anterior: Estado | null = null): readonly PorLlegar[] {
  const { ahora, configuracion } = estado;
  const { ahora: deAntes, llegados } = anterior ?? estado;
  const leFalta = (numero: number, desde: number): number =>
    (numero * configuracion.cada - desde) / A_LA_VISTA;
  const vienen: PorLlegar[] = [];
  for (let numero = llegados + 1; leFalta(numero, ahora) <= 1; numero += 1) {
    if (numero * configuracion.cada > DURACION) break;
    vienen.push({ numero, lejos: leFalta(numero, ahora), antes: leFalta(numero, deAntes) });
  }
  return vienen;
}

/** Un paquete en su sitio de la bandeja. */
export interface Puesto {
  readonly numero: number;
  /** En qué momento del paso se le ve ahí, de 0 a 1. */
  readonly desde: number;
}

/** Los paquetes que se pasan al núcleo aparecen cuando acaban de subir. */
const AL_LLEGAR = 0.95;

/** Los ocho sitios de una bandeja, con el paquete que hay en cada uno. El más viejo va primero. */
export function enLaBandeja(
  de: 'enElAparato' | 'enElNucleo',
  estado: Estado,
  anterior: Estado | null = null,
): readonly (Puesto | null)[] {
  const { cada } = estado.configuracion;
  const aparece = (llegada: number): number => {
    if (anterior === null || anterior[de].includes(llegada)) return 0;
    if (de === 'enElNucleo') return AL_LLEGAR;
    return (llegada - anterior.ahora) / Math.max(1, estado.ahora - anterior.ahora);
  };
  return Array.from({ length: CAPACIDAD }, (_, lugar) => {
    const llegada = estado[de][lugar];
    return llegada === undefined ? null : { numero: llegada / cada, desde: aparece(llegada) };
  });
}

/** En qué anda la campana de la tarjeta. */
export type Avisos = 'avisa' | 'encendidos' | 'callados' | 'apagados';

export function comoEstanLosAvisos(estado: Estado): Avisos {
  if (estado.configuracion.estrategia === 'sondeo') return 'apagados';
  if (estado.preguntando) return 'callados';
  return avisa(estado) ? 'avisa' : 'encendidos';
}

/** Quién tiene ahora el procesador, y para qué. */
export type Ocupacion = Tarea | 'ceder' | 'fin';

export function ocupacionDe(estado: Estado): Ocupacion {
  if (haTerminado(estado)) return 'fin';
  const tarea = tareaDe(estado);
  return tarea === 'calcular' && estado.preguntando ? 'ceder' : tarea;
}

export const loTienenLosProgramas = (ocupacion: Ocupacion): boolean =>
  ocupacion === 'calcular' || ocupacion === 'ceder' || ocupacion === 'fin';

/** Lo que gasta el núcleo, en el orden en que se apila desde el final de la regla. */
export const DEL_NUCLEO = ['entrar', 'preguntar', 'tratar'] as const satisfies readonly Tarea[];

export interface Trozo {
  readonly tarea: Tarea;
  /** Dónde empieza y cuánto mide, en partes de la regla entera. */
  readonly desde: number;
  readonly mide: number;
}

/**
 * La regla mide toda la partida. Los programas la van llenando desde el principio, y el núcleo, desde el final. Cuando
 * se acaba el tiempo se han encontrado, y la raya que los separa es el reparto.
 */
export function regla({ tiempo }: Estado): readonly Trozo[] {
  let final = DURACION;
  const suyos = DEL_NUCLEO.map((tarea) => {
    final -= tiempo[tarea];
    return { tarea, desde: final / DURACION, mide: tiempo[tarea] / DURACION };
  });
  return [{ tarea: 'calcular', desde: 0, mide: tiempo.calcular / DURACION }, ...suyos];
}
