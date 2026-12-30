/**
 * La historia que ve el sitio. El grafo guarda, además de la historia, el momento en que se encargó este libro:
 * se apoya solo en los documentos de origen, que no se publican, y no sale. Y muchos de sus textos son apuntes
 * («BCPL/B de palabra única no encajan con direccionamiento por bytes PDP-11 -> C»): en su sitio van los que
 * están escritos para el lector, en `datos/textos/`.
 */
import type { IdHito } from '#dominio/compartido/identificadores.ts';
import { esIdHito } from '#dominio/compartido/identificadores.ts';
import type { Hipergrafo } from '#dominio/hipergrafo/hipergrafo.ts';
import { sePublica } from '../biblioteca/catalogo.ts';
import type { Biblioteca } from '../libro/libro.ts';

/** Por el identificador: el título de un hito, el porqué de un vínculo, de qué va un tema o una ruta. */
export type TextosParaLeer = Readonly<Partial<Record<string, string>>>;

export function historiaPublica(
  { recursos, hipergrafo }: Pick<Biblioteca, 'recursos' | 'hipergrafo'>,
  textos: TextosParaLeer,
): Hipergrafo {
  const hitos = hipergrafo.hitos
    .filter(
      ({ recursos: suyas }) =>
        suyas.length === 0 ||
        suyas.some((id) => {
          const obra = recursos.get(id);
          return obra !== undefined && sePublica(obra);
        }),
    )
    .map((hito) => ({ ...hito, titulo: textos[hito.id] ?? hito.titulo }));
  const salen = new Set<IdHito>(hitos.map(({ id }) => id));
  const sale = (extremo: string): boolean => !esIdHito(extremo) || salen.has(extremo);
  return {
    ...hipergrafo,
    hitos,
    aristas: hipergrafo.aristas
      .filter(({ desde, hacia }) => sale(desde) && sale(hacia))
      .map((arista) => ({ ...arista, porQue: textos[arista.id] ?? arista.porQue })),
    hiperaristas: hipergrafo.hiperaristas.map((tema) => ({
      ...tema,
      tema: textos[tema.id] ?? tema.tema,
      hitos: tema.hitos.filter((id) => salen.has(id)),
    })),
    rutas: hipergrafo.rutas.map((ruta) => ({ ...ruta, descripcion: textos[ruta.id] ?? ruta.descripcion })),
  };
}
