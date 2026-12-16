/**
 * La lectura, comprobada como un programa.
 *
 * Un compilador rechaza un nombre que se usa antes de declararse. Aquí se aplica la misma regla a las
 * ideas: leyendo en orden, ningún concepto puede usarse antes de haberse construido. Cuando adelantar
 * una idea es inevitable, hay que decirlo y dar en ese momento lo imprescindible para seguir.
 */
import type { IdCapitulo, IdTermino } from '../compartido/identificadores.ts';
import type { PlanDeVolumen } from './capitulo.ts';
import { capitulosDe } from './cobertura.ts';

/** Lo que el texto de un capítulo hace con los conceptos, en el orden en que aparece. */
export type Uso =
  /** Construye el concepto: aquí se entiende por primera vez. */
  | { readonly clase: 'define'; readonly termino: IdTermino }
  /** Da el concepto por sabido. */
  | { readonly clase: 'usa'; readonly termino: IdTermino }
  /** Lo nombra antes de tiempo, lo reconoce y explica en una frase lo que hace falta saber por ahora. */
  | { readonly clase: 'adelanta'; readonly termino: IdTermino };

export interface TextoDeCapitulo {
  readonly capitulo: IdCapitulo;
  readonly usos: readonly Uso[];
  /** Temas del plan que el texto declara desarrollar. */
  readonly desarrolla: readonly string[];
}

/** Dónde se construye cada término, según el plan. */
export function responsables(plan: readonly PlanDeVolumen[]): ReadonlyMap<IdTermino, IdCapitulo> {
  return new Map(capitulosDe(plan).flatMap((c) => c.terminos.map((termino) => [termino, c.id] as const)));
}

/**
 * Todos los puntos en los que un lector que empieza por la primera página se encontraría con algo que
 * nadie le ha explicado, y todas las promesas del plan que el texto no cumple.
 */
export function huecosDeLectura(
  plan: readonly PlanDeVolumen[],
  textos: readonly TextoDeCapitulo[],
): readonly string[] {
  const capitulos = capitulosDe(plan);
  const posicion = new Map(capitulos.map((capitulo, indice) => [capitulo.id, indice]));
  const dueno = responsables(plan);
  const defectos: string[] = [];

  for (const { capitulo, usos, desarrolla } of textos) {
    const previsto = capitulos.find((candidato) => candidato.id === capitulo);
    if (previsto === undefined) {
      defectos.push(`${capitulo} tiene texto pero no figura en el plan`);
      continue;
    }
    const aqui = posicion.get(capitulo) ?? 0;
    const construidos = new Set<IdTermino>();
    for (const { clase, termino } of usos) {
      const responsable = dueno.get(termino);
      if (clase === 'define') {
        if (construidos.has(termino)) defectos.push(`${capitulo} define «${termino}» dos veces`);
        else if (responsable !== capitulo) {
          defectos.push(
            `${capitulo} define «${termino}», que corresponde a ${responsable ?? 'ningún capítulo'}`,
          );
        }
        construidos.add(termino);
        continue;
      }
      if (responsable === undefined) {
        defectos.push(`${capitulo} nombra «${termino}», que ningún capítulo construye`);
        continue;
      }
      const sabido = construidos.has(termino) || (posicion.get(responsable) ?? 0) < aqui;
      if (clase === 'usa' && !sabido) {
        defectos.push(`${capitulo} da por sabido «${termino}» antes de construirlo (${responsable})`);
      }
      if (clase === 'adelanta' && sabido) {
        defectos.push(`${capitulo} adelanta «${termino}», que el lector ya conoce de ${responsable}`);
      }
    }
    for (const termino of previsto.terminos) {
      if (!construidos.has(termino)) defectos.push(`${capitulo} no construye «${termino}», como prometía`);
    }
    const prometidos = previsto.temas.map((tema) => tema.id);
    for (const tema of prometidos) {
      if (!desarrolla.includes(tema)) defectos.push(`${capitulo} no desarrolla el tema «${tema}»`);
    }
    for (const tema of desarrolla) {
      if (!prometidos.includes(tema))
        defectos.push(`${capitulo} dice desarrollar «${tema}», que no está en su plan`);
    }
  }
  return defectos;
}
