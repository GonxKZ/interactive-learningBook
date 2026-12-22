/** Qué capítulos se quieren comprobar, a partir de lo que se escribe detrás de la orden. */
import { basename } from 'node:path';
import { parecido } from '#dominio/curriculo/parecido.ts';

export interface Candidato {
  readonly id: string;
  readonly volumen: number;
}

export type Seleccion =
  { readonly elegidos: ReadonlySet<string> } | { readonly desconocido: string; readonly consejo: string };

/**
 * Cada filtro es el nombre de un capítulo, su archivo, un volumen («v2») o un trozo de varios nombres. El
 * nombre exacto gana: `cache` es ese capítulo, no todos los que lleven «cache» en el nombre.
 */
export function seleccionar(filtros: readonly string[], candidatos: readonly Candidato[]): Seleccion {
  const elegidos = new Set<string>();
  for (const filtro of filtros) {
    const nombre = basename(filtro, '.mdx').toLowerCase();
    const exactos = candidatos.filter(({ id }) => id === nombre);
    const delVolumen = candidatos.filter(({ volumen }) => nombre === `v${volumen}`);
    const conEseTrozo = candidatos.filter(({ id }) => id.includes(nombre));
    const [encontrados] = [exactos, delVolumen, conEseTrozo].filter((lista) => lista.length > 0);
    if (encontrados === undefined || nombre === '') {
      const cercano = parecido(
        nombre,
        candidatos.map(({ id }) => id),
      );
      return {
        desconocido: filtro,
        consejo:
          cercano === null
            ? 'Escribe el nombre de un capítulo, su archivo o un volumen, como «v2»'
            : `Quizá querías escribir «${cercano}»`,
      };
    }
    for (const { id } of encontrados) elegidos.add(id);
  }
  return { elegidos };
}
