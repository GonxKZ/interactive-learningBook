/**
 * Del catálogo original a los `Recurso` del dominio (ADR 0003, «Qué cambia al pasar del catálogo al
 * libro»). Las decisiones que no pueden sacarse del propio catálogo llegan en tablas escritas a mano:
 * el acceso de los borradores y las propuestas, y qué es cada prerrequisito dudoso.
 *
 * Las fichas reescritas en español natural (`datos/textos/obras/<NN>.jsonl`) sustituyen a los textos
 * del catálogo. Si una obra todavía no tiene la suya, se usa el del catálogo y se cuenta.
 */
import type { IdRecurso } from '../compartido/identificadores.ts';
import { analizarMarcado } from '../texto/marcado.ts';
import { clasificarAccesos } from './acceso.ts';
import type { DecisionDeAcceso } from './acceso.ts';
import { originalesDeLasCopias } from './copias.ts';
import type { Categoria, NivelDelCatalogo, ObraOriginal } from './original.ts';
import { resolverPrerrequisitos } from './prerrequisitos.ts';
import type { Nivel, Prerrequisito, Recurso, TipoDeRecurso } from './recurso.ts';

export interface FichaEscrita {
  readonly id: IdRecurso;
  /** Los dos dígitos del archivo en el que llegó: «07» para `datos/textos/obras/07.jsonl`. */
  readonly carpeta: string;
  readonly porQueImporta: string;
  readonly resumen: string;
}

export interface CorreccionesDelCatalogo {
  readonly accesos: ReadonlyMap<IdRecurso, DecisionDeAcceso>;
  readonly prerrequisitos: ReadonlyMap<string, Prerrequisito>;
  readonly fichas: readonly FichaEscrita[];
}

export interface CatalogoTraducido {
  /** En el orden en que llegan las obras. */
  readonly recursos: ReadonlyMap<IdRecurso, Recurso>;
  /** Obras que todavía usan el texto del catálogo. */
  readonly sinFicha: readonly IdRecurso[];
  readonly problemas: readonly string[];
}

const TIPOS: Readonly<Record<Categoria, TipoDeRecurso>> = {
  paper: 'articulo',
  especificacion: 'especificacion',
  libro: 'libro',
  guia_curso: 'curso',
  referencia_comercial: 'comercial',
};

const NIVELES: Readonly<Record<NivelDelCatalogo, Nivel>> = {
  intro: 'introductorio',
  intermedio: 'intermedio',
  avanzado: 'avanzado',
  referencia: 'consulta',
};

const minuscula = (texto: string): string => `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`;

function fichasValidas(
  obras: ReadonlyMap<IdRecurso, ObraOriginal>,
  fichas: readonly FichaEscrita[],
  problemas: string[],
): ReadonlyMap<IdRecurso, FichaEscrita> {
  const veces = new Map<IdRecurso, number>();
  for (const { id } of fichas) veces.set(id, (veces.get(id) ?? 0) + 1);
  for (const [id, n] of veces) if (n > 1) problemas.push(`La ficha de «${id}» está escrita ${n} veces.`);

  const validas = new Map<IdRecurso, FichaEscrita>();
  for (const ficha of fichas) {
    const obra = obras.get(ficha.id);
    if (validas.has(ficha.id)) continue;
    if (obra === undefined) {
      problemas.push(
        `La ficha de «${ficha.id}», en el archivo ${ficha.carpeta}, no corresponde a ninguna obra.`,
      );
      continue;
    }
    if (!obra.topic_folder.startsWith(`${ficha.carpeta}_`)) {
      problemas.push(
        `La ficha de «${ficha.id}» está en el archivo ${ficha.carpeta} y la obra es de ${obra.topic_folder}.`,
      );
      continue;
    }
    const errores = [
      ...analizarMarcado(ficha.resumen).errores.map((error) => `del resumen: ${minuscula(error)}`),
      ...analizarMarcado(ficha.porQueImporta).errores.map(
        (error) => `de «porQueImporta»: ${minuscula(error)}`,
      ),
    ];
    for (const error of errores) problemas.push(`La ficha de «${ficha.id}» tiene mal el marcado ${error}.`);
    if (errores.length === 0) validas.set(ficha.id, ficha);
  }
  return validas;
}

export function traducirCatalogo(
  obras: readonly ObraOriginal[],
  correcciones: CorreccionesDelCatalogo,
): CatalogoTraducido {
  const porId = new Map(obras.map((obra) => [obra.id, obra]));
  const originales = originalesDeLasCopias(obras);
  const { accesos, problemas: deAcceso } = clasificarAccesos(obras, correcciones.accesos);
  const { prerrequisitos, problemas: dePrerrequisitos } = resolverPrerrequisitos(
    obras,
    correcciones.prerrequisitos,
  );
  const problemas = [...deAcceso, ...dePrerrequisitos];
  const fichas = fichasValidas(porId, correcciones.fichas, problemas);

  const recursos = new Map<IdRecurso, Recurso>();
  const sinFicha: IdRecurso[] = [];
  for (const obra of obras) {
    const copiaDe = originales.get(obra.id) ?? null;
    const original = porId.get(copiaDe ?? obra.id) ?? obra;
    const ficha = fichas.get(obra.id);
    if (ficha === undefined) sinFicha.push(obra.id);
    recursos.set(obra.id, {
      id: obra.id,
      titulo: obra.title,
      autores: obra.authors,
      anio: obra.year,
      anioOriginal: obra.first_year,
      tipo: TIPOS[obra.category],
      carpeta: obra.topic_folder,
      temas: obra.subtopics,
      nivel: NIVELES[obra.level],
      idioma: obra.language,
      url: obra.canonical_url,
      archivo:
        obra.local_path === null || obra.sha256 === null || obra.size_bytes === null
          ? null
          : {
              ruta: obra.local_path,
              sha256: obra.sha256,
              bytes: obra.size_bytes,
              formato: obra.format,
              paginas: obra.pdf_pages,
            },
      copiaDe,
      acceso: accesos.get(obra.id) ?? 'copia-autorizada',
      licencia: original.license,
      familiaDeLicencia: original.license_family,
      porQueEsencial: ficha?.porQueImporta ?? obra.why_essential,
      resumen: ficha?.resumen ?? obra.web_ready_summary,
      prerrequisitos: prerrequisitos.get(obra.id) ?? [],
      relacionados: obra.related_ids,
      hiperaristas: obra.hyperedge_ids,
      hitos: obra.milestone_ids,
      rutas: obra.reading_tracks,
    });
  }
  return { recursos, sinFicha, problemas };
}
