/**
 * Los textos del índice, escritos con números.
 *
 * Los nombres del libro repiten mucho las mismas palabras, así que cada palabra se guarda una vez en un
 * vocabulario y un nombre es la lista de sus números: sus fichas. Ocupa menos y, sobre todo, ahorra al
 * navegador volver a partir en palabras veinte mil nombres cada vez que se abre el buscador.
 *
 * Entre palabra y palabra va un separador que no se escribe; cualquier otro signo es una ficha más. Lo que
 * se puede deducir tampoco se escribe: en un título, la mayúscula del principio; en un identificador, que
 * va en minúsculas y sin tildes. Una palabra que no sigue la costumbre de su texto lleva delante la marca
 * `literal`.
 */
import { esPalabraVacia, palabrasDe, plegar } from './texto.ts';

/** Fichas que no son palabras ni signos. Las del vocabulario empiezan donde estas acaban. */
export const MARCA = {
  /** Aquí acaba el texto. */
  fin: 0,
  /** La palabra siguiente se escribe como está en el vocabulario. */
  literal: 1,
  /** Todo el texto es igual que el de la entrada anterior. */
  igual: 2,
  /** Aquí va el título de lo que contiene a esta entrada: la lámina de una pieza. */
  tituloDelPadre: 3,
  /** Aquí va su primer otro nombre: el «2·8» de un capítulo. */
  aliasDelPadre: 4,
  /** Aquí va el primer otro nombre de la propia entrada. */
  alias: 5,
  /** Aquí van los datos de la propia entrada, separados por comas. */
  datos: 6,
  /** Y aquí todos menos el último: el año de la primera edición de una obra no sale en su contexto. */
  datosMenosUno: 7,
} as const;
export type Marca = (typeof MARCA)[keyof typeof MARCA];
export const PRIMERA_DEL_VOCABULARIO = 8;

/** Cómo suelen estar escritas las palabras de un texto. */
export const COSTUMBRES = ['tal-cual', 'mayuscula-inicial', 'mayusculas', 'identificador'] as const;
export type Costumbre = (typeof COSTUMBRES)[number];

const separadorDe = (costumbre: Costumbre): string => (costumbre === 'identificador' ? '-' : ' ');

const conMayuscula = (palabra: string): string => `${palabra.charAt(0).toUpperCase()}${palabra.slice(1)}`;

/** Cómo se escribe una palabra del vocabulario en un texto que sigue una costumbre. */
export function vestir(palabra: string, costumbre: Costumbre, esPrimera: boolean): string {
  switch (costumbre) {
    case 'tal-cual':
      return palabra;
    case 'mayuscula-inicial':
      return esPrimera ? conMayuscula(palabra) : palabra;
    case 'mayusculas':
      return esPrimera || !esPalabraVacia(palabra) ? conMayuscula(palabra) : palabra;
    case 'identificador':
      return plegar(palabra);
  }
}

/** Un trozo de texto antes de numerarlo: una marca, o una palabra o un signo del vocabulario. */
export type Trozo = Marca | string;

/**
 * Parte un texto en trozos. `formas` da las maneras de escribir una palabra en el vocabulario, de la que se
 * prefiere a la que menos; la primera que, vestida, da la palabra del texto es la que se guarda.
 */
export function trocear(
  texto: string,
  costumbre: Costumbre,
  formas: (palabra: string) => readonly string[],
): readonly Trozo[] {
  const separador = separadorDe(costumbre);
  const trozos: Trozo[] = [];
  let hasta = 0;
  palabrasDe(texto).forEach(({ inicio, fin }, cual) => {
    const signos = texto.slice(hasta, inicio);
    if (signos !== (cual === 0 ? '' : separador)) trozos.push(signos);
    const palabra = texto.slice(inicio, fin);
    const forma = formas(palabra).find((una) => vestir(una, costumbre, cual === 0) === palabra);
    if (forma === undefined) trozos.push(MARCA.literal, palabra);
    else trozos.push(forma);
    hasta = fin;
  });
  if (hasta < texto.length) trozos.push(texto.slice(hasta));
  return trozos;
}

/** Las palabras y los signos por su número de ficha. */
export interface Vocablos {
  readonly texto: (ficha: number) => string;
  readonly esPalabra: (ficha: number) => boolean;
}

/** El camino de vuelta: junta las fichas de un texto. `hueco` da lo que va en el sitio de una marca. */
export function juntar(
  fichas: Iterable<number>,
  costumbre: Costumbre,
  vocabulario: Vocablos,
  hueco: (marca: number) => string,
): string {
  const separador = separadorDe(costumbre);
  let texto = '';
  let palabras = 0;
  let pegada = true;
  let literal = false;
  for (const ficha of fichas) {
    if (ficha === MARCA.literal) {
      literal = true;
    } else if (ficha < PRIMERA_DEL_VOCABULARIO) {
      texto += hueco(ficha);
      pegada = true;
    } else if (vocabulario.esPalabra(ficha)) {
      const palabra = vocabulario.texto(ficha);
      texto += `${pegada ? '' : separador}${literal ? palabra : vestir(palabra, costumbre, palabras === 0)}`;
      palabras += 1;
      pegada = false;
      literal = false;
    } else {
      texto += vocabulario.texto(ficha);
      pegada = true;
    }
  }
  return texto;
}
