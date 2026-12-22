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

/** Un hueco de una foto: qué foto y cuál de sus copias. */
export interface Hueco {
  readonly foto: number;
  readonly hueco: number;
}

/** Una máquina que se ha caído durante esta mudanza, con los huecos que dejó vacíos. */
export interface Caida {
  readonly servidor: IdServidor;
  readonly huecos: readonly Hueco[];
}

export interface Mudanza {
  readonly causa: Cambio['tipo'];
  /** El que entra o se retira, o el primero que se cayó. */
  readonly servidor: IdServidor;
  /** Una caída puede llegar encima de cualquier otra cosa, también de otra caída. */
  readonly caidas: readonly Caida[];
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
  /** Cuántas copias había de la foto que menos tenía, esa última vez. Hacen falta esas caídas para perderla. */
  readonly copiasSeguras: number;
  /** Fotos perdidas con menos caídas que copias seguras había. */
  readonly perdidasAntesDeTiempo: number;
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
export interface Traslado extends Hueco {
  /** Quién la suelta; `null` si el hueco estaba vacío, y entonces la da otra máquina que tenga copia. */
  readonly de: IdServidor | null;
  /** Si el hueco está vacío porque su máquina se ha caído en esta mudanza, qué máquina era. */
  readonly tenia: IdServidor | null;
  readonly a: IdServidor;
}

/** Quita de `lista` un elemento igual a `buscado` y dice si estaba. */
function tachar(lista: IdServidor[], buscado: IdServidor): boolean {
  const donde = lista.indexOf(buscado);
  if (donde === -1) return false;
  lista.splice(donde, 1);
  return true;
}

const claveDeHueco = ({ foto, hueco }: Hueco): string => `${foto}/${hueco}`;

/** De quién era cada hueco que ha vaciado una caída. Si se ha vaciado dos veces, vale la última. */
const quienTenia: (caidas: readonly Caida[]) => ReadonlyMap<string, IdServidor> = recordarJuntoA(
  (caidas: readonly Caida[]) =>
    new Map(caidas.flatMap(({ servidor, huecos }) => huecos.map((uno) => [claveDeHueco(uno), servidor]))),
);

function trasladosDe(estado: EstadoDeAnillo, foto: number, huecos: Huecos): readonly Traslado[] {
  if (huecos.every((id) => id === null)) return [];
  const faltan = [...lesTocaA(estado, foto)];
  const sobran = huecos.flatMap((id, hueco) => (id !== null && tachar(faltan, id) ? [] : [hueco]));
  return faltan.flatMap((a, orden) => {
    const hueco = sobran[orden];
    if (hueco === undefined) return [];
    const de = huecos[hueco] ?? null;
    const caidas = estado.mudanza?.caidas;
    const tenia =
      de !== null || caidas === undefined ? null : quienTenia(caidas).get(claveDeHueco({ foto, hueco }));
    return [{ foto, hueco, de, tenia: tenia ?? null, a }];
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

/** Las copias que hay de la foto que menos tiene, sin contar las perdidas. 0 si no queda ninguna foto. */
export function copiasDeLaQueMenosTiene(guarda: readonly Huecos[]): number {
  const cuantas = guarda
    .filter((huecos) => !estaPerdida(huecos))
    .map((huecos) => huecos.filter((id) => id !== null).length);
  return cuantas.length === 0 ? 0 : Math.min(...cuantas);
}

/**
 * La probabilidad de que un servidor esté entre los `copias` primeros que se encuentra una foto. Avanzar por
 * un círculo de puntos echados al azar es como sacarlos de una bolsa: el primero es suyo con la probabilidad
 * que le dan sus puntos, y si es de otro, se quitan todos los de ese y se vuelve a sacar.
 */
function probabilidadDeSalir(suyos: number, otros: readonly number[], copias: number): number {
  if (copias === 0) return 0;
  const total = otros.reduce((suma, puntos) => suma + puntos, suyos);
  return otros.reduce(
    (suma, puntos, cual) =>
      suma + (puntos / total) * probabilidadDeSalir(suyos, otros.toSpliced(cual, 1), copias - 1),
    suyos / total,
  );
}

/**
 * Las copias que le tocarían a un servidor si los puntos se repartieran con la suerte justa, contando lo que
 * pesa cada uno. Con varias copias no van en proporción a los puntos, porque nadie guarda dos veces la misma
 * foto: un servidor con el doble de puntos lleva menos del doble.
 */
export function cargaJusta(estado: EstadoDeAnillo, id: IdServidor): number {
  const vivos = dentro(estado);
  const servidor = vivos.find((otro) => otro.id === id);
  if (servidor === undefined) return 0;
  const { copias, reparto, saltarRepetidos } = estado;
  const fotos = estado.guarda.length - perdidas(estado);
  if (reparto === 'resto') return (fotos * Math.min(copias, vivos.length)) / vivos.length;
  const otros = vivos.filter((otro) => otro !== servidor).map(({ puntos }) => puntos);
  if (saltarRepetidos) return fotos * probabilidadDeSalir(servidor.puntos, otros, copias);
  const total = otros.reduce((suma, puntos) => suma + puntos, servidor.puntos);
  return (fotos * Math.min(copias, total) * servidor.puntos) / total;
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
