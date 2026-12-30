/**
 * Lo que el mapa de la biblioteca necesita además del catálogo compacto. El navegador lo pide aparte, la
 * primera vez que alguien toca el mapa: hasta entonces basta con lo que dibujó la construcción.
 *
 * Todo se refiere a las obras por su posición en el catálogo, y a las carpetas y los capítulos por su lugar
 * en `opciones`. Los dos archivos se construyen a la vez y van juntos.
 */
import type {
  IdArista,
  IdCapitulo,
  IdRecurso,
  NumeroDeVolumen,
} from '#dominio/compartido/identificadores.ts';
import { capitulosDe, numerar } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { Biblioteca } from '../../libro/libro.ts';
import type { CatalogoCompacto } from '../catalogo.ts';
import { disponer } from './disposicion.ts';
import type { Disposicion } from './disposicion.ts';
import { prepararRespuestas } from './respuestas.ts';
import type { Respuestas } from './respuestas.ts';

export interface CarpetaDelMapa {
  /** El volumen del libro que se apoya en ella. */
  readonly volumen: NumeroDeVolumen;
  /** Su lugar del silicio hacia arriba: las hojas de una capa menor van más cerca del centro. */
  readonly capa: number;
}

export interface CapituloDelMapa {
  /** «2·15». */
  readonly numero: string;
  readonly titulo: string;
  /** Ya tiene página en el libro. */
  readonly escrito: boolean;
  /** Las obras sin las que no podría escribirse. El resto de las suyas son para seguir leyendo. */
  readonly fuentes: readonly number[];
}

/** Dos obras. En `antes`, la primera pide haber leído la segunda. En `relacionadas`, el orden no importa. */
export type Pareja = readonly [number, number];

export interface DatosDelMapa extends Respuestas {
  readonly carpetas: readonly CarpetaDelMapa[];
  readonly capitulos: readonly CapituloDelMapa[];
  readonly antes: readonly Pareja[];
  readonly relacionadas: readonly Pareja[];
}

const sinRepetir = (parejas: readonly Pareja[]): readonly Pareja[] =>
  [...new Map(parejas.map((pareja) => [pareja.join(' '), pareja])).values()].sort(
    (a, b) => a[0] - b[0] || a[1] - b[1],
  );

export function prepararDatosDelMapa(
  biblioteca: Pick<Biblioteca, 'recursos' | 'hipergrafo'>,
  plan: readonly PlanDeVolumen[],
  catalogo: CatalogoCompacto,
  porQue: ReadonlyMap<IdArista, string>,
  escritos: ReadonlySet<IdCapitulo>,
): DatosDelMapa {
  const { recursos, hipergrafo } = biblioteca;
  const posiciones = new Map(catalogo.obras.ids.map((id, p) => [id, p]));
  /** La de la obra o, si es una copia, la de su original. */
  const posicionDe = (id: IdRecurso): number | undefined => {
    const directa = posiciones.get(id);
    const original = recursos.get(id)?.copiaDe ?? null;
    return directa ?? (original === null ? undefined : posiciones.get(original));
  };
  const parejas = (de: (id: IdRecurso) => readonly IdRecurso[]): readonly Pareja[] =>
    [...recursos.keys()].flatMap((id) => {
      const una = posicionDe(id);
      return de(id).flatMap((otroId): readonly Pareja[] => {
        const otra = posicionDe(otroId);
        return una === undefined || otra === undefined || una === otra ? [] : [[una, otra]];
      });
    });

  const enOrden = plan.flatMap(({ numero, carpetas }) => carpetas.map((id) => ({ volumen: numero, id })));
  const numeros = numerar(plan);
  const capitulos = new Map(capitulosDe(plan).map((capitulo) => [capitulo.id, capitulo]));

  return {
    carpetas: catalogo.opciones.carpeta.map(({ clave, etiqueta }) => {
      const capa = enOrden.findIndex(({ id }) => id.startsWith(`${clave}_`));
      const suya = enOrden[capa];
      if (suya === undefined) throw new RangeError(`Ningún volumen se apoya en la carpeta «${etiqueta}»`);
      return { volumen: suya.volumen, capa };
    }),
    capitulos: catalogo.opciones.capitulo.map(({ clave }) => {
      const capitulo = capitulos.get(clave);
      const numero = capitulo === undefined ? undefined : numeros.get(capitulo.id);
      if (capitulo === undefined || numero === undefined) {
        throw new RangeError(`El catálogo nombra el capítulo «${clave}» y el plan no lo tiene`);
      }
      return {
        numero: numero.etiqueta,
        titulo: capitulo.titulo,
        escrito: escritos.has(capitulo.id),
        fuentes: [...new Set(capitulo.fuentes.flatMap((id) => posicionDe(id) ?? []))].sort((a, b) => a - b),
      };
    }),
    ...prepararRespuestas({
      hipergrafo,
      plan,
      porQue,
      posicionDe,
      anioDe: (p) => catalogo.obras.aniosOriginales[p] ?? catalogo.anios.desde,
    }),
    antes: sinRepetir(
      parejas((id) =>
        (recursos.get(id)?.prerrequisitos ?? []).flatMap((uno) => (uno.clase === 'obra' ? [uno.id] : [])),
      ),
    ),
    relacionadas: sinRepetir(
      parejas((id) => recursos.get(id)?.relacionados ?? []).map(([a, b]): Pareja =>
        a < b ? [a, b] : [b, a],
      ),
    ),
  };
}

/** La disposición de las obras del catálogo, con cada una en la capa de su carpeta. */
export function disponerCatalogo(
  catalogo: CatalogoCompacto,
  datos: Pick<DatosDelMapa, 'carpetas'>,
): Disposicion {
  const { aniosOriginales, carpetas } = catalogo.obras;
  return disponer(
    aniosOriginales,
    carpetas.map((lugar) => datos.carpetas[lugar]?.capa ?? 0),
    catalogo.anios,
  );
}
