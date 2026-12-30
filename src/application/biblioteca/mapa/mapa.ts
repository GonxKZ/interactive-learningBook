/** Todo lo que hace falta para dibujar el mapa y moverse por él, preparado una sola vez. */
import type { Indice } from '../indice.ts';
import { trazarArco } from './arcos.ts';
import type { Apertura } from './arcos.ts';
import { disponerCatalogo } from './datos.ts';
import type { DatosDelMapa } from './datos.ts';
import { centroDe, filaDelAnio } from './disposicion.ts';
import type { Disposicion, Punto } from './disposicion.ts';
import { prepararHilos } from './hilo.ts';
import type { Hilos } from './hilo.ts';
import type { Momento, Respuesta, Sucesion } from './respuestas.ts';

/** Dónde se marca un momento. */
export interface Marca extends Punto {
  /** Es la hoja de una obra de ese año. Si no, la marca va suelta junto a la fila de su año. */
  readonly enSuHoja: boolean;
}

export interface Mapa {
  readonly indice: Indice;
  readonly datos: DatosDelMapa;
  readonly disposicion: Disposicion;
  readonly hilos: Hilos;
  /** La marca de cada momento, en el orden de `datos.momentos`. */
  readonly marcas: readonly Marca[];
}

/** A cuántas hojas del borde de la fila va la primera marca suelta, y cuántas hay entre dos. */
const FUERA_DE_LA_FILA = 2.5;

/**
 * Algunos momentos se conocen por obras de otros años: de C en 1972 la biblioteca guarda libros de 1988.
 * Ponerlos en la hoja de esa obra los cambiaría de época, así que se marcan en la fila de su año, fuera de
 * las hojas. Si coinciden dos, uno va detrás de otro.
 */
function marcar(
  momentos: readonly Momento[],
  disposicion: Disposicion,
  anioDe: (p: number) => number,
): readonly Marca[] {
  const sueltas = new Map<number, number>();
  return momentos.map(({ anio, obras }) => {
    const [principal] = obras;
    const hoja =
      principal !== undefined && anioDe(principal) === anio ? centroDe(disposicion, principal) : null;
    if (hoja !== null) return { ...hoja, enSuHoja: true };
    const orden = (sueltas.get(anio) ?? 0) + 1;
    sueltas.set(anio, orden);
    const fila = filaDelAnio(disposicion, anio);
    const obrasDeLaFila = disposicion.filas[fila]?.length ?? 0;
    return { x: obrasDeLaFila / 2 + orden * FUERA_DE_LA_FILA, y: fila + 0.5, enSuHoja: false };
  });
}

export function prepararMapa(indice: Indice, datos: DatosDelMapa): Mapa {
  const { catalogo } = indice;
  const disposicion = disponerCatalogo(catalogo, datos);
  const anioDe = (p: number): number => catalogo.obras.aniosOriginales[p] ?? catalogo.anios.desde;
  return {
    indice,
    datos,
    disposicion,
    hilos: prepararHilos(datos),
    marcas: marcar(datos.momentos, disposicion, anioDe),
  };
}

/**
 * El momento cuyo aro hay en un punto: el más cercano, sin alejarse más de `alcance`. `hoja` y `fila` son lo
 * que miden de ancho y de alto, en la misma unidad que el alcance.
 */
export function aroEn(
  { marcas }: Pick<Mapa, 'marcas'>,
  { x, y }: Punto,
  { hoja, fila, alcance }: { readonly hoja: number; readonly fila: number; readonly alcance: number },
): number | null {
  let cercano: number | null = null;
  let menor = alcance;
  for (const [momento, marca] of marcas.entries()) {
    const lejos = Math.hypot((marca.x - x) * hoja, (marca.y - y) * fila);
    if (marca.enSuHoja || lejos > menor) continue;
    cercano = momento;
    menor = lejos;
  }
  return cercano;
}

/** La curva que une dos puntos del mapa, por el lado en el que está el segundo, el de la obra que responde. */
const curvaEntre = ({ disposicion }: Mapa, desde: Punto, hacia: Punto): string =>
  trazarArco(desde, hacia, hacia.x >= 0 ? 'derecha' : 'izquierda', disposicion.ancho / 2);

/** La curva de una respuesta, entre las marcas de sus dos momentos. */
export function curvaDe(mapa: Mapa, { desde, hacia }: Respuesta): string {
  const origen = mapa.marcas[desde];
  const destino = mapa.marcas[hacia];
  return origen === undefined || destino === undefined ? '' : curvaEntre(mapa, origen, destino);
}

/** Las curvas de un hilo contado del paso más reciente al más antiguo, cada una de un paso al de encima. */
export const curvasDelHilo = (mapa: Mapa, pasos: readonly { readonly marca: Punto }[]): readonly string[] =>
  pasos.slice(1).flatMap(({ marca: desde }, k) => {
    const hacia = pasos[k]?.marca;
    return hacia === undefined ? [] : [curvaEntre(mapa, desde, hacia)];
  });

/**
 * Las sucesiones van pegadas al tronco, para que no se confundan con las respuestas. Entre años vecinos no
 * salen de él: quedan bajo las hojas hasta que se elige una de sus obras.
 */
const DE_UNA_SUCESION: Apertura = { minimo: 0, porFila: 0.3 };

/** La curva de dos momentos seguidos, por el otro lado que la de una respuesta. */
export function curvaDeSucesion({ marcas, disposicion }: Mapa, { desde, hacia }: Sucesion): string {
  const origen = marcas[desde];
  const destino = marcas[hacia];
  if (origen === undefined || destino === undefined) return '';
  const lado = destino.x >= 0 ? 'izquierda' : 'derecha';
  return trazarArco(origen, destino, lado, disposicion.ancho / 2, DE_UNA_SUCESION);
}

/** Las obras de cada volumen, para dar a cada uno su tono. Un volumen sin obras no sale. */
export function repartirPorVolumen(
  { indice, datos }: Mapa,
  obras: Iterable<number>,
): ReadonlyMap<number, readonly number[]> {
  const partes = new Map<number, number[]>();
  for (const p of obras) {
    const carpeta = indice.catalogo.obras.carpetas[p];
    const volumen = carpeta === undefined ? undefined : datos.carpetas[carpeta]?.volumen;
    if (volumen === undefined) continue;
    const suyas = partes.get(volumen);
    if (suyas === undefined) partes.set(volumen, [p]);
    else suyas.push(p);
  }
  return partes;
}

/** Un volumen del libro en el mapa: sus hojas y lo que sale al pulsarlo. */
export interface Capa {
  readonly numero: number;
  readonly nombre: string;
  /** Las obras que se dibujan con su color. Cada obra está en una sola capa, la de su carpeta. */
  readonly obras: readonly number[];
  /** Las claves de sus carpetas, que es por lo que se filtra. */
  readonly carpetas: readonly string[];
  /** Las que quedan al filtrar por ellas: las suyas y las de otra capa que también están guardadas aquí. */
  readonly alPulsarla: readonly number[];
}

export function capasDelMapa(
  mapa: Mapa,
  plan: readonly { readonly numero: number; readonly nombre: string }[],
): readonly Capa[] {
  const { opciones, miembros, obras } = mapa.indice.catalogo;
  const porVolumen = repartirPorVolumen(mapa, obras.ids.keys());
  return plan.map(({ numero, nombre }) => {
    const suyas = [...opciones.carpeta.keys()].filter((k) => mapa.datos.carpetas[k]?.volumen === numero);
    return {
      numero,
      nombre,
      obras: porVolumen.get(numero) ?? [],
      carpetas: suyas.flatMap((k) => opciones.carpeta[k]?.clave ?? []),
      alPulsarla: [...new Set(suyas.flatMap((k) => miembros.carpeta[k] ?? []))],
    };
  });
}

/** Cuántas obras salen al pulsar más de una capa, porque están guardadas en las carpetas de varias. */
export function enVariasCapas(capas: readonly Capa[]): number {
  const salen = capas.flatMap(({ alPulsarla }) => alPulsarla);
  const vistas = new Set<number>();
  return new Set(salen.filter((p) => vistas.size === vistas.add(p).size)).size;
}
