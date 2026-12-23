/**
 * El catálogo del explorador, reducido a lo que hace falta para filtrar y pintar la lista: cabe en un
 * JSON pequeño que el navegador pide solo cuando el lector empieza a explorar.
 *
 * Cada documento sale una vez. El catálogo tiene 85 copias, de obras archivadas en más de una carpeta:
 * aquí la copia suma al original su carpeta, sus temas y sus rutas, y todo lo que solo admite un valor
 * (título, año, tipo, nivel, acceso, licencia) lo pone el original.
 *
 * Los documentos de origen, el material de partida del proyecto, no se publican: no salen ni cuentan. Las obras
 * añadidas tampoco están aquí, porque no son de la biblioteca (`obrasAnadidas`, en `paginas.ts`).
 *
 * Las obras se guardan en orden de lectura: carpeta a carpeta, en el orden en que se apoyan unas en
 * otras, y dentro de cada carpeta como dice `ordenDeLectura`. Así una obra es un número, su posición.
 */
import { ACCESOS, FICHAS_DE_ACCESO } from '#dominio/catalogo/recurso.ts';
import type { Recurso } from '#dominio/catalogo/recurso.ts';
import type { IdHiperarista, IdRecurso, IdRuta } from '#dominio/compartido/identificadores.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import type { Biblioteca } from '../libro/libro.ts';
import { porFaceta } from './filtro.ts';
import type { Faceta } from './filtro.ts';
import { NIVELES_EN_ORDEN, ordenDeLectura } from './lectura.ts';
import {
  FAMILIAS_DE_LICENCIA,
  NOMBRE_DE_NIVEL,
  NOMBRE_DE_TIPO,
  nombreDeRuta,
  TIPOS_EN_ORDEN,
} from './nombres.ts';

export interface Opcion {
  /** Cómo se pide en la dirección de la página. */
  readonly clave: string;
  /** Cómo se enseña. */
  readonly etiqueta: string;
}

export interface CatalogoCompacto {
  /** Del año más antiguo al más reciente en que se publicó por primera vez alguna obra. */
  readonly anios: Intervalo;
  /** Solo las opciones que tienen alguna obra, en el orden en que se enseñan. */
  readonly opciones: Readonly<Record<Faceta, readonly Opcion[]>>;
  /**
   * Las posiciones de las obras de cada opción, en el mismo orden que `opciones`. Crecientes, salvo en
   * las rutas, que van en el orden en que la ruta propone leerlas.
   */
  readonly miembros: Readonly<Record<Faceta, readonly (readonly number[])[]>>;
  readonly obras: {
    readonly ids: readonly IdRecurso[];
    /** La carpeta del original de cada obra, como su lugar en `opciones.carpeta`. */
    readonly carpetas: readonly number[];
    readonly titulos: readonly string[];
    readonly autores: readonly (readonly string[])[];
    /** Año de la edición que guarda la biblioteca. */
    readonly anios: readonly number[];
    /** Año en que se publicó por primera vez. */
    readonly aniosOriginales: readonly number[];
  };
}

interface Agrupada {
  readonly opcion: Opcion;
  readonly posiciones: readonly number[];
}

const sinVacias = (grupos: readonly Agrupada[]): readonly Agrupada[] =>
  grupos.filter(({ posiciones }) => posiciones.length > 0);

/** Las posiciones de cada valor, en el orden de `valores`, de las obras para las que `tiene` dice sí. */
function agrupar<Valor>(
  valores: readonly Valor[],
  cuantas: number,
  tiene: (posicion: number, valor: Valor) => boolean,
  opcion: (valor: Valor) => Opcion,
): readonly Agrupada[] {
  const todas = Array.from({ length: cuantas }, (_, posicion) => posicion);
  return sinVacias(
    valores.map((valor) => ({ opcion: opcion(valor), posiciones: todas.filter((p) => tiene(p, valor)) })),
  );
}

/** Repite una clave añadiendo «-2», «-3»… si ya está cogida. */
function reservar(clave: string, usadas: Set<string>): string {
  let unica = clave;
  for (let vez = 2; usadas.has(unica); vez += 1) unica = `${clave}-${vez}`;
  usadas.add(unica);
  return unica;
}

const colacion = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

function licencias(familias: readonly string[]): readonly (Opcion & { readonly familia: string })[] {
  const presentes = new Set(familias);
  const conocidas = FAMILIAS_DE_LICENCIA.filter(({ familia }) => presentes.has(familia));
  const usadas = new Set(conocidas.map(({ clave }) => clave));
  const desconocidas = [...presentes]
    .filter((familia) => !FAMILIAS_DE_LICENCIA.some((conocida) => conocida.familia === familia))
    .sort((a, b) => colacion.compare(a, b) || (a < b ? -1 : 1))
    .map((familia) => {
      const propia = familia
        .toLowerCase()
        .normalize('NFKD')
        .replace(/\p{M}/gu, '')
        .replace(/[^a-z0-9]+/gu, '-')
        .replace(/^-|-$/gu, '');
      return { familia, etiqueta: familia, clave: reservar(propia === '' ? 'otra' : propia, usadas) };
    });
  return [...conocidas, ...desconocidas];
}

/** Cómo se pide un tema en la dirección del explorador. */
export const claveDeTema = (id: IdHiperarista): string => id.replace(/^he-/u, '');

/** Cómo se pide una ruta: por su número, que es como la nombra el libro. */
export const claveDeRuta = (id: IdRuta): string =>
  /^track-0*(\d+)-/u.exec(id)?.[1] ?? id.replace(/^track-/u, '');

/** Si una obra se enseña en el sitio. Su acceso lo dice: un documento de origen no se publica. */
export function sePublica(recurso: Pick<Recurso, 'acceso'>): boolean {
  return recurso.acceso !== 'documento-de-origen';
}

/** Si una obra es de la biblioteca descargada. Las añadidas se citan, pero no se cuentan con ella. */
export function esDeLaBiblioteca(recurso: Pick<Recurso, 'anadida'>): boolean {
  return recurso.anadida === undefined;
}

/**
 * El plan del libro añade una faceta más: la pregunta que contesta cada capítulo, con las obras en las
 * que se apoya y las que propone para seguir. Sin plan, no hay preguntas.
 */
export function compactar(
  biblioteca: Pick<Biblioteca, 'recursos' | 'hipergrafo'>,
  plan: readonly PlanDeVolumen[] = [],
): CatalogoCompacto {
  const { hipergrafo } = biblioteca;
  const recursos = new Map([...biblioteca.recursos].filter(([, recurso]) => esDeLaBiblioteca(recurso)));

  /**
   * El documento del que `id` es copia, siguiendo la cadena. Si no es copia de nada que exista, o la
   * cadena da la vuelta, cada uno es su propio original.
   */
  const originalDe = (id: IdRecurso): IdRecurso => {
    const vistos = new Set<IdRecurso>();
    let actual = id;
    while (!vistos.has(actual)) {
      vistos.add(actual);
      const siguiente = recursos.get(actual)?.copiaDe ?? null;
      if (siguiente === null || !recursos.has(siguiente)) return actual;
      actual = siguiente;
    }
    return id;
  };

  const documentos = [...recursos.values()].filter(
    (recurso) => originalDe(recurso.id) === recurso.id && sePublica(recurso),
  );
  const carpetas = [...new Set(documentos.map(({ carpeta }) => carpeta))].sort();
  const enOrden: readonly Recurso[] = carpetas.flatMap((carpeta) => {
    const suyas = documentos.filter((documento) => documento.carpeta === carpeta);
    const porId = new Map(suyas.map((documento) => [documento.id, documento]));
    return ordenDeLectura(suyas, originalDe).flatMap((id) => porId.get(id) ?? []);
  });

  const posicionDe = new Map(enOrden.map((documento, posicion) => [documento.id, posicion]));
  const posicion = (id: IdRecurso): number | undefined => posicionDe.get(originalDe(id));
  const deMenorAMayor = (ids: readonly IdRecurso[]): readonly number[] =>
    [...new Set(ids.flatMap((id) => posicion(id) ?? []))].sort((a, b) => a - b);
  const cuantas = enOrden.length;
  const obra = (p: number): Recurso | undefined => enOrden[p];

  const carpetasDe = enOrden.map((documento) => new Set([documento.carpeta]));
  for (const recurso of recursos.values()) {
    const p = posicion(recurso.id);
    if (p !== undefined) carpetasDe[p]?.add(recurso.carpeta);
  }
  const titulosDeCarpeta = new Map(hipergrafo.carpetas.map(({ id, titulo }) => [id, titulo]));
  const todasLasCarpetas = [...new Set([...recursos.values()].map(({ carpeta }) => carpeta))].sort();

  const usadasEnRutas = new Set<string>();
  const familias = licencias(enOrden.map(({ familiaDeLicencia }) => familiaDeLicencia));

  const grupos: Readonly<Record<Faceta, readonly Agrupada[]>> = {
    carpeta: agrupar(
      todasLasCarpetas,
      cuantas,
      (p, carpeta) => carpetasDe[p]?.has(carpeta) ?? false,
      (carpeta) => ({ clave: carpeta.slice(0, 2), etiqueta: titulosDeCarpeta.get(carpeta) ?? carpeta }),
    ),
    tipo: agrupar(
      TIPOS_EN_ORDEN,
      cuantas,
      (p, tipo) => obra(p)?.tipo === tipo,
      (tipo) => ({ clave: tipo, etiqueta: NOMBRE_DE_TIPO[tipo] }),
    ),
    nivel: agrupar(
      NIVELES_EN_ORDEN,
      cuantas,
      (p, nivel) => obra(p)?.nivel === nivel,
      (nivel) => ({ clave: nivel, etiqueta: NOMBRE_DE_NIVEL[nivel] }),
    ),
    acceso: agrupar(
      ACCESOS,
      cuantas,
      (p, acceso) => obra(p)?.acceso === acceso,
      (acceso) => ({ clave: acceso, etiqueta: FICHAS_DE_ACCESO[acceso].etiqueta }),
    ),
    licencia: agrupar(
      familias,
      cuantas,
      (p, { familia }) => obra(p)?.familiaDeLicencia === familia,
      ({ clave, etiqueta }) => ({ clave, etiqueta }),
    ),
    tema: sinVacias(
      hipergrafo.hiperaristas.map((tema) => ({
        opcion: { clave: claveDeTema(tema.id), etiqueta: tema.titulo },
        posiciones: deMenorAMayor(tema.recursos),
      })),
    ),
    ruta: sinVacias(
      hipergrafo.rutas.map((ruta) => ({
        opcion: { clave: claveDeRuta(ruta.id), etiqueta: nombreDeRuta(ruta.titulo) },
        posiciones: [...new Set(ruta.recursos.flatMap((id) => posicion(id) ?? []))],
      })),
    ).map(({ opcion, posiciones }) => ({
      opcion: { ...opcion, clave: reservar(opcion.clave, usadasEnRutas) },
      posiciones,
    })),
    capitulo: sinVacias(
      capitulosDe(plan).map(({ id, pregunta, fuentes, lecturas }) => ({
        opcion: { clave: id, etiqueta: pregunta },
        posiciones: deMenorAMayor([...fuentes, ...lecturas]),
      })),
    ),
  };

  const aniosOriginales = enOrden.map(({ anioOriginal }) => anioOriginal);
  const lugarDeCarpeta = new Map(grupos.carpeta.map(({ opcion }, lugar) => [opcion.clave, lugar]));
  return {
    anios:
      cuantas === 0
        ? { desde: 0, hasta: 0 }
        : { desde: Math.min(...aniosOriginales), hasta: Math.max(...aniosOriginales) },
    opciones: porFaceta((faceta) => grupos[faceta].map(({ opcion }) => opcion)),
    miembros: porFaceta((faceta) => grupos[faceta].map(({ posiciones }) => posiciones)),
    obras: {
      ids: enOrden.map(({ id }) => id),
      carpetas: enOrden.map(({ carpeta }) => lugarDeCarpeta.get(carpeta.slice(0, 2)) ?? 0),
      titulos: enOrden.map(({ titulo }) => titulo),
      autores: enOrden.map(({ autores }) => [...autores]),
      anios: enOrden.map(({ anio }) => anio),
      aniosOriginales,
    },
  };
}
