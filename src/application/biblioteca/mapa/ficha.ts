/**
 * Lo que se cuenta al lado del mapa: de una obra, a qué respondió, quién le respondió, qué conviene leer
 * antes y en qué capítulos se usa; de una pregunta, el capítulo que la contesta y las obras en las que se
 * apoya.
 *
 * Todo va de lo más reciente a lo más antiguo, como el mapa: se baja hacia el origen.
 */
import type { IdCapitulo, IdRecurso } from '#dominio/compartido/identificadores.ts';
import { autoresBreves } from '../fila.ts';
import { coincide, palabrasDe, textoDeBusqueda } from '../texto.ts';
import type { Pareja } from './datos.ts';
import { centroDe } from './disposicion.ts';
import type { Punto } from './disposicion.ts';
import { hiloDeObra } from './hilo.ts';
import type { Paso } from './hilo.ts';
import type { Mapa, Marca } from './mapa.ts';
import type { Respuesta } from './respuestas.ts';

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
  /** El año del momento. El de la obra puede ser otro. */
  readonly anio: number;
  readonly obra: ObraNombrada;
  readonly marca: Marca;
  /** Qué quedaba por resolver en el paso anterior y cómo se resolvió. En el más antiguo, nada. */
  readonly porQue: string | null;
  readonly ramas: readonly Rama[];
}

export interface FichaDeObra {
  readonly obra: ObraNombrada;
  /** Los pasos del hilo, si une dos momentos o más. */
  readonly pasos: readonly PasoDeFicha[];
  readonly capitulos: readonly UsoEnCapitulo[];
  /** Conviene leerlas antes que esta. */
  readonly antes: readonly ObraNombrada[];
  /** Esta conviene leerla antes que ellas. */
  readonly despues: readonly ObraNombrada[];
  readonly relacionadas: readonly ObraNombrada[];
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

function pasosDe(mapa: Mapa, hilo: readonly Paso[], elegida: number): readonly PasoDeFicha[] {
  const { momentos } = mapa.datos;
  if (hilo.length < 2) return [];
  const obraDe = (momento: number): ObraNombrada | null => {
    const obras = momentos[momento]?.obras ?? [];
    return nombrarObra(mapa, obras.includes(elegida) ? elegida : (obras[0] ?? -1));
  };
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
      return [
        {
          anio: suyo.anio,
          obra,
          marca,
          porQue: hilo[k - 1]?.sigue?.porQue ?? null,
          ramas: otras.flatMap((una) => rama(momento, una)),
        },
      ];
    })
    .reverse();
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
  return {
    obra,
    pasos: pasosDe(mapa, hiloDeObra(datos, hilos, posicion), posicion),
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

/** Las preguntas del libro que llevan todas esas palabras, en el orden de los capítulos. */
export function buscarPreguntas(mapa: Mapa, busqueda: string): readonly CapituloNombrado[] {
  const palabras = palabrasDe(busqueda);
  return mapa.datos.capitulos.flatMap((_, lugar) => {
    const capitulo = nombrarCapitulo(mapa, lugar);
    if (capitulo === null) return [];
    const { numero, titulo, pregunta } = capitulo;
    return coincide(palabras, textoDeBusqueda([pregunta, titulo, numero])) ? [capitulo] : [];
  });
}
