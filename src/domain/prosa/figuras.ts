/**
 * Figuras que se oyen cuando se repiten: la antítesis de adorno, el gerundio que hace de adjetivo y las
 * muletillas de énfasis. Una suelta puede estar bien; por eso las que dependen de la cuenta se cuentan
 * en todo el documento.
 */
import { citar, coincidencias, reglaPorBloque, seLeeDeCorrido } from './buscar.ts';
import type { ClaseDeBloque } from './documento.ts';
import { expresion } from './expresiones.ts';
import { palabras } from './frases.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Regla } from './regla.ts';

const CON_PROSA: readonly ClaseDeBloque[] = ['parrafo', 'elemento', 'dato', 'celda'];

const MINIMO = 3;
/** Dos en un capítulo no se oyen; una cada dos mil palabras, sí. */
const UNA_CADA = 2000;

/** Lo que se repite tanto que se oye, en los bloques con prosa de un texto que se lee de corrido. */
function repetidas(
  bloques: readonly BloqueLeido[],
  buscar: (bloque: BloqueLeido) => readonly Tramo[],
): { readonly bloque: BloqueLeido; readonly tramo: Tramo }[] {
  if (!seLeeDeCorrido(bloques)) return [];
  const conProsa = bloques.filter((bloque) => CON_PROSA.includes(bloque.bloque.clase));
  const encontradas = conProsa.flatMap((bloque) => buscar(bloque).map((tramo) => ({ bloque, tramo })));
  const largo = conProsa.reduce((suma, { original }) => suma + palabras(original).length, 0);
  return encontradas.length >= MINIMO && encontradas.length * UNA_CADA > largo ? encontradas : [];
}

const ARTICULO = '(?:(?:un|una|el|la|los|las)\\s+)?';
/** «Una dirección sin objeto y un objeto sin dirección»: dos palabras que cambian de sitio. */
const QUIASMO = new RegExp(
  `(?<![\\p{L}\\p{N}])${ARTICULO}(\\p{L}{3,})\\s+(sin|con|de|para|por|en)\\s+${ARTICULO}(\\p{L}{3,})\\s+y\\s+${ARTICULO}\\3\\s+\\2\\s+${ARTICULO}\\1(?![\\p{L}\\p{N}])`,
  'giu',
);
/**
 * «El objeto que señalaba, no.»: la segunda mitad de una antítesis que se calla la primera. «El que
 * escribe, no» dice a quién le toca, y no es un adorno.
 */
const ELIPTICA =
  /(?<=^|[.;:!?]\s+)(?!(?:si|cuando|porque|aunque|mientras|como|quien|quienes|(?:el|la|los|las)\s+que)\s)[^.;:!?¿¡,]{3,80},\s+no(?=\s*[.:;])/giu;

export const antitesisDeAdorno: Regla = {
  id: 'antitesis-de-adorno',
  gravedad: 'aviso',
  familia: 'construcciones',
  detecta:
    'Tres o más antítesis de adorno en el mismo texto, si pasan de una cada dos mil palabras: el quiasmo («una dirección sin objeto y un objeto sin dirección») y la que se calla la mitad («El objeto que señalaba, no»).',
  porQue:
    'Una en un capítulo puede ayudar a recordar algo. Si salen al final de cada apartado, suenan a eslogan.',
  arreglo:
    'Quédate con la que más ayude a recordar y cuenta las demás en una frase normal, con su porqué: «el objeto sigue vivo aunque la variable haya desaparecido».',
  buscar: (bloques) =>
    repetidas(bloques, (bloque) => [
      ...coincidencias(QUIASMO, bloque.voz),
      ...coincidencias(ELIPTICA, bloque.voz),
    ]).map(({ bloque, tramo }, _, todas) => ({
      bloque,
      ...tramo,
      mensaje: `«${citar(bloque, tramo)}» es una antítesis de adorno, y en este texto hay ${String(todas.length)}: una ayuda a recordar, varias suenan a eslogan.`,
    })),
};

/** Palabras que acaban como un gerundio y no lo son. */
const NO_SON_GERUNDIOS: ReadonlySet<string> = new Set([
  'bando',
  'blando',
  'comando',
  'contrabando',
  'cuando',
  'doctorando',
  'educando',
  'examinando',
  'graduando',
  'mando',
  'multiplicando',
  'operando',
  'remiendo',
  'sumando',
]);
const GERUNDIO_TRAS_SER = expresion([
  '(?<!(?<!\\p{L})qué )(?:es|son|era|eran|fue|fueron|será|serán|sería|serían) (?:(?:el|la|los|las|un|una|unos|unas|su|sus) \\p{L}+|nadie|alguien|algo|nada) (\\p{L}+(?:ando|iendo|yendo|ándo|iéndo|yéndo)(?:se|lo|la|los|las|le|les|me|te|nos)*)',
]);

export const gerundioComoAdjetivo: Regla = reglaPorBloque(
  {
    id: 'gerundio-como-adjetivo',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'El gerundio que hace de adjetivo o de nombre detrás de «ser»: «la línea es el programa ejecutándose», «la fuga es nadie diciéndolo».',
    porQue:
      'En español el gerundio dice cómo o mientras qué ocurre algo. Usado como adjetivo o como nombre suena a traducción del inglés.',
    arreglo:
      'Usa una oración con verbo o un nombre: «la línea es el programa mientras se ejecuta», «la fuga es que nadie lo diga».',
  },
  (bloque) =>
    [...bloque.voz.matchAll(GERUNDIO_TRAS_SER)]
      .filter((encontrado) => !NO_SON_GERUNDIOS.has((encontrado[1] ?? '').toLowerCase()))
      .map((encontrado) => {
        const tramo = { inicio: encontrado.index, fin: encontrado.index + encontrado[0].length };
        return {
          ...tramo,
          mensaje: `«${citar(bloque, tramo)}» usa el gerundio como adjetivo o como nombre.`,
        };
      }),
  CON_PROSA,
);

/** «Y nada más» no está: casi siempre dice justo eso, como en «el código en C hace eso y nada más». */
const MULETILLAS = expresion([
  'y a ningún otro',
  'y a ninguna otra',
  'y a nadie más',
  '(ni|sin) (un solo|una sola)',
  'cualquier \\p{L}+( \\p{L}+)? de cualquier',
]);

export const muletillaDeEnfasis: Regla = {
  id: 'muletilla-de-enfasis',
  gravedad: 'aviso',
  familia: 'vocabulario',
  detecta:
    'Tres o más muletillas de énfasis en el mismo texto, si pasan de una cada dos mil palabras: «y a ningún otro», «ni un solo», «sin un solo», «cualquier X de cualquier Y».',
  porQue:
    'Una vale para subrayar algo. Seis en un capítulo se oyen como un tic, y el subrayado deja de servir.',
  arreglo:
    'Quita las que no añaden nada: «vale en ese trozo» dice lo mismo que «vale en ese trozo y a ningún otro». Deja la que de verdad corrige una idea del lector.',
  buscar: (bloques) =>
    repetidas(bloques, (bloque) => coincidencias(MULETILLAS, bloque.voz)).map(
      ({ bloque, tramo }, _, todas) => ({
        bloque,
        ...tramo,
        mensaje: `«${citar(bloque, tramo)}»: hay ${String(todas.length)} muletillas de énfasis en este texto. Una vale; varias se oyen.`,
      }),
    ),
};

export const FIGURAS: readonly Regla[] = [antitesisDeAdorno, gerundioComoAdjetivo, muletillaDeEnfasis];
