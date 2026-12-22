/**
 * Lo que el catálogo dice mal de una obra, comprobado abriendo su archivo: un título que no es el del
 * documento, autores que no lo firman, un año o una licencia equivocados, una dirección que lleva a otro
 * sitio o un archivo que es otro documento.
 *
 * El catálogo no se toca. Las filas (`datos/correcciones/catalogo.json`) se aplican al traducir y cada
 * una guarda lo que decía el catálogo, lo que debe decir, por qué y dónde se comprueba. Una fila cuyo
 * dato original ya no es el del catálogo no se aplica: es un error, porque el catálogo ha cambiado por
 * debajo y hay que volver a mirarla.
 */
import type { IdRecurso } from '../compartido/identificadores.ts';
import type { CorreccionAplicada } from '../hipergrafo/textos.ts';
import { originalesDeLasCopias } from './copias.ts';
import type { FamiliaDeLicencia, ObraOriginal } from './original.ts';

interface Fila<C extends string, D, N> {
  readonly id: IdRecurso;
  /** El campo del catálogo, en inglés. */
  readonly campo: C;
  /** Lo que dice el catálogo, entero. */
  readonly dice: D;
  readonly debeDecir: N;
  /** Lo que la página de la obra puede contar. */
  readonly motivo: string;
  /** Dónde se ve: la página, el encabezado o el pie del documento. */
  readonly prueba: string;
}

export type CorreccionDeObra =
  | Fila<'title' | 'license' | 'canonical_url', string, string>
  | Fila<'authors', readonly string[], readonly string[]>
  | Fila<'year' | 'first_year', number, number>
  | Fila<'license_family', FamiliaDeLicencia, FamiliaDeLicencia>
  /** El archivo guardado es otro documento: la obra se queda sin archivo. */
  | Fila<'local_path', string, null>;

export interface ObrasCorregidas {
  readonly obras: readonly ObraOriginal[];
  readonly anotaciones: ReadonlyMap<IdRecurso, readonly CorreccionAplicada[]>;
  readonly problemas: readonly string[];
}

/** Cómo se llama cada campo en el dominio. */
const NOMBRES: Readonly<Record<CorreccionDeObra['campo'], string>> = {
  title: 'titulo',
  authors: 'autores',
  year: 'anio',
  first_year: 'anioOriginal',
  license: 'licencia',
  license_family: 'familiaDeLicencia',
  canonical_url: 'url',
  local_path: 'archivo',
};

const DE_LA_ORIGINAL: ReadonlySet<CorreccionDeObra['campo']> = new Set(['license', 'license_family']);

const comoTexto = (valor: string | number | readonly string[] | null): string =>
  Array.isArray(valor) ? valor.join(', ') : String(valor);

const iguales = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

function aplicar(obra: ObraOriginal, fila: CorreccionDeObra): ObraOriginal {
  switch (fila.campo) {
    case 'title':
      return { ...obra, title: fila.debeDecir };
    case 'license':
      return { ...obra, license: fila.debeDecir };
    case 'canonical_url':
      return { ...obra, canonical_url: fila.debeDecir };
    case 'authors':
      return { ...obra, authors: fila.debeDecir };
    case 'year':
      return { ...obra, year: fila.debeDecir };
    case 'first_year':
      return { ...obra, first_year: fila.debeDecir };
    case 'license_family':
      return { ...obra, license_family: fila.debeDecir };
    case 'local_path':
      return { ...obra, local_path: null };
  }
}

export function corregirObras(
  obras: readonly ObraOriginal[],
  correcciones: readonly CorreccionDeObra[],
): ObrasCorregidas {
  const corregidas = new Map(obras.map((obra) => [obra.id, obra]));
  const originales = originalesDeLasCopias(obras);
  const anotaciones = new Map<IdRecurso, CorreccionAplicada[]>();
  const problemas: string[] = [];

  const veces = new Map<string, number>();
  for (const { id, campo } of correcciones)
    veces.set(`«${id}».${campo}`, (veces.get(`«${id}».${campo}`) ?? 0) + 1);
  for (const [donde, n] of veces) {
    if (n > 1) problemas.push(`La corrección de ${donde} aparece ${n} veces.`);
  }

  const vistas = new Set<string>();
  for (const fila of correcciones) {
    const donde = `La corrección de «${fila.id}».${fila.campo}`;
    if (vistas.has(donde)) continue;
    vistas.add(donde);
    const obra = corregidas.get(fila.id);
    const original = originales.get(fila.id);
    if (obra === undefined) {
      problemas.push(`${donde} nombra una obra que no está en el catálogo.`);
      continue;
    }
    const actual = obra[fila.campo];
    if (!iguales(actual, fila.dice)) {
      problemas.push(`${donde} ya no corresponde: el catálogo dice «${comoTexto(actual)}».`);
    } else if (iguales(fila.dice, fila.debeDecir)) {
      problemas.push(`${donde} no cambia nada.`);
    } else if (original !== undefined && DE_LA_ORIGINAL.has(fila.campo)) {
      problemas.push(`${donde} va en su original, «${original}»: una copia toma su licencia.`);
    } else {
      corregidas.set(fila.id, aplicar(obra, fila));
      const anotacion: CorreccionAplicada = {
        campo: NOMBRES[fila.campo],
        clase: 'contenido',
        decia: comoTexto(fila.dice),
        motivo: fila.motivo,
        fuentes: [],
      };
      anotaciones.set(fila.id, [...(anotaciones.get(fila.id) ?? []), anotacion]);
    }
  }
  return { obras: [...corregidas.values()], anotaciones, problemas };
}

/**
 * Lo que una corrección puede romper: una edición anterior a la primera, o un archivo que se quita de una
 * obra y sigue en su copia. Los defectos que ya trae el catálogo los señala `coherencia.ts`.
 */
export function defectosTrasCorregir({ obras, anotaciones }: ObrasCorregidas): readonly string[] {
  const porId = new Map(obras.map((obra) => [obra.id, obra]));
  return obras.flatMap((obra) => {
    if (!anotaciones.has(obra.id)) return [];
    const defectos: string[] = [];
    if (obra.first_year > obra.year) {
      defectos.push(
        `Tras corregirla, «${obra.id}» es de ${obra.year} y se publicó por primera vez en ${obra.first_year}.`,
      );
    }
    if (obra.local_path === null) {
      for (const id of obra.shared_sha256_ids) {
        if (typeof porId.get(id)?.local_path === 'string') {
          defectos.push(`«${obra.id}» se queda sin archivo y «${id}», que tiene el mismo, no.`);
        }
      }
    }
    return defectos;
  });
}
