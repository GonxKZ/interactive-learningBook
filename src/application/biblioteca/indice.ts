/**
 * El índice que el navegador prepara una sola vez al recibir el catálogo compacto. Después, cada
 * filtro se resuelve cruzando conjuntos de bits, sin volver a mirar las obras una a una.
 */
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import type { CatalogoCompacto, Opcion } from './catalogo.ts';
import { conjuntoCon, sin, union, vacio } from './conjunto.ts';
import type { Conjunto } from './conjunto.ts';
import { porFaceta } from './filtro.ts';
import type { Faceta, Orden, Universo } from './filtro.ts';
import { textoDeBusqueda } from './texto.ts';

export interface FacetaIndexada {
  readonly claves: readonly string[];
  /** Las obras de cada opción, en el orden de `claves`. */
  readonly conjuntos: readonly Conjunto[];
  /** Las mismas obras en el orden en que las da el catálogo; en las rutas, el orden en que se leen. */
  readonly secuencias: readonly (readonly number[])[];
}

export interface Indice {
  readonly tamano: number;
  readonly catalogo: CatalogoCompacto;
  /** Lo que se puede pedir: las claves de cada faceta y los años del catálogo. */
  readonly universo: Universo;
  /** Título, autores y años de cada obra, plegados para buscar. */
  readonly textos: readonly string[];
  readonly facetas: Readonly<Record<Faceta, FacetaIndexada>>;
  /** `hastaElAnio[k]`: las obras publicadas por primera vez, como muy tarde, `k` años después del primero. */
  readonly hastaElAnio: readonly Conjunto[];
  /** Cada orden, como la lista de todas las posiciones en ese orden. */
  readonly ordenes: Readonly<Record<Orden, Uint32Array>>;
  /** Cuántas obras de toda la biblioteca se publicaron por primera vez cada año. */
  readonly totalPorAnio: readonly number[];
  /** La opción de cada obra, como su lugar en `catalogo.opciones`: su tipo, su acceso y la carpeta de su original. */
  readonly suOpcion: Readonly<Record<FacetaDeUna, Int16Array>>;
}

/** Las facetas en las que cada obra tiene una sola opción y la lista la enseña. */
export type FacetaDeUna = 'tipo' | 'acceso' | 'carpeta';

/** La opción de una obra en una de esas facetas: su tipo, su acceso o la carpeta de su original. */
export function opcionDe(indice: Indice, faceta: FacetaDeUna, posicion: number): Opcion | undefined {
  const lugar = indice.suOpcion[faceta][posicion];
  return lugar === undefined ? undefined : indice.catalogo.opciones[faceta][lugar];
}

/** Para una faceta en la que cada obra tiene una sola opción, la de cada obra. */
function opcionDeCadaObra(tamano: number, miembros: readonly (readonly number[])[]): Int16Array {
  const suya = new Int16Array(tamano).fill(-1);
  miembros.forEach((posiciones, lugar) => {
    for (const posicion of posiciones) suya[posicion] = lugar;
  });
  return suya;
}

const colacion = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

/** Las posiciones ordenadas por `antes`; a igualdad, por posición. */
function permutacion(tamano: number, antes: (a: number, b: number) => number): Uint32Array {
  return Uint32Array.from({ length: tamano }, (_, posicion) => posicion).sort((a, b) => antes(a, b) || a - b);
}

export function indexar(catalogo: CatalogoCompacto): Indice {
  const { obras, anios } = catalogo;
  const tamano = obras.ids.length;
  const anioDe = (p: number): number => obras.aniosOriginales[p] ?? anios.desde;
  const tituloDe = (p: number): string => obras.titulos[p] ?? '';

  // El puesto de cada título en orden alfabético; dos títulos iguales comparten puesto.
  const alfabetico = permutacion(tamano, (a, b) => colacion.compare(tituloDe(a), tituloDe(b)));
  const puesto = new Uint32Array(tamano);
  alfabetico.forEach((p, lugar) => {
    const anterior = alfabetico[lugar - 1];
    const igual = anterior !== undefined && colacion.compare(tituloDe(anterior), tituloDe(p)) === 0;
    puesto[p] = igual ? (puesto[anterior] ?? 0) : lugar;
  });
  const porTitulo = (a: number, b: number): number => (puesto[a] ?? 0) - (puesto[b] ?? 0);

  const anchura = anios.hasta - anios.desde + 1;
  const deCadaAnio = Array.from({ length: anchura }, (): number[] => []);
  for (let p = 0; p < tamano; p += 1) deCadaAnio[anioDe(p) - anios.desde]?.push(p);
  const hastaElAnio: Conjunto[] = [];
  deCadaAnio.reduce((acumuladas, suyas) => {
    const hasta = union(acumuladas, conjuntoCon(tamano, suyas));
    hastaElAnio.push(hasta);
    return hasta;
  }, vacio(tamano));

  const facetas = porFaceta((faceta): FacetaIndexada => ({
    claves: catalogo.opciones[faceta].map(({ clave }) => clave),
    conjuntos: catalogo.miembros[faceta].map((posiciones) => conjuntoCon(tamano, posiciones)),
    secuencias: catalogo.miembros[faceta],
  }));

  return {
    tamano,
    catalogo,
    universo: { opciones: porFaceta((faceta) => facetas[faceta].claves), anios },
    textos: obras.titulos.map((titulo, p) =>
      textoDeBusqueda([titulo, ...(obras.autores[p] ?? []), String(anioDe(p)), String(obras.anios[p] ?? '')]),
    ),
    facetas,
    hastaElAnio,
    ordenes: {
      anio: permutacion(tamano, (a, b) => anioDe(a) - anioDe(b) || porTitulo(a, b)),
      'anio-desc': permutacion(tamano, (a, b) => anioDe(b) - anioDe(a) || porTitulo(a, b)),
      titulo: permutacion(tamano, (a, b) => porTitulo(a, b) || anioDe(a) - anioDe(b)),
      lectura: permutacion(tamano, () => 0),
    },
    totalPorAnio: deCadaAnio.map((suyas) => suyas.length),
    suOpcion: {
      tipo: opcionDeCadaObra(tamano, catalogo.miembros.tipo),
      acceso: opcionDeCadaObra(tamano, catalogo.miembros.acceso),
      carpeta: Int16Array.from(obras.carpetas),
    },
  };
}

/** Las obras publicadas por primera vez entre dos años, los dos incluidos. */
export function entreAnios(indice: Indice, anios: Intervalo): Conjunto {
  const { desde } = indice.universo.anios;
  const ultimo = Math.min(anios.hasta - desde, indice.hastaElAnio.length - 1);
  const primero = Math.max(anios.desde - desde, 0);
  if (primero > ultimo) return vacio(indice.tamano);
  const hasta = indice.hastaElAnio[ultimo] ?? vacio(indice.tamano);
  // Antes del primer año del catálogo no hay ninguna obra que quitar.
  return sin(hasta, indice.hastaElAnio[primero - 1] ?? vacio(indice.tamano));
}
