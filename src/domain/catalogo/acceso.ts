/**
 * Qué se puede hacer con cada obra (ADR 0003). El catálogo lo dice con 43 expresiones distintas; el
 * libro usa las ocho clases de `Acceso`, asignadas con esta regla y en este orden:
 *
 *   1. documento de origen       el catálogo la agrupa como `user_original_source`
 *   2. referencia comercial      la agrupa como `commercial_reference`
 *   3. gratuita en parte         lo dice una de sus cuatro expresiones
 *   4. lo que diga la tabla      `datos/correcciones/accesos.json`, escrita a mano (borradores y propuestas)
 *   5. obra abierta              su familia de licencia permite compartirla
 *   6. documentación oficial     la agrupa como `official_spec_or_docs`
 *   7. copia autorizada          todo lo demás
 *
 * Una copia tiene el acceso de su original: es el mismo archivo.
 */
import type { Acceso } from './recurso.ts';
import type { IdRecurso } from '../compartido/identificadores.ts';
import { originalesDeLasCopias } from './copias.ts';
import { FAMILIAS_ANADIDAS } from './original.ts';
import type { FamiliaDeLicencia, ObraOriginal } from './original.ts';

const GRATUITA_EN_PARTE: ReadonlySet<string> = new Set([
  'Recurso parcialmente gratuito: capítulos, muestras, diapositivas o laboratorios',
  'parcial_gratuito',
  'partial_free_sample',
  'recurso_parcialmente_gratuito',
]);

/** Expresiones que no bastan para decidir: un borrador de norma y una propuesta se leen de otra manera. */
const PIDEN_DECISION: ReadonlySet<string> = new Set([
  'borrador_estandar_publico',
  'official_standards_working_paper',
]);

/** Las familias cuya licencia permite compartir la obra. */
const FAMILIAS_ABIERTAS: ReadonlySet<FamiliaDeLicencia> = new Set<FamiliaDeLicencia>([
  'Apache-2.0',
  'BSD / ISC',
  'CC0 / Public Domain',
  'Creative Commons BY',
  'Creative Commons BY-NC',
  'Creative Commons BY-SA',
  'GNU GPL / GFDL',
  'MIT',
  'MIT / Apache-2.0 Dual',
  ...FAMILIAS_ANADIDAS,
]);

/** Lo que la tabla puede decidir. Que una obra sea de origen o comercial lo dice el catálogo. */
export type AccesoDecidido = Exclude<Acceso, 'documento-de-origen' | 'referencia-comercial'>;

export interface DecisionDeAcceso {
  readonly acceso: AccesoDecidido;
  readonly motivo: string;
}

/** Lo que el catálogo ya decide antes de mirar la tabla (pasos 1 a 3). */
type AccesoFijado = Exclude<Acceso, AccesoDecidido> | 'parcialmente-gratuita';

function accesoFijado(obra: ObraOriginal): AccesoFijado | null {
  if (obra.access_group === 'user_original_source') return 'documento-de-origen';
  if (obra.access_group === 'commercial_reference') return 'referencia-comercial';
  if (GRATUITA_EN_PARTE.has(obra.access_type)) return 'parcialmente-gratuita';
  return null;
}

const NOMBRE_FIJADO: Readonly<Record<AccesoFijado, string>> = {
  'documento-de-origen': 'documento de origen',
  'referencia-comercial': 'referencia comercial',
  'parcialmente-gratuita': 'gratuita en parte',
};

/** La regla para una obra que no es copia. */
export function accesoSegunLaRegla(obra: ObraOriginal, decision: DecisionDeAcceso | undefined): Acceso {
  const fijado = accesoFijado(obra);
  if (fijado !== null) return fijado;
  if (decision !== undefined) return decision.acceso;
  if (FAMILIAS_ABIERTAS.has(obra.license_family)) return 'obra-abierta';
  if (obra.access_group === 'official_spec_or_docs') return 'documentacion-oficial';
  return 'copia-autorizada';
}

export interface AccesosClasificados {
  readonly accesos: ReadonlyMap<IdRecurso, Acceso>;
  readonly problemas: readonly string[];
}

export function clasificarAccesos(
  obras: readonly ObraOriginal[],
  tabla: ReadonlyMap<IdRecurso, DecisionDeAcceso>,
): AccesosClasificados {
  const porId = new Map(obras.map((obra) => [obra.id, obra]));
  const originales = originalesDeLasCopias(obras);
  const problemas: string[] = [];

  for (const id of tabla.keys()) {
    const obra = porId.get(id);
    const original = originales.get(id);
    if (obra === undefined) problemas.push(`La tabla de accesos nombra «${id}», que no está en el catálogo.`);
    else if (original !== undefined) {
      problemas.push(
        `La tabla de accesos nombra «${id}», que es una copia: se decide en su original, «${original}».`,
      );
    } else {
      const fijado = accesoFijado(obra);
      if (fijado !== null) {
        problemas.push(
          `La tabla de accesos no puede cambiar «${id}»: el catálogo ya la hace ${NOMBRE_FIJADO[fijado]}.`,
        );
      }
    }
  }

  const accesos = new Map<IdRecurso, Acceso>();
  for (const obra of obras) {
    const original = porId.get(originales.get(obra.id) ?? obra.id) ?? obra;
    const decision = tabla.get(original.id);
    if (PIDEN_DECISION.has(obra.access_type) && decision === undefined && accesoFijado(original) === null) {
      const deQuien = original === obra ? '' : ` de su original, «${original.id}»`;
      problemas.push(
        `«${obra.id}»: el catálogo la llama «${obra.access_type}», que puede ser un borrador de norma o una propuesta; la tabla de accesos tiene que decir cuál${deQuien}.`,
      );
    }
    accesos.set(obra.id, accesoSegunLaRegla(original, decision));
  }
  return { accesos, problemas };
}
