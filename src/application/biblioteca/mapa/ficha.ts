/**
 * Lo que se cuenta al lado del mapa: de una obra, a qué respondió, quién le respondió, qué conviene leer
 * antes y en qué capítulos se usa; de una pregunta, el capítulo que la contesta y las obras en las que se
 * apoya.
 *
 * Todo va de lo más reciente a lo más antiguo, como el mapa: se baja hacia el origen.
 */
import type { IdCapitulo, IdRecurso } from '#dominio/compartido/identificadores.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import { aTextoPlano } from '#dominio/texto/marcado.ts';
import { autoresBreves } from '../fila.ts';
import { coincide, palabrasDe, textoDeBusqueda } from '../texto.ts';
import type { Pareja } from './datos.ts';
import { centroDe } from './disposicion.ts';
import type { Punto } from './disposicion.ts';
import { hiloDeObra, momentosDe, prepararHilos } from './hilo.ts';
import type { Paso } from './hilo.ts';
import type { Mapa, Marca } from './mapa.ts';
import type { Momento, Respuesta } from './respuestas.ts';

export interface ObraNombrada {
  readonly posicion: number;
  readonly id: IdRecurso;
  readonly titulo: string;
  readonly autores: string;
  /** El año en que se publicó por primera vez. */
  readonly anio: number;
}

export interface CapituloNombrado {
  readonly id: IdCapitulo;
  readonly numero: string;
  readonly titulo: string;
  readonly pregunta: string;
  /** Ya se puede leer. Los demás están en el plan del libro. */
  readonly escrito: boolean;
}

export interface UsoEnCapitulo extends CapituloNombrado {
  /** El capítulo se apoya en la obra. Si no, la propone para seguir leyendo. */
  readonly esFuente: boolean;
}

/** Otra respuesta que llega a un paso o sale de él y no está en el hilo. */
export interface Rama {
  readonly obra: ObraNombrada;
  readonly sentido: 'antes' | 'despues';
}

export interface PasoDeFicha {
  /** El de la obra o, si no cabe en el hilo, el del momento que documenta. */
  readonly anio: number;
  readonly obra: ObraNombrada;
  readonly marca: Marca;
  /** Qué quedaba por resolver en el paso anterior y cómo se resolvió. En el más antiguo, nada. */
  readonly porQue: string | null;
  readonly ramas: readonly Rama[];
}

/** Lo que va justo antes y justo después de un momento, en su mismo asunto. No dice que se respondieran. */
export interface Asunto {
  readonly nombre: string;
  readonly antes: ObraNombrada | null;
  readonly despues: ObraNombrada | null;
}

export interface FichaDeObra {
  readonly obra: ObraNombrada;
  /** Lo que ocurrió en otro año y se señala con esta obra, porque del suyo no hay ninguna. */
  readonly deOtroAnio: readonly Pick<Momento, 'anio' | 'titulo'>[];
  /** Los pasos del hilo, si une dos momentos o más. */
  readonly pasos: readonly PasoDeFicha[];
  /** Los asuntos de los momentos que documenta. */
  readonly asuntos: readonly Asunto[];
  readonly capitulos: readonly UsoEnCapitulo[];
  /** Conviene leerlas antes que esta. */
  readonly antes: readonly ObraNombrada[];
  /** Esta conviene leerla antes que ellas. */
  readonly despues: readonly ObraNombrada[];
  readonly relacionadas: readonly ObraNombrada[];
}

/** Lo que se cuenta de las obras que deja un filtro. */
export interface FichaDeSeleccion {
  /** La cadena de respuestas más larga que hay entre ellas. */
  readonly pasos: readonly PasoDeFicha[];
  /** Las obras que respondieron a otra de la selección y no están en esa cadena. */
  readonly otras: readonly ObraNombrada[];
  /** Las respuestas entre obras de la selección, por su lugar en `datos.respuestas`. */
  readonly respuestas: readonly number[];
}

export interface FichaDePregunta {
  readonly capitulo: CapituloNombrado;
  /** Las obras en las que se apoya el capítulo, con el sitio de su hoja. */
  readonly fuentes: readonly { readonly obra: ObraNombrada; readonly hoja: Punto }[];
  /** Cuántas más propone para seguir leyendo. */
  readonly lecturas: number;
}

export function nombrarObra({ indice }: Mapa, posicion: number): ObraNombrada | null {
  const { obras } = indice.catalogo;
  const id = obras.ids[posicion];
  const titulo = obras.titulos[posicion];
  const anio = obras.aniosOriginales[posicion];
  if (id === undefined || titulo === undefined || anio === undefined) return null;
  return { posicion, id, titulo, anio, autores: autoresBreves(obras.autores[posicion] ?? []) };
}

function nombrarCapitulo({ indice, datos }: Mapa, lugar: number): CapituloNombrado | null {
  const opcion = indice.catalogo.opciones.capitulo[lugar];
  const capitulo = datos.capitulos[lugar];
  if (opcion === undefined || capitulo === undefined) return null;
  const { numero, titulo, escrito } = capitulo;
  return { id: opcion.clave, numero, titulo, pregunta: opcion.etiqueta, escrito };
}

/** De la más reciente a la más antigua; las del mismo año, en el orden del catálogo. */
const recientesPrimero = (a: ObraNombrada, b: ObraNombrada): number =>
  b.anio - a.anio || a.posicion - b.posicion;

function nombrar(mapa: Mapa, posiciones: readonly number[]): readonly ObraNombrada[] {
  return [...new Set(posiciones)].flatMap((p) => nombrarObra(mapa, p) ?? []).sort(recientesPrimero);
}

/** Las que forman pareja con una obra: las segundas, si va primera, o las primeras, si va segunda. */
const companeras = (parejas: readonly Pareja[], obra: number, lado: 0 | 1): readonly number[] =>
  parejas.flatMap((pareja) => (pareja[lado] === obra ? [pareja[1 - lado] ?? obra] : []));

/**
 * Un hilo, contado. De cada momento se enseña la obra que `prefiere` o, si no hay ninguna, la principal, y
 * se marca en su hoja si es del año del momento. La `elegida` se marca en la suya aunque sea de otro año,
 * mientras quepa entre el paso de antes y el de después: si no, el hilo iría hacia atrás.
 */
function contarHilo(
  mapa: Mapa,
  hilo: readonly Paso[],
  prefiere: (obra: number) => boolean,
  elegida: number | null = null,
): readonly PasoDeFicha[] {
  const { momentos } = mapa.datos;
  if (hilo.length < 2) return [];
  const obraDe = (momento: number): ObraNombrada | null => {
    const obras = momentos[momento]?.obras ?? [];
    return nombrarObra(mapa, obras.find(prefiere) ?? obras[0] ?? -1);
  };
  const anioDelPaso = (k: number, siNoHay: number): number =>
    momentos[hilo[k]?.momento ?? -1]?.anio ?? siNoHay;
  const rama = (momento: number, { desde, hacia }: Respuesta): readonly Rama[] => {
    const sentido = hacia === momento ? 'antes' : 'despues';
    const obra = obraDe(sentido === 'antes' ? desde : hacia);
    return obra === null ? [] : [{ obra, sentido }];
  };
  return hilo
    .flatMap(({ momento, otras }, k): readonly PasoDeFicha[] => {
      const suyo = momentos[momento];
      const marca = mapa.marcas[momento];
      const obra = obraDe(momento);
      if (suyo === undefined || marca === undefined || obra === null) return [];
      const hoja = centroDe(mapa.disposicion, obra.posicion);
      const cabe =
        obra.posicion === elegida &&
        obra.anio > anioDelPaso(k - 1, Number.NEGATIVE_INFINITY) &&
        obra.anio < anioDelPaso(k + 1, Number.POSITIVE_INFINITY);
      const enSuHoja = hoja !== null && (obra.anio === suyo.anio || cabe);
      return [
        {
          anio: enSuHoja ? obra.anio : suyo.anio,
          obra,
          marca: enSuHoja ? { ...hoja, enSuHoja } : marca,
          porQue: hilo[k - 1]?.sigue?.porQue ?? null,
          ramas: otras.flatMap((una) => rama(momento, una)),
        },
      ];
    })
    .reverse();
}

function asuntoDe(mapa: Mapa, momento: number): readonly Asunto[] {
  const { momentos, sucesiones } = mapa.datos;
  const suyo = momentos[momento];
  const principal = (otro: number | undefined): ObraNombrada | null =>
    nombrarObra(mapa, momentos[otro ?? -1]?.obras[0] ?? -1);
  const antes = principal(sucesiones.find(({ hacia }) => hacia === momento)?.desde);
  const despues = principal(sucesiones.find(({ desde }) => desde === momento)?.hacia);
  if (suyo === undefined || (antes === null && despues === null)) return [];
  return [{ nombre: suyo.asunto, antes, despues }];
}

export function fichaDeObra(mapa: Mapa, posicion: number): FichaDeObra | null {
  const { indice, datos, hilos } = mapa;
  const obra = nombrarObra(mapa, posicion);
  if (obra === null) return null;
  const capitulos = indice.catalogo.miembros.capitulo.flatMap((suyas, lugar): readonly UsoEnCapitulo[] => {
    const capitulo = suyas.includes(posicion) ? nombrarCapitulo(mapa, lugar) : null;
    if (capitulo === null) return [];
    return [{ ...capitulo, esFuente: datos.capitulos[lugar]?.fuentes.includes(posicion) === true }];
  });
  const suyos = momentosDe(datos, posicion);
  return {
    obra,
    deOtroAnio: suyos.flatMap((lugar) => {
      const momento = datos.momentos[lugar];
      if (momento?.obras[0] !== posicion || momento.anio === obra.anio) return [];
      return [{ anio: momento.anio, titulo: momento.titulo }];
    }),
    pasos: contarHilo(mapa, hiloDeObra(datos, hilos, posicion), (otra) => otra === posicion, posicion),
    asuntos: suyos.flatMap((momento) => asuntoDe(mapa, momento)),
    capitulos: capitulos.sort((a, b) => Number(b.esFuente) - Number(a.esFuente)),
    antes: nombrar(mapa, companeras(datos.antes, posicion, 0)),
    despues: nombrar(mapa, companeras(datos.antes, posicion, 1)),
    relacionadas: nombrar(mapa, [
      ...companeras(datos.relacionadas, posicion, 0),
      ...companeras(datos.relacionadas, posicion, 1),
    ]),
  };
}

export function fichaDePregunta(mapa: Mapa, id: IdCapitulo): FichaDePregunta | null {
  const { catalogo } = mapa.indice;
  const lugar = catalogo.opciones.capitulo.findIndex(({ clave }) => clave === id);
  const capitulo = nombrarCapitulo(mapa, lugar);
  const suyo = mapa.datos.capitulos[lugar];
  if (capitulo === null || suyo === undefined) return null;
  return {
    capitulo,
    fuentes: nombrar(mapa, suyo.fuentes).flatMap((obra) => {
      const hoja = centroDe(mapa.disposicion, obra.posicion);
      return hoja === null ? [] : [{ obra, hoja }];
    }),
    lecturas: (catalogo.miembros.capitulo[lugar]?.length ?? 0) - suyo.fuentes.length,
  };
}

/**
 * Un momento está en la selección si lo está alguna de sus obras y, cuando se han elegido años, si además
 * ocurrió en ellos.
 */
export function fichaDeSeleccion(
  mapa: Mapa,
  obras: ReadonlySet<number>,
  anios: Intervalo | null,
): FichaDeSeleccion {
  const { momentos, respuestas } = mapa.datos;
  const dentro = momentos.map(
    ({ anio, obras: suyas }) =>
      (anios === null || (anio >= anios.desde && anio <= anios.hasta)) &&
      suyas.some((obra) => obras.has(obra)),
  );
  const lugares = respuestas.flatMap(({ desde, hacia }, k) =>
    dentro[desde] === true && dentro[hacia] === true ? [k] : [],
  );
  const suyas = respuestas.filter((_, k) => lugares.includes(k));
  const hilos = prepararHilos({ momentos, respuestas: suyas });
  const cadena = suyas
    .map(({ desde }) => hilos.por(desde))
    .reduce<readonly Paso[]>((larga, otra) => (otra.length > larga.length ? otra : larga), []);
  const enLaCadena = new Set(cadena.map(({ momento }) => momento));
  const fuera = [...new Set(suyas.map(({ hacia }) => hacia))].filter((momento) => !enLaCadena.has(momento));
  const prefiere = (obra: number): boolean => obras.has(obra);
  return {
    pasos: contarHilo(mapa, cadena, prefiere),
    otras: nombrar(
      mapa,
      fuera.flatMap((momento) => momentos[momento]?.obras.find(prefiere) ?? []),
    ),
    respuestas: lugares,
  };
}

/** Una pregunta como se lee en voz alta y como se busca: el código, sin sus comillas invertidas. */
export const sinMarcas = (pregunta: string): string => aTextoPlano(pregunta, (id) => id);

/** Las preguntas del libro que llevan todas esas palabras, en el orden de los capítulos. */
export function buscarPreguntas(mapa: Mapa, busqueda: string): readonly CapituloNombrado[] {
  const palabras = palabrasDe(busqueda);
  return mapa.datos.capitulos.flatMap((_, lugar) => {
    const capitulo = nombrarCapitulo(mapa, lugar);
    if (capitulo === null) return [];
    const { numero, titulo, pregunta } = capitulo;
    return coincide(palabras, textoDeBusqueda([sinMarcas(pregunta), titulo, numero])) ? [capitulo] : [];
  });
}
