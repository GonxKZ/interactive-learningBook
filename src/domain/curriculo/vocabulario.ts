/**
 * Encuentra en la prosa los términos del libro que se han escrito como palabras corrientes, sin enlazarlos.
 *
 * Solo busca los que tienen dos palabras o más. Medido con 24 capítulos, los de una sola daban sobre todo
 * avisos falsos: «valor», «vista», «a continuación». «Espacio de direcciones» o «puntero colgante» casi
 * siempre quieren decir lo que dice su ficha.
 */
import type { IdTermino } from '../compartido/identificadores.ts';

/** Un trozo de texto seguido, y la línea en la que empieza. */
export interface Prosa {
  readonly texto: string;
  readonly linea: number;
}

export interface Mencion {
  readonly termino: IdTermino;
  /** Tal como está escrito: «espacios de direcciones». */
  readonly palabra: string;
  readonly linea: number;
}

export interface NombresDeTermino {
  readonly id: IdTermino;
  readonly nombres: readonly string[];
}

const PALABRA = /[\p{L}\p{N}]+/gu;

const normalizar = (texto: string): string => texto.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** La palabra tal cual y los singulares de los que podría ser plural: «luces» → «luce», «luc», «luz». */
function singulares(palabra: string): readonly string[] {
  const formas = [palabra];
  if (palabra.endsWith('s')) formas.push(palabra.slice(0, -1));
  if (palabra.endsWith('es')) formas.push(palabra.slice(0, -2));
  if (palabra.endsWith('ces')) formas.push(`${palabra.slice(0, -3)}z`);
  return formas;
}

interface Entrada {
  readonly termino: IdTermino;
  readonly palabras: readonly string[];
}

/** Prepara la búsqueda una vez para todos los capítulos. Donde caben dos términos, gana el más largo. */
export function crearVocabulario(terminos: Iterable<NombresDeTermino>): (prosa: Prosa) => readonly Mencion[] {
  const porPrimera = new Map<string, Entrada[]>();
  for (const { id, nombres } of terminos) {
    for (const nombre of nombres) {
      const palabras = normalizar(nombre).match(PALABRA) ?? [];
      const [primera] = palabras;
      if (primera === undefined || palabras.length < 2) continue;
      const entradas = porPrimera.get(primera) ?? [];
      entradas.push({ termino: id, palabras });
      porPrimera.set(primera, entradas);
    }
  }

  /** El libro tiene dos millones de palabras y unas decenas de miles distintas: cada una se mira una vez. */
  const vistas = new Map<string, readonly string[]>();
  const formasDe = (palabra: string): readonly string[] => {
    const formas = vistas.get(palabra) ?? singulares(normalizar(palabra));
    vistas.set(palabra, formas);
    return formas;
  };

  return ({ texto, linea }) => {
    const halladas = Array.from(texto.matchAll(PALABRA), (hallada) => ({
      formas: formasDe(hallada[0]),
      desde: hallada.index,
      hasta: hallada.index + hallada[0].length,
    }));
    /** Entre dos palabras de un término solo puede haber espacios o un guion: ni comas ni puntos. */
    const seguidas = (indice: number): boolean => {
      const [una, otra] = [halladas[indice], halladas[indice + 1]];
      return (
        una !== undefined && otra !== undefined && /^(?:\s+|-)$/u.test(texto.slice(una.hasta, otra.desde))
      );
    };
    const encaja = (indice: number, { palabras }: Entrada): boolean =>
      palabras.every(
        (palabra, paso) =>
          halladas[indice + paso]?.formas.includes(palabra) === true &&
          (paso === 0 || seguidas(indice + paso - 1)),
      );

    const menciones: Mencion[] = [];
    for (let indice = 0; indice < halladas.length; indice++) {
      const entrada = halladas[indice]?.formas
        .flatMap((forma) => porPrimera.get(forma) ?? [])
        .toSorted((a, b) => b.palabras.length - a.palabras.length)
        .find((candidata) => encaja(indice, candidata));
      if (entrada === undefined) continue;
      const desde = halladas[indice]?.desde ?? 0;
      const ultima = indice + entrada.palabras.length - 1;
      menciones.push({
        termino: entrada.termino,
        palabra: texto.slice(desde, halladas[ultima]?.hasta).replace(/\s+/gu, ' '),
        linea: linea + (texto.slice(0, desde).match(/\n/gu)?.length ?? 0),
      });
      indice = ultima;
    }
    return menciones;
  };
}
