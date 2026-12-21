/**
 * El estado de la mesa y lo que se deduce de él: quién debería guardar cada foto, cuánto lleva cada
 * servidor y qué fotos están por mudar. El motor lo cambia; las piezas, la narración y las escenas lo leen.
 */
import { recordar, recordarJuntoA } from '../comun/memoria.ts';
import { VUELTA, circuloDe, posicionDe, puntosPara, servidoresPorResto, sucesor } from './reparto.ts';
import type { Circulo, IdServidor } from './reparto.ts';

export type Reparto = 'circulo' | 'resto';

/**
 * Cuánto se ve de una mudanza: punto a punto, servidor a servidor o todo en un paso. Las caídas y las
 * retiradas no van punto a punto, porque lo que importa es quién se queda con la carga.
 */
export type Ritmo = 'punto' | 'servidor' | 'golpe';

export interface ServidorInicial {
  readonly id: IdServidor;
  readonly puntos: number;
}

/** Lo que puede pasarle al grupo de servidores, sea del guion de la escena o de la mano del lector. */
export type Cambio =
  | { readonly tipo: 'entrar'; readonly servidor: IdServidor; readonly puntos: number }
  | { readonly tipo: 'retirar'; readonly servidor: IdServidor }
  | { readonly tipo: 'caer'; readonly servidor: IdServidor };

/** Más puntos por servidor no enseñan nada nuevo y harían lenta la mesa. */
export const MAXIMO_DE_PUNTOS = 200;

export const esNumeroDePuntos = (puntos: number): boolean =>
  Number.isInteger(puntos) && puntos >= 1 && puntos <= MAXIMO_DE_PUNTOS;

export interface ConfiguracionDeAnillo {
  readonly reparto: Reparto;
  readonly servidores: readonly [ServidorInicial, ...ServidorInicial[]];
  /** Cuántas fotos se guardan: de «foto-1» en adelante. */
  readonly fotos: number;
  readonly copias: number;
  /** Si las copias se saltan los puntos de una máquina que ya tiene una. */
  readonly saltarRepetidos: boolean;
  readonly ritmo: Ritmo;
  readonly guion: readonly Cambio[];
}

export type Situacion = 'dentro' | 'retirandose' | 'fuera' | 'caido';

export interface Servidor {
  readonly id: IdServidor;
  /** Los puntos que le corresponden en el círculo. */
  readonly puntos: number;
  /** Los que ya tiene puestos. */
  readonly colocados: number;
  readonly situacion: Situacion;
}

/**
 * Las copias de una foto, cada una en su hueco: `null` si ese hueco está vacío. El hueco es la copia
 * física, así que una copia conserva el suyo aunque deje de ser la primera.
 */
export type Huecos = readonly (IdServidor | null)[];

export interface Mudanza {
  readonly causa: Cambio['tipo'];
  readonly servidor: IdServidor;
  /** Los servidores que faltan por mover lo suyo, en orden. Vacío mientras se colocan puntos. */
  readonly turnos: readonly IdServidor[];
}

export interface EstadoDeAnillo {
  readonly reparto: Reparto;
  readonly copias: number;
  readonly saltarRepetidos: boolean;
  readonly ritmo: Ritmo;
  readonly servidores: readonly Servidor[];
  /** Dónde está cada foto. La foto número n está en la posición n − 1. */
  readonly guarda: readonly Huecos[];
  readonly mudanza: Mudanza | null;
  readonly guion: readonly Cambio[];
  /** Copias que han viajado de un servidor a otro desde el principio. */
  readonly copiadas: number;
  /** De esas, las que no hacían falta: ni iban al que llega ni las tenía el que se va. */
  readonly copiadasSinMotivo: number;
  /** Máquinas caídas desde la última vez que todas las copias estaban en su sitio. */
  readonly caidasSinReparar: number;
  /** El mayor número de máquinas que han estado caídas a la vez sin reparar. */
  readonly caidasALaVez: number;
}

export const nombreDeFoto = (indice: number): string => `foto-${indice + 1}`;
export const posicionDeFoto: (indice: number) => number = recordar(
  (indice: number) => posicionDe(nombreDeFoto(indice)),
  (indice) => indice,
  20_000,
);

export const dentro = ({ servidores }: EstadoDeAnillo): readonly Servidor[] =>
  servidores.filter(({ situacion }) => situacion === 'dentro');

export const buscarServidor = ({ servidores }: EstadoDeAnillo, id: IdServidor): Servidor | undefined =>
  servidores.find((servidor) => servidor.id === id);

const circuloRecordado = recordar(
  (servidores: readonly Servidor[]) => circuloDe(servidores),
  (servidores) => servidores.map(({ id, colocados }) => `${id}:${colocados}`).join(' '),
  64,
);

/** El círculo con los puntos que hay puestos ahora. En el reparto por resto no hay círculo. */
export const circuloActual: (estado: EstadoDeAnillo) => Circulo = recordarJuntoA((estado: EstadoDeAnillo) =>
  estado.reparto === 'circulo' ? circuloRecordado(dentro(estado)) : [],
);

/** Los servidores que deberían guardar una foto, el primero el que contesta por ella. */
export function lesTocaA(estado: EstadoDeAnillo, indice: number): readonly IdServidor[] {
  const posicion = posicionDeFoto(indice);
  if (estado.reparto === 'resto') {
    const lista = dentro(estado).map(({ id }) => id);
    return servidoresPorResto(lista, posicion, estado.copias);
  }
  const { copias, saltarRepetidos } = estado;
  return puntosPara(circuloActual(estado), posicion, copias, saltarRepetidos).map(({ servidor }) => servidor);
}

/** Lo que hay que copiar para que un hueco de una foto acabe donde le toca. */
export interface Traslado {
  readonly foto: number;
  readonly hueco: number;
  /** Quién la suelta; `null` si el hueco estaba vacío porque su máquina se cayó o nunca existió. */
  readonly de: IdServidor | null;
  readonly a: IdServidor;
}

/** Quita de `lista` un elemento igual a `buscado` y dice si estaba. */
function tachar(lista: IdServidor[], buscado: IdServidor): boolean {
  const donde = lista.indexOf(buscado);
  if (donde === -1) return false;
  lista.splice(donde, 1);
  return true;
}

function trasladosDe(estado: EstadoDeAnillo, foto: number, huecos: Huecos): readonly Traslado[] {
  if (huecos.every((id) => id === null)) return [];
  const faltan = [...lesTocaA(estado, foto)];
  const sobran = huecos.flatMap((id, hueco) => (id !== null && tachar(faltan, id) ? [] : [hueco]));
  return faltan.flatMap((a, orden) => {
    const hueco = sobran[orden];
    return hueco === undefined ? [] : [{ foto, hueco, de: huecos[hueco] ?? null, a }];
  });
}

/** Todo lo que falta por copiar. Una foto sin ninguna copia viva se ha perdido: no hay de dónde sacarla. */
export const trasladosPendientes = (estado: EstadoDeAnillo): readonly Traslado[] =>
  estado.guarda.flatMap((huecos, foto) => trasladosDe(estado, foto, huecos));

const cargas: (estado: EstadoDeAnillo) => ReadonlyMap<IdServidor, number> = recordarJuntoA(
  ({ guarda }: EstadoDeAnillo) => {
    const cuentas = new Map<IdServidor, number>();
    for (const huecos of guarda) {
      for (const id of huecos) if (id !== null) cuentas.set(id, (cuentas.get(id) ?? 0) + 1);
    }
    return cuentas;
  },
);

/** Cuántas copias guarda un servidor. */
export const cargaDe = (estado: EstadoDeAnillo, id: IdServidor): number => cargas(estado).get(id) ?? 0;

export const estaPerdida = (huecos: Huecos): boolean => huecos.every((id) => id === null);

export const perdidas = ({ guarda }: EstadoDeAnillo): number => guarda.filter(estaPerdida).length;

/** Lo que le tocaría a cada servidor si el reparto fuera perfecto, contando lo que pesa cada uno. */
export function cargaJusta(estado: EstadoDeAnillo, id: IdServidor): number {
  const vivos = dentro(estado);
  const servidor = vivos.find((otro) => otro.id === id);
  if (servidor === undefined) return 0;
  const guardadas = [...cargas(estado).values()].reduce((suma, carga) => suma + carga, 0);
  if (estado.reparto === 'resto') return guardadas / vivos.length;
  return (guardadas * servidor.puntos) / vivos.reduce((suma, { puntos }) => suma + puntos, 0);
}

export interface Desequilibrio {
  readonly servidor: IdServidor;
  readonly carga: number;
  /** Cuántas veces lo que le tocaría. */
  readonly veces: number;
}

/** El servidor que más carga lleva para lo que le tocaría. */
export function elMasCargado(estado: EstadoDeAnillo): Desequilibrio | null {
  let peor: Desequilibrio | null = null;
  for (const { id } of dentro(estado)) {
    const carga = cargaDe(estado, id);
    const justa = cargaJusta(estado, id);
    const veces = justa === 0 ? 0 : carga / justa;
    if (peor === null || veces > peor.veces) peor = { servidor: id, carga, veces };
  }
  return peor;
}

/** Qué parte del círculo es de un servidor, de 0 a 1, sumando todos sus tramos. */
export function parteDelCirculo(circulo: Circulo, id: IdServidor): number {
  let suma = 0;
  circulo.forEach((punto, indice) => {
    if (punto.servidor !== id) return;
    const anterior = circulo.at(indice - 1) ?? punto;
    suma += circulo.length === 1 ? VUELTA : (punto.posicion - anterior.posicion + VUELTA) % VUELTA;
  });
  return suma / VUELTA;
}

/** Cuántas fotos caen en el tramo de cada punto, por el índice del punto en el círculo. */
export const fotosPorPunto: (estado: EstadoDeAnillo) => readonly number[] = recordarJuntoA(
  (estado: EstadoDeAnillo) => {
    const circulo = circuloActual(estado);
    const cuentas = circulo.map(() => 0);
    if (circulo.length === 0) return cuentas;
    estado.guarda.forEach((_, foto) => {
      const indice = sucesor(circulo, posicionDeFoto(foto));
      cuentas[indice] = (cuentas[indice] ?? 0) + 1;
    });
    return cuentas;
  },
);
