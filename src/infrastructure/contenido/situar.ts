/**
 * De un capítulo leído, lo que necesita la comprobación de la lectura: qué términos usa y cómo, qué temas
 * desarrolla y qué enseña de verdad. Cada cosa conserva la línea en la que está escrita.
 */
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Donde, TextoDeCapitulo, Uso } from '#dominio/curriculo/lectura.ts';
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

/** `original` dice de qué obra es copia otra: quien cita la copia ha cumplido con la obra del plan. */
export function situarTexto(
  { id, apariciones, desarrollos, aportado }: CapituloLeido,
  original: (elemento: Elemento) => Elemento | null,
): TextoSituado {
  const usos = apariciones.flatMap((aparicion) => {
    const uso = usoDe(aparicion);
    return uso === null ? [] : [{ uso, linea: aparicion.linea }];
  });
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
