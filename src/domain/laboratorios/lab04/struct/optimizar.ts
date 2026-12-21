/**
 * El orden de los miembros que menos ocupa, y cuántos trozos de un array quedan partidos entre dos
 * líneas de caché.
 */
import type { Agregado, Miembro } from '../comun/declaracion.ts';
import {
  bytesDe,
  cerrar,
  colocarBase,
  colocarMiembro,
  disponer,
  empezar,
  formaDeMiembro,
  redondear,
} from '../comun/disposicion.ts';
import type { Contexto, Parcial } from '../comun/disposicion.ts';
import { escalar } from '../comun/tipos.ts';

export const UN_MILLON = 1_000_000;
/** Bytes de una línea de caché en x86-64 (`drepper-2007-memory`, §3.2; 64 también en Zen 4). */
export const LINEA_DE_CACHE = 64;
const LIMITE_DE_BUSQUEDA = 2_000;

export interface MejorOrden {
  readonly miembros: readonly Miembro[];
  readonly bytes: number;
  /** Se ha comprobado que ningún otro orden ocupa menos. Falso si la búsqueda se cortó antes de saberlo. */
  readonly demostrado: boolean;
}

function mcd(a: number, b: number): number {
  let [x, y] = [a, b];
  while (y !== 0) [x, y] = [y, x % y];
  return x;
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
 * principio de una línea. Se mira solo un periodo, así que cuesta lo mismo con diez que con un millón.
 */
export function crucesDeLinea(
  { desde, bytes, paso }: Trozo,
  elementos: number,
  bytesPorLinea: number,
): number {
  if (bytes <= 0) return 0;
  const cruza = (elemento: number): boolean =>
    ((elemento * paso + desde) % bytesPorLinea) + bytes > bytesPorLinea;
  const contar = (hasta: number): number =>
    Array.from({ length: hasta }, (_, elemento) => elemento).filter(cruza).length;
  const periodo = bytesPorLinea / mcd(paso, bytesPorLinea);
  return Math.floor(elementos / periodo) * contar(periodo) + contar(elementos % periodo);
}

/** Dos miembros con la misma firma dan lo mismo en el mismo sitio, así que basta con probar uno. */
const firmaDe = ({ tipo, cuantos, bits, anonimo, alinear, solapable }: Miembro): string =>
  JSON.stringify([tipo, cuantos, bits, anonimo, alinear, solapable]);

/** Los bits que gasta un miembro como poco, esté donde esté. */
function bitsDe(miembro: Miembro, contexto: Contexto): number {
  if (miembro.bits !== undefined) return miembro.bits;
  const forma = formaDeMiembro(miembro, contexto);
  if (forma === null || (miembro.solapable === true && forma.vacia)) return 0;
  return 8 * (miembro.solapable === true ? forma.propios : forma.bytes);
}

/** De mayor a menor alineación, y los campos de bits al final: el consejo de siempre, que casi siempre acierta. */
function deMayorAMenor(miembros: readonly Miembro[], contexto: Contexto): readonly Miembro[] {
  const clave = (miembro: Miembro): readonly [number, number, number] => {
    if (miembro.bits !== undefined) return [1, escalar(miembro.tipo)?.alineacion ?? 1, miembro.bits];
    const alineacion = Math.max(formaDeMiembro(miembro, contexto)?.alineacion ?? 1, miembro.alinear ?? 1);
    return [0, alineacion, bitsDe(miembro, contexto)];
  };
  return miembros
    .map((miembro) => ({ miembro, clave: clave(miembro) }))
    .sort(({ clave: a }, { clave: b }) => a[0] - b[0] || b[1] - a[1] || b[2] - a[2])
    .map(({ miembro }) => miembro);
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
  if (agregado.clase === 'union') return { ...mejor, demostrado: true };

  const probar = (miembros: readonly Miembro[], bytes: number): void => {
    if (bytes < mejor.bytes) mejor = { miembros: [...miembros, ...flexible], bytes };
  };
  const conBases = (agregado.bases ?? []).reduce(
    (parcial, base) => colocarBase(parcial, base, agregado, contexto),
    empezar(agregado),
  );
  const bits = movibles.map((miembro) => bitsDe(miembro, contexto));
  const firmas = movibles.map(firmaDe);
  const restantes = bits.reduce((suma, uno) => suma + uno, 0);
  /** Ni el mejor orden puede bajar de lo que suman los datos, redondeado a la alineación. */
  const minimo = redondear(bytesDe(conBases.bits + restantes), actual.alineacion);

  const voraz = deMayorAMenor(movibles, contexto);
  probar(voraz, disponer({ ...agregado, miembros: [...voraz, ...flexible] }, contexto).bytes);

  /**
   * El primer bit libre más bajo con el que se ha llegado a cada grupo de miembros ya puestos. Empezar
   * más tarde nunca hace que lo siguiente quepa antes, así que volver al mismo grupo sin mejorarlo no
   * lleva a nada. Con clases vacías o solapables importa también dónde está cada una, y no se usa.
   */
  const visitados = new Map<number, number>();
  const seComparan = movibles.every(
    (miembro) => miembro.solapable !== true && formaDeMiembro(miembro, contexto)?.vacios.length === 0,
  );
  let mirados = 0;

  const buscar = (parcial: Parcial, puestos: readonly number[], porPoner: number): void => {
    if (mejor.bytes <= minimo || mirados >= LIMITE_DE_BUSQUEDA) return;
    mirados += 1;
    if (puestos.length === movibles.length) {
      const orden = puestos.flatMap((indice) => movibles[indice] ?? []);
      const final = flexible.reduce(
        (previo, miembro) => colocarMiembro(previo, miembro, agregado, contexto),
        parcial,
      );
      probar(orden, cerrar(final, { ...agregado, miembros: [...orden, ...flexible] }, contexto).bytes);
      return;
    }
    if (redondear(bytesDe(parcial.bits + porPoner), parcial.alineacion) >= mejor.bytes) return;
    if (seComparan) {
      const grupo = puestos.reduce((mascara, indice) => mascara | (1 << indice), 0);
      if ((visitados.get(grupo) ?? Infinity) <= parcial.bits) return;
      visitados.set(grupo, parcial.bits);
    }
    const probadas = new Set<string>();
    movibles.forEach((miembro, indice) => {
      const firma = firmas[indice] ?? '';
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
  return { ...mejor, demostrado: mejor.bytes <= minimo || mirados < LIMITE_DE_BUSQUEDA };
}
