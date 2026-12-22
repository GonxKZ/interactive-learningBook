/**
 * El índice de láminas: cuáles salen, en qué capítulo está cada una y qué número lleva en él. El orden es el del
 * libro, y dentro de un capítulo, el de su texto.
 */
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { IdCapitulo, NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import { numerar } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { ROMANOS } from './volumenes.ts';

/** Cómo sale una lámina en su capítulo: se levanta del papel, está dibujada sin más o solo tiene leyenda. */
export type Hechura = 'levantada' | 'dibujada' | 'leyenda';

export interface LaminaEnIndice {
  readonly id: string;
  readonly hechura: Exclude<Hechura, 'leyenda'>;
  /** El que lleva en el capítulo, que solo numera las que se levantan. */
  readonly numero: number | null;
}

export interface CapituloConLaminas {
  readonly id: IdCapitulo;
  readonly etiqueta: string;
  readonly titulo: string;
  readonly href: string;
  readonly laminas: readonly LaminaEnIndice[];
}

export interface VolumenConLaminas {
  readonly numero: NumeroDeVolumen;
  readonly romano: string;
  readonly nombre: string;
  readonly capitulos: readonly CapituloConLaminas[];
}

/** Las láminas que pone el texto de un capítulo, cada una donde sale por primera vez. */
export function laminasDelTexto(mdx: string): readonly string[] {
  const puestas = mdx.matchAll(/<Lamina\s(?:[^>]*?\s)?id="(?<id>lam-[a-z0-9-]+)"/gu);
  return [...new Set([...puestas].flatMap(({ groups }) => groups?.['id'] ?? []))];
}

/**
 * Los volúmenes y capítulos que tienen algo que enseñar.
 *
 * @param textos El MDX de cada capítulo escrito.
 */
export function indiceDeLaminas(
  plan: readonly PlanDeVolumen[],
  textos: ReadonlyMap<IdCapitulo, string>,
  hechuraDe: (id: string) => Hechura,
  raiz = '/',
): readonly VolumenConLaminas[] {
  const numeros = numerar(plan);
  /** Una lámina que nombran dos capítulos sale una vez, en el primero. */
  const vistas = new Set<string>();
  const enElCapitulo = (texto: string): readonly LaminaEnIndice[] => {
    let numero = 0;
    return laminasDelTexto(texto).flatMap((id): LaminaEnIndice[] => {
      const hechura = hechuraDe(id);
      if (hechura === 'levantada') numero += 1;
      if (hechura === 'leyenda' || vistas.has(id)) return [];
      vistas.add(id);
      return [{ id, hechura, numero: hechura === 'levantada' ? numero : null }];
    });
  };
  return [...plan]
    .sort((a, b) => a.numero - b.numero)
    .map(({ numero, nombre, capitulos }) => ({
      numero,
      romano: ROMANOS[numero],
      nombre,
      capitulos: capitulos.flatMap(({ id, titulo }): CapituloConLaminas[] => {
        const laminas = enElCapitulo(textos.get(id) ?? '');
        if (laminas.length === 0) return [];
        const etiqueta = numeros.get(id)?.etiqueta ?? '';
        return [{ id, etiqueta, titulo, href: direccionDe(`capitulo:${id}`, raiz), laminas }];
      }),
    }))
    .filter(({ capitulos }) => capitulos.length > 0);
}
