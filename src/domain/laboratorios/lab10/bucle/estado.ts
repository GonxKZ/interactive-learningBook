/**
 * El estado de la mesa del bucle: una máquina con su reloj y su pantalla, y el programa que da pasos.
 *
 * El reloj de la máquina va en microsegundos enteros. El programa lo lee en segundos, con `double`, como
 * lo haría en C++.
 */
import { EN_LA_SALIDA } from './fisica.ts';
import type { Contacto, Cuerpo, IdNivel } from './fisica.ts';

/** Qué hace el bucle con el tiempo que ha pasado desde el fotograma anterior. */
export type Politica =
  /** Un paso siempre igual en cada fotograma, sin mirar el reloj. */
  | 'atado'
  /** Un paso por fotograma, tan largo como lo que haya pasado. */
  | 'variable'
  /** Trozos de un paso como mucho, y el último, de lo que sobre. */
  | 'semifijo'
  /** Pasos siempre iguales; lo que sobra se guarda para el fotograma siguiente. */
  | 'fijo'
  /** Como el fijo, y se dibuja un punto intermedio entre los dos últimos pasos. */
  | 'interpolado';

export const POLITICAS = [
  'atado',
  'variable',
  'semifijo',
  'fijo',
  'interpolado',
] as const satisfies readonly Politica[];

/** Un fotograma que tarda más de la cuenta: se carga una textura, el sistema hace otra cosa. */
export interface Tiron {
  readonly desde: number;
  readonly dura: number;
}

export interface Configuracion {
  readonly politica: Politica;
  readonly nivel: IdNivel;
  /** Lo que dura un paso de la física, en segundos. El variable no lo usa. */
  readonly paso: number;
  /** Veces por segundo que la pantalla enseña una imagen. */
  readonly hercios: number;
  /** Microsegundos que tarda el procesador en dar un paso y en dibujar. */
  readonly costeDelPaso: number;
  readonly costeDeDibujar: number;
  /** El mayor tiempo entre fotogramas que el bucle se cree, en segundos; `null`, sin tope. */
  readonly tope: number | null;
  readonly tirones: readonly Tiron[];
  /** Cuándo se pulsa la tecla de saltar, en microsegundos. */
  readonly teclas: readonly number[];
  /** Cuándo se acaba la partida: no se empieza ningún fotograma después. */
  readonly hasta: number;
}

export interface Paso {
  readonly numero: number;
  readonly dt: number;
  readonly salta: boolean;
  readonly cuerpo: Cuerpo;
}

export interface Fotograma {
  readonly numero: number;
  /** Cuándo ha leído el reloj, en microsegundos. */
  readonly leidoEn: number;
  /** Los segundos que dice que han pasado desde el anterior, y los que el tope le ha quitado. */
  readonly lapso: number;
  readonly recortado: number;
  readonly pasos: readonly Paso[];
  /** Lo que se ha dibujado, cuando ya se ha dibujado. */
  readonly dibujo: Dibujo | null;
}

export interface Dibujo {
  readonly x: number;
  readonly y: number;
  /** Cuánto pesa el último paso frente al anterior: 1, el último tal cual. */
  readonly alfa: number;
  /** El instante de la partida que enseña, en segundos. */
  readonly instante: number;
  /** Cuándo aparece en la pantalla, en microsegundos. */
  readonly visibleEn: number;
}

export type Fase = 'leer' | 'actualizar' | 'dibujar';

export interface Estado {
  readonly configuracion: Configuracion;
  /** El reloj de la máquina, en microsegundos. */
  readonly reloj: number;
  readonly fase: Fase;
  /** Todos los fotogramas, el último a medias o recién acabado. */
  readonly fotogramas: readonly Fotograma[];
  /** Lo que marcaba el reloj la última vez que se leyó, en segundos. */
  readonly leido: number;
  /** Tiempo que ha pasado y la física todavía no ha vivido, en segundos. */
  readonly acumulador: number;
  /** El tiempo dentro de la partida, en segundos. */
  readonly tiempo: number;
  readonly actual: Cuerpo;
  readonly anterior: Cuerpo;
  readonly pasos: number;
  /** Las teclas de la configuración que ya se han pulsado. */
  readonly teclasPulsadas: number;
  /** Si hay una pulsación leída que ningún paso ha usado todavía. */
  readonly quiereSaltar: boolean;
  /** Los tirones de la configuración que ya han pasado, y lo que añade el lector, en microsegundos. */
  readonly tironesPasados: number;
  readonly tironPendiente: number;
}

export type Accion =
  /** Lo siguiente que hace el bucle: leer el reloj, dar un paso o dibujar. */
  | { readonly tipo: 'seguir' }
  /** El lector pulsa la tecla de saltar. */
  | { readonly tipo: 'pulsar' }
  /** Algo entretiene a la máquina la próxima vez que dibuje. */
  | { readonly tipo: 'tiron'; readonly dura: number };

export type Suceso =
  | {
      readonly tipo: 'leido';
      readonly politica: Politica;
      readonly numero: number;
      readonly lapso: number;
      readonly recortado: number;
      readonly acumulador: number;
      /** Los pasos que va a dar este fotograma. */
      readonly caben: number;
      /** Lo que dura uno de los que caben. */
      readonly paso: number;
    }
  | { readonly tipo: 'tecla'; readonly numero: number }
  | {
      readonly tipo: 'paso';
      readonly politica: Politica;
      readonly numero: number;
      readonly dt: number;
      readonly acumulador: number;
      readonly salta: boolean;
      readonly enElAire: boolean;
    }
  | { readonly tipo: 'contacto'; readonly contacto: Contacto }
  | {
      readonly tipo: 'dibujado';
      readonly politica: Politica;
      readonly numero: number;
      readonly alfa: number;
      /** Los pasos que ha dado este fotograma y los que lleva la partida. */
      readonly pasos: number;
      readonly total: number;
      readonly tarda: number;
      readonly visibleEn: number;
    }
  /** La máquina se ha entretenido, o se entretendrá la próxima vez que dibuje. */
  | { readonly tipo: 'tiron' | 'tiron-pedido'; readonly dura: number }
  | { readonly tipo: 'pulsada'; readonly yaEstaba: boolean };

export const MICROS = 1_000_000;

export const LIMITES = {
  paso: { minimo: 0.001, maximo: 0.1 },
  hercios: { minimo: 10, maximo: 240 },
  coste: { minimo: 0, maximo: 50_000 },
  tope: { minimo: 0.05, maximo: 1 },
  tiron: { minimo: 1000, maximo: 500_000 },
  hasta: { minimo: 100_000, maximo: 4_000_000 },
  sucesos: 8,
} as const;

const acotar = (valor: number, { minimo, maximo }: { minimo: number; maximo: number }): number =>
  Number.isFinite(valor) ? Math.min(maximo, Math.max(minimo, valor)) : minimo;
const entero = (valor: number, limites: { minimo: number; maximo: number }): number =>
  Math.round(acotar(valor, limites));

function ajustar(configuracion: Configuracion): Configuracion {
  const { paso, hercios, costeDelPaso, costeDeDibujar, tope, tirones, teclas, hasta } = configuracion;
  const enLaPartida = { minimo: 0, maximo: LIMITES.hasta.maximo };
  return {
    ...configuracion,
    paso: acotar(paso, LIMITES.paso),
    hercios: entero(hercios, LIMITES.hercios),
    costeDelPaso: entero(costeDelPaso, LIMITES.coste),
    costeDeDibujar: entero(costeDeDibujar, LIMITES.coste),
    tope: tope === null ? null : acotar(tope, LIMITES.tope),
    tirones: tirones
      .slice(0, LIMITES.sucesos)
      .map(({ desde, dura }) => ({ desde: entero(desde, enLaPartida), dura: entero(dura, LIMITES.tiron) }))
      .sort((a, b) => a.desde - b.desde),
    teclas: teclas
      .slice(0, LIMITES.sucesos)
      .map((una) => entero(una, enLaPartida))
      .sort((a, b) => a - b),
    hasta: entero(hasta, LIMITES.hasta),
  };
}

export const iniciar = (pedida: Configuracion): Estado => ({
  configuracion: ajustar(pedida),
  reloj: 0,
  fase: 'leer',
  fotogramas: [],
  leido: 0,
  acumulador: 0,
  tiempo: 0,
  actual: EN_LA_SALIDA,
  anterior: EN_LA_SALIDA,
  pasos: 0,
  teclasPulsadas: 0,
  quiereSaltar: false,
  tironesPasados: 0,
  tironPendiente: 0,
});

/** Cuándo enseña la pantalla la primera imagen a partir de un momento. Las enseña a intervalos iguales. */
export function proximaImagen(momento: number, hercios: number): number {
  const cual = Math.floor((momento * hercios) / MICROS) + 1;
  return Math.floor((cual * MICROS) / hercios);
}

export const lleva = ({ politica }: Pick<Configuracion, 'politica'>, ...una: readonly Politica[]): boolean =>
  una.includes(politica);

/** Cuánto dura el próximo paso. */
export function duracion({
  configuracion,
  acumulador,
}: Pick<Estado, 'configuracion' | 'acumulador'>): number {
  const { politica, paso } = configuracion;
  if (politica === 'variable') return acumulador;
  return politica === 'semifijo' ? Math.min(acumulador, paso) : paso;
}

/** ¿Tiene que dar otro paso antes de dibujar? */
export function faltaAlgunPaso(estado: Pick<Estado, 'configuracion' | 'acumulador'>, dados: number): boolean {
  switch (estado.configuracion.politica) {
    case 'atado':
    case 'variable':
      return dados === 0;
    case 'semifijo':
      return estado.acumulador > 0;
    case 'fijo':
    case 'interpolado':
      return estado.acumulador >= estado.configuracion.paso;
  }
}

/**
 * Los pasos que va a dar un fotograma. Se cuentan restando, como los da el bucle: dividir daría otro número
 * algunas veces, porque 0,01 no se puede escribir exacto en binario.
 */
export function pasosQueTocan(estado: Pick<Estado, 'configuracion' | 'acumulador'>): number {
  const { configuracion } = estado;
  let { acumulador } = estado;
  let dados = 0;
  while (faltaAlgunPaso({ configuracion, acumulador }, dados)) {
    acumulador -= duracion({ configuracion, acumulador });
    dados += 1;
  }
  return dados;
}
