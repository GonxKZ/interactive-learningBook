/**
 * Lo que se cuenta de una pieza, sacado de su anatomía: qué es, para qué está, cómo funciona, con qué está unida, en
 * qué casos interviene y qué deja de funcionar sin ella. Quien escribe la lámina no tiene que repetir nada.
 */
import { indexarAnatomia } from '../anatomia/anatomia.ts';
import type { Anatomia, Pieza } from '../anatomia/anatomia.ts';
import { LECTURAS } from '../anatomia/relacion.ts';
import type { IdPieza } from '../compartido/identificadores.ts';

export interface Union {
  readonly verbo: string;
  readonly pieza: IdPieza;
  readonly nombre: string;
  readonly explicacion: string;
  readonly enOtraLamina: boolean;
}

export interface Caso {
  readonly titulo: string;
  /** Lo que hace la pieza en ese caso, paso a paso. */
  readonly textos: readonly string[];
}

export interface Relato {
  readonly pieza: Pieza;
  readonly uniones: readonly Union[];
  readonly casos: readonly Caso[];
  /** Nombres de lo que cae con ella, además de sus propias partes. */
  readonly caen: readonly string[];
}

export function relatoDe(anatomia: Anatomia, id: IdPieza, yaContados: readonly string[]): Relato {
  const indice = indexarAnatomia(anatomia);
  const pieza = indice.pieza(id);
  if (pieza === null) throw new Error(`No hay nada escrito sobre la pieza «${id}»`);
  const matices = new Map((anatomia.matices ?? []).map((matiz) => [matiz.id, matiz]));
  const esParteSuya = (otra: IdPieza): boolean => indice.ancestros(otra).some((madre) => madre.id === id);
  return {
    pieza,
    uniones: indice.vinculos(id).map(({ relacion, otra, lamina, sentido }) => {
      const lectura = matices.get(relacion.matiz ?? '') ?? LECTURAS[relacion.tipo];
      return {
        verbo: sentido === 'sale' ? lectura.directa : lectura.inversa,
        pieza: otra,
        nombre: indice.pieza(otra)?.nombre ?? otra,
        explicacion: relacion.explicacion,
        enOtraLamina: lamina !== null,
      };
    }),
    casos: anatomia.recorridos.flatMap(({ id: recorrido, titulo, pasos }) => {
      const textos = pasos.filter((paso) => paso.pieza === id).map(({ texto }) => texto);
      return textos.length === 0 || yaContados.includes(recorrido) ? [] : [{ titulo, textos }];
    }),
    caen: [...indice.sin(id)]
      .filter((otra) => !esParteSuya(otra))
      .map((otra) => indice.pieza(otra)?.nombre ?? otra),
  };
}
