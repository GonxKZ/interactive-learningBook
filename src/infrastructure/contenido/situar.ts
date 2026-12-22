/**
 * De un capítulo leído, lo que necesita la comprobación de la lectura: qué términos usa y cómo, qué temas
 * desarrolla y qué enseña de verdad. Cada cosa conserva la línea en la que está escrita.
 */
import type { IdTermino } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Donde, TextoDeCapitulo, Uso } from '#dominio/curriculo/lectura.ts';
import type { Mencion, Prosa } from '#dominio/curriculo/vocabulario.ts';
import type { CapituloLeido } from './contenido.ts';

export interface TextoSituado {
  readonly texto: TextoDeCapitulo;
  /** La línea de un hueco; `null` si es del capítulo entero. */
  readonly lineaDe: (donde: Donde) => number | null;
}

/** Lo que un componente hace con un término. Los que no llevan su identificador ya salen como defecto. */
function usoDe({ componente, atributos }: CapituloLeido['apariciones'][number]): Uso | null {
  const { id: termino, adelanto } = atributos;
  if (typeof termino !== 'string') return null;
  if (componente === 'Define') return { clase: 'define', termino };
  if (componente !== 'T') return null;
  return { clase: typeof adelanto === 'string' ? 'adelanta' : 'usa', termino };
}

/**
 * Los términos que el texto nombra sin enlazar, en su sitio entre los demás usos. Solo la primera vez de
 * cada uno: si ahí el lector ya lo conoce, también lo conoce después.
 */
function nombrados(
  { prosa, sinEnlazar }: CapituloLeido,
  buscar: (prosa: Prosa) => readonly Mencion[],
): readonly { readonly uso: Uso; readonly linea: number; readonly tras: number }[] {
  const dichos = new Set<IdTermino>();
  const aProposito = new Set(sinEnlazar.map((frase) => frase.toLowerCase()));
  return prosa.flatMap((trozo) =>
    buscar(trozo).flatMap(({ termino, palabra, linea }) => {
      if (dichos.has(termino) || aProposito.has(termino) || aProposito.has(palabra.toLowerCase())) return [];
      dichos.add(termino);
      return [{ uso: { clase: 'nombra' as const, termino, palabra }, linea, tras: trozo.tras }];
    }),
  );
}

/** `original` dice de qué obra es copia otra: quien cita la copia ha cumplido con la obra del plan. */
export function situarTexto(
  capitulo: CapituloLeido,
  original: (elemento: Elemento) => Elemento | null,
  buscar: (prosa: Prosa) => readonly Mencion[] = () => [],
): TextoSituado {
  const { id, apariciones, desarrollos, aportado } = capitulo;
  const marcados = apariciones.flatMap((aparicion, indice) => {
    const uso = usoDe(aparicion);
    return uso === null ? [] : [{ uso, linea: aparicion.linea, tras: indice + 0.5 }];
  });
  // La prosa que va tras n componentes se lee después del componente n y antes del siguiente.
  const usos = [...marcados, ...nombrados(capitulo, buscar)].sort((uno, otro) => uno.tras - otro.tras);
  return {
    texto: {
      capitulo: id,
      usos: usos.map(({ uso }) => uso),
      desarrolla: desarrollos.map(({ tema, palabras }) => ({ tema, palabras })),
      presentes: new Set(aportado.conexiones.map(({ hacia }) => original(hacia) ?? hacia)),
    },
    lineaDe: (donde) => {
      switch (donde.en) {
        case 'uso':
          return usos[donde.indice]?.linea ?? null;
        case 'tema':
          return desarrollos.find(({ tema }) => tema === donde.tema)?.linea ?? null;
        case 'capitulo':
          return null;
      }
    },
  };
}
