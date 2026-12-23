/**
 * El orden de los miembros que menos ocupa, y cuántos trozos de un array quedan partidos entre dos
 * líneas de caché.
 */
import type { Agregado, Miembro } from '../comun/declaracion.ts';
import {
  bytesDe,
  colocarBase,
  colocarMiembro,
  disponer,
  empezar,
  formaDeMiembro,
  redondear,
} from '../comun/disposicion.ts';
import type { Contexto, Parcial, Vacio } from '../comun/disposicion.ts';

export const UN_MILLON = 1_000_000;
/** Bytes de una línea de caché en x86-64 (`drepper-2007-memory`, §3.2; 64 también en Zen 4). */
export const LINEA_DE_CACHE = 64;
const LIMITE_DE_BUSQUEDA = 2_000;

export interface MejorOrden {
  readonly miembros: readonly Miembro[];
  readonly bytes: number;
  /** Se ha comprobado que ningún otro orden ocupa menos. Falso si la búsqueda se cortó antes de saberlo. */
  readonly demostrado: boolean;
  /** Cuántos pasos ha dado la búsqueda. Son 0 si ya se sabía, sin buscar, que no se puede mejorar. */
  readonly pasos: number;
}

/** Un trozo que se repite en un array: dónde empieza dentro del elemento y cuánto mide. */
export interface Trozo {
  readonly desde: number;
  readonly bytes: number;
  /** El tamaño del elemento: lo que hay entre un trozo y el siguiente. */
  readonly paso: number;
}

/**
 * Cuántos de los `elementos` trozos quedan a caballo entre dos líneas de caché, si el array empieza al
 * principio de una línea. El dibujo se repite cada `bytesPorLinea` elementos, midan lo que midan: se mira
 * una vuelta y cuesta lo mismo con cien elementos que con un millón.
 */
export function crucesDeLinea(
  { desde, bytes, paso }: Trozo,
  elementos: number,
  bytesPorLinea: number,
): number {
  const cruza = (elemento: number): boolean =>
    ((elemento * paso + desde) % bytesPorLinea) + bytes > bytesPorLinea;
  const contar = (hasta: number): number =>
    Array.from({ length: hasta }, (_, elemento) => elemento).filter(cruza).length;
  return Math.floor(elementos / bytesPorLinea) * contar(bytesPorLinea) + contar(elementos % bytesPorLinea);
}

/** Dos miembros con la misma firma dan lo mismo en el mismo sitio, así que basta con probar uno. */
const firmaDe = ({ tipo, cuantos, bits, anonimo, alinear, solapable }: Miembro): string =>
  JSON.stringify([tipo, cuantos, bits, anonimo, alinear, solapable]);

const enTexto = ({ tipo, desde }: Vacio): string => `${tipo} ${desde}`;

/** Los bits que gasta un miembro como poco, esté donde esté. Uno solapable puede prestar su relleno. */
function bitsDe(miembro: Miembro, contexto: Contexto): number {
  if (miembro.bits !== undefined) return miembro.bits;
  const forma = formaDeMiembro(miembro, contexto);
  return 8 * ((miembro.solapable === true ? forma?.propios : forma?.bytes) ?? 0);
}

/** De mayor a menor alineación, y los campos de bits al final: el consejo de siempre, que casi siempre acierta. */
function deMayorAMenor(miembros: readonly Miembro[], contexto: Contexto): readonly Miembro[] {
  const alineacionDe = (miembro: Miembro): number =>
    miembro.bits === undefined
      ? Math.max(formaDeMiembro(miembro, contexto)?.alineacion ?? 1, miembro.alinear ?? 1)
      : 0;
  return miembros.toSorted((uno, otro) => alineacionDe(otro) - alineacionDe(uno));
}

/**
 * El orden que menos ocupa, probando órdenes y descartando los que ya no pueden ganar. Un miembro de
 * array flexible se queda el último, porque C no lo admite en otro sitio.
 */
export function mejorOrden(agregado: Agregado, contexto: Contexto): MejorOrden {
  const flexible = agregado.miembros.filter((miembro) => miembro.flexible === true);
  const movibles = agregado.miembros.filter((miembro) => miembro.flexible !== true);
  const actual = disponer(agregado, contexto);
  let mejor = { miembros: agregado.miembros, bytes: actual.bytes };
  const probar = (orden: readonly Miembro[]): void => {
    const miembros = [...orden, ...flexible];
    const { bytes } = disponer({ ...agregado, miembros }, contexto);
    if (bytes < mejor.bytes) mejor = { miembros, bytes };
  };

  const conBases = (agregado.bases ?? []).reduce(
    (parcial, base) => colocarBase(parcial, base, agregado, contexto),
    empezar(agregado),
  );
  const bits = movibles.map((miembro) => bitsDe(miembro, contexto));
  const firmas = movibles.map(firmaDe);
  const restantes = bits.reduce((suma, uno) => suma + uno, 0);
  /**
   * Ningún orden baja de lo que suman los datos, redondeado a la alineación. Una unión ocupa eso como
   * mucho, porque todos empiezan en el mismo byte, y por eso con ella no hay nada que buscar.
   */
  const minimo = redondear(bytesDe(conBases.bits + restantes), actual.alineacion);

  probar(deMayorAMenor(movibles, contexto));

  /** Los puntos por los que ya se ha pasado. Lo que viene detrás de dos iguales es lo mismo. */
  const visitados = new Set<string>();
  let pasos = 0;

  const buscar = (parcial: Parcial, puestos: readonly number[], porPoner: number): void => {
    if (mejor.bytes <= minimo || pasos === LIMITE_DE_BUSQUEDA) return;
    pasos += 1;
    if (puestos.length === movibles.length) {
      probar(puestos.flatMap((indice) => movibles[indice] ?? []));
      return;
    }
    if (redondear(bytesDe(parcial.bits + porPoner), parcial.alineacion) >= mejor.bytes) return;
    const punto = JSON.stringify([puestos.toSorted(), parcial.bits, parcial.vacios.map(enTexto).toSorted()]);
    if (visitados.has(punto)) return;
    visitados.add(punto);
    const probadas = new Set<string | undefined>();
    movibles.forEach((miembro, indice) => {
      const firma = firmas[indice];
      if (puestos.includes(indice) || probadas.has(firma)) return;
      probadas.add(firma);
      buscar(
        colocarMiembro(parcial, miembro, agregado, contexto),
        [...puestos, indice],
        porPoner - (bits[indice] ?? 0),
      );
    });
  };
  buscar(conBases, [], restantes);
  return { ...mejor, demostrado: mejor.bytes <= minimo || pasos < LIMITE_DE_BUSQUEDA, pasos };
}
