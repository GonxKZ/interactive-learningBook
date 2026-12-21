/**
 * Lo que conviene saber antes de abrir cada obra. El catálogo lo escribe todo en la misma lista: 260
 * identificadores de obras, 29 de carpetas, saberes con palabras («C++ básico») y 467 identificadores
 * que no existen, casi todos formas cortas de uno que sí existe («beej-c» por «04-libro-2026-beej-c»).
 *
 * Lo dudoso lo resuelve una tabla escrita a mano (`datos/correcciones/prerrequisitos.json`): todo lo que
 * parece un identificador y no lo es tiene que estar en ella. El resto del texto libre es un saber.
 */
import { esIdCarpeta } from '../compartido/identificadores.ts';
import type { IdRecurso } from '../compartido/identificadores.ts';
import { originalesDeLasCopias } from './copias.ts';
import type { ObraOriginal } from './original.ts';
import type { Prerrequisito } from './recurso.ts';

/** Minúsculas y cifras unidas por guiones, guiones bajos o puntos, sin espacios: así se escribe un identificador. */
const PARECE_IDENTIFICADOR = /^[a-z0-9]+(?:[-_.][a-z0-9]+)*$/u;

export interface PrerrequisitosResueltos {
  readonly prerrequisitos: ReadonlyMap<IdRecurso, readonly Prerrequisito[]>;
  readonly problemas: readonly string[];
}

const claveDe = (prerrequisito: Prerrequisito): string =>
  prerrequisito.clase === 'saber'
    ? `saber:${prerrequisito.texto}`
    : `${prerrequisito.clase}:${prerrequisito.id}`;

export function resolverPrerrequisitos(
  obras: readonly ObraOriginal[],
  tabla: ReadonlyMap<string, Prerrequisito>,
): PrerrequisitosResueltos {
  const existe = new Set(obras.map((obra) => obra.id));
  const originales = originalesDeLasCopias(obras);
  const mismaObra = (a: IdRecurso, b: IdRecurso): boolean =>
    (originales.get(a) ?? a) === (originales.get(b) ?? b);
  const problemas: string[] = [];
  const usadas = new Set<string>();

  for (const [texto, destino] of tabla) {
    if (existe.has(texto) || esIdCarpeta(texto)) {
      problemas.push(`La tabla de prerrequisitos corrige «${texto}», que ya es una obra o una carpeta.`);
    } else if (destino.clase === 'obra' && !existe.has(destino.id)) {
      problemas.push(
        `La tabla de prerrequisitos lleva «${texto}» a «${destino.id}», que no está en el catálogo.`,
      );
    }
  }

  function resolver(obra: ObraOriginal, texto: string): Prerrequisito | null {
    const corregido = tabla.get(texto);
    if (corregido !== undefined) {
      usadas.add(texto);
      return corregido;
    }
    if (existe.has(texto)) return { clase: 'obra', id: texto };
    if (esIdCarpeta(texto)) return { clase: 'carpeta', id: texto };
    if (PARECE_IDENTIFICADOR.test(texto)) {
      problemas.push(
        `«${obra.id}»: el prerrequisito «${texto}» parece el identificador de una obra que no existe; la tabla de prerrequisitos tiene que decir qué es.`,
      );
      return null;
    }
    return { clase: 'saber', texto };
  }

  const prerrequisitos = new Map<IdRecurso, readonly Prerrequisito[]>();
  for (const obra of obras) {
    const vistos = new Set<string>();
    const lista: Prerrequisito[] = [];
    for (const texto of obra.prerequisites) {
      const prerrequisito = resolver(obra, texto);
      if (prerrequisito === null || vistos.has(claveDe(prerrequisito))) continue;
      if (prerrequisito.clase === 'obra' && mismaObra(prerrequisito.id, obra.id)) {
        problemas.push(`«${obra.id}»: el prerrequisito «${texto}» lleva a la propia obra.`);
        continue;
      }
      vistos.add(claveDe(prerrequisito));
      lista.push(prerrequisito);
    }
    prerrequisitos.set(obra.id, lista);
  }

  for (const texto of tabla.keys()) {
    if (!usadas.has(texto) && !existe.has(texto) && !esIdCarpeta(texto)) {
      problemas.push(`La tabla de prerrequisitos corrige «${texto}», que ninguna obra pide.`);
    }
  }
  return { prerrequisitos, problemas };
}
