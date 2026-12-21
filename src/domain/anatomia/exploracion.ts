/**
 * Qué está mirando el lector en una lámina.
 *
 * Un solo estado reúne todo lo que el dibujo enseña en cada momento: la pieza señalada con el puntero o
 * el foco, la elegida (cuya ficha está abierta), la pieza en la que se ha entrado (la vista), las
 * quitadas para ver qué se rompe, el paso del recorrido y los verbos que se han apagado. El controlador
 * de la página solo traduce gestos a este estado y el estado a dibujo, así que todo lo que puede salir
 * mal se prueba aquí, sin navegador.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Anatomia, IndiceDeAnatomia, Vinculo } from './anatomia.ts';
import type { TipoDeRelacion } from './relacion.ts';

export interface Exploracion {
  readonly senalada: IdPieza | null;
  readonly elegida: IdPieza | null;
  /** La pieza en la que se ha entrado; `null` es el dibujo entero. */
  readonly vista: IdPieza | null;
  readonly quitadas: readonly IdPieza[];
  readonly recorrido: { readonly id: string; readonly paso: number } | null;
  /** Verbos cuyos vínculos no se dibujan. */
  readonly ocultos: readonly TipoDeRelacion[];
  /** El vínculo que se está tocando, por su posición en `anatomia.relaciones`. */
  readonly relacion: number | null;
}

export const EXPLORACION_INICIAL: Exploracion = {
  senalada: null,
  elegida: null,
  vista: null,
  quitadas: [],
  recorrido: null,
  ocultos: [],
  relacion: null,
};

export type Gesto =
  | { readonly tipo: 'senalar'; readonly pieza: IdPieza | null }
  | { readonly tipo: 'elegir'; readonly pieza: IdPieza | null }
  | { readonly tipo: 'abrir'; readonly pieza: IdPieza }
  | { readonly tipo: 'salir' }
  /** El lector ha llegado hasta aquí moviendo él la cámara: cambia lo que se ve, no la ficha que lee. */
  | { readonly tipo: 'entrar'; readonly pieza: IdPieza | null }
  | { readonly tipo: 'tocar-relacion'; readonly relacion: number | null }
  | { readonly tipo: 'quitar'; readonly pieza: IdPieza }
  /** Con `null`, todas. */
  | { readonly tipo: 'reponer'; readonly pieza: IdPieza | null }
  /** Con `null`, termina el que estuviera en marcha. */
  | { readonly tipo: 'recorrer'; readonly recorrido: string | null }
  | { readonly tipo: 'paso'; readonly paso: number }
  | { readonly tipo: 'mostrar'; readonly verbo: TipoDeRelacion; readonly visible: boolean };

/** La vista desde la que una pieza se ve con su nombre: la de su contenedor, salvo que ya sea la abierta. */
function vistaPara(pieza: IdPieza, vista: IdPieza | null, indice: IndiceDeAnatomia): IdPieza | null {
  if (pieza === vista) return vista;
  return indice.pieza(pieza)?.padre ?? null;
}

function elegir(estado: Exploracion, pieza: IdPieza, indice: IndiceDeAnatomia): Exploracion {
  return { ...estado, elegida: pieza, vista: vistaPara(pieza, estado.vista, indice), relacion: null };
}

function irAlPaso(
  estado: Exploracion,
  anatomia: Anatomia,
  indice: IndiceDeAnatomia,
  id: string,
  paso: number,
): Exploracion {
  const recorrido = anatomia.recorridos.find((candidato) => candidato.id === id);
  if (recorrido === undefined) return estado;
  const ultimo = recorrido.pasos.length - 1;
  const numero = Math.min(ultimo, Math.max(0, Math.trunc(paso)));
  const { pieza } = recorrido.pasos[numero] ?? recorrido.pasos[0];
  return { ...elegir(estado, pieza, indice), recorrido: { id, paso: numero } };
}

export function explorar(
  estado: Exploracion,
  gesto: Gesto,
  anatomia: Anatomia,
  indice: IndiceDeAnatomia,
): Exploracion {
  const existe = (pieza: IdPieza): boolean => indice.pieza(pieza) !== null;
  switch (gesto.tipo) {
    case 'senalar':
      if (gesto.pieza === estado.senalada) return estado;
      if (gesto.pieza !== null && !existe(gesto.pieza)) return estado;
      return { ...estado, senalada: gesto.pieza };
    case 'elegir':
      if (gesto.pieza === null) return { ...estado, elegida: null, relacion: null };
      return existe(gesto.pieza) ? elegir(estado, gesto.pieza, indice) : estado;
    case 'abrir':
      if (indice.partes(gesto.pieza).length === 0) return estado;
      return { ...estado, vista: gesto.pieza, elegida: gesto.pieza, relacion: null };
    case 'salir':
      if (estado.vista === null) return estado;
      return {
        ...estado,
        elegida: estado.vista,
        vista: indice.pieza(estado.vista)?.padre ?? null,
        relacion: null,
      };
    case 'entrar':
      if (gesto.pieza === estado.vista) return estado;
      if (gesto.pieza !== null && indice.partes(gesto.pieza).length === 0) return estado;
      return { ...estado, vista: gesto.pieza };
    case 'tocar-relacion':
      if (gesto.relacion === estado.relacion) return estado;
      if (gesto.relacion !== null && anatomia.relaciones[gesto.relacion] === undefined) return estado;
      return { ...estado, relacion: gesto.relacion };
    case 'quitar':
      if (!existe(gesto.pieza) || estado.quitadas.includes(gesto.pieza)) return estado;
      return { ...estado, quitadas: [...estado.quitadas, gesto.pieza] };
    case 'reponer':
      return {
        ...estado,
        quitadas: gesto.pieza === null ? [] : estado.quitadas.filter((pieza) => pieza !== gesto.pieza),
      };
    case 'recorrer':
      if (gesto.recorrido === null) return { ...estado, recorrido: null };
      return irAlPaso(estado, anatomia, indice, gesto.recorrido, 0);
    case 'paso':
      if (estado.recorrido === null) return estado;
      return irAlPaso(estado, anatomia, indice, estado.recorrido.id, gesto.paso);
    case 'mostrar': {
      const oculto = estado.ocultos.includes(gesto.verbo);
      if (oculto !== gesto.visible) return estado;
      return {
        ...estado,
        ocultos: gesto.visible
          ? estado.ocultos.filter((verbo) => verbo !== gesto.verbo)
          : [...estado.ocultos, gesto.verbo],
      };
    }
  }
}

/** Piezas que se ven con su nombre: las partes de la vista, o las de primer nivel. */
export function legibles(estado: Exploracion, indice: IndiceDeAnatomia): readonly IdPieza[] {
  return indice.partes(estado.vista).map(({ id }) => id);
}

/**
 * Hasta dónde se puede dibujar un vínculo con otra pieza desde la vista actual: hasta ella si se ve;
 * hasta la pieza cerrada que la contiene; hasta el marco si es la pieza abierta, o si está fuera de él.
 */
export type Extremo =
  | { readonly tipo: 'pieza'; readonly id: IdPieza }
  | { readonly tipo: 'dentro'; readonly id: IdPieza }
  | { readonly tipo: 'marco' }
  | { readonly tipo: 'fuera' };

export function extremoVisible(otra: IdPieza, vista: IdPieza | null, indice: IndiceDeAnatomia): Extremo {
  if (otra === vista) return { tipo: 'marco' };
  const pieza = indice.pieza(otra);
  if (pieza === null) return { tipo: 'fuera' };
  if (pieza.padre === vista) return { tipo: 'pieza', id: otra };
  const visible = indice.ancestros(otra).find((ancestro) => ancestro.padre === vista);
  return visible === undefined ? { tipo: 'fuera' } : { tipo: 'dentro', id: visible.id };
}

export interface VinculoALaVista {
  readonly vinculo: Vinculo;
  readonly extremo: Extremo;
}

/** Los vínculos de la pieza en foco (la elegida, o la señalada) que se dibujan, sin los de otras láminas. */
export function vinculosALaVista(estado: Exploracion, indice: IndiceDeAnatomia): readonly VinculoALaVista[] {
  const foco = estado.elegida ?? estado.senalada;
  if (foco === null) return [];
  return indice
    .vinculos(foco)
    .filter(({ lamina, relacion }) => lamina === null && !estado.ocultos.includes(relacion.tipo))
    .map((vinculo) => ({ vinculo, extremo: extremoVisible(vinculo.otra, estado.vista, indice) }));
}
