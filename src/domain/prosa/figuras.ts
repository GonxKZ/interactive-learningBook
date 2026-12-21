/**
 * Figuras que se oyen cuando se repiten: la antítesis de adorno, el gerundio que hace de adjetivo y las
 * muletillas de énfasis. Una suelta puede estar bien; por eso las que dependen de la cuenta se cuentan
 * en todo el documento.
 */
import { citar, coincidencias, reglaPorBloque, seLeeDeCorrido } from './buscar.ts';
import type { ClaseDeBloque } from './documento.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Marca, Regla } from './regla.ts';

const CON_PROSA: readonly ClaseDeBloque[] = ['parrafo', 'elemento', 'dato', 'celda'];

/** Lo que se encuentra en los bloques con prosa de un texto que se lee de corrido, en su orden. */
function enElDocumento(
  bloques: readonly BloqueLeido[],
  buscar: (bloque: BloqueLeido) => readonly Tramo[],
): { readonly bloque: BloqueLeido; readonly tramo: Tramo }[] {
  if (!seLeeDeCorrido(bloques)) return [];
  return bloques
    .filter((bloque) => CON_PROSA.includes(bloque.bloque.clase))
    .flatMap((bloque) =>
      [...buscar(bloque)].sort((a, b) => a.inicio - b.inicio).map((tramo) => ({ bloque, tramo })),
    );
}

const ARTICULO = '(?:(?:un|una|el|la|los|las)\\s+)?';
/** «Una dirección sin objeto y un objeto sin dirección»: dos palabras que cambian de sitio. */
const QUIASMO = new RegExp(
  `(?<![\\p{L}\\p{N}])${ARTICULO}(\\p{L}{3,})\\s+(sin|con|de|para|por|en)\\s+${ARTICULO}(\\p{L}{3,})\\s+y\\s+${ARTICULO}\\3\\s+\\2\\s+${ARTICULO}\\1(?![\\p{L}\\p{N}])`,
  'giu',
);
/** «El objeto que señalaba, no.»: la segunda mitad de una antítesis que se calla la primera. */
const ELIPTICA =
  /(?<=^|[.;:!?]\s+)(?!(?:si|cuando|porque|aunque|mientras|como)\s)[^.;:!?¿¡,]{3,80},\s+no(?=\s*[.:;])/giu;
const MINIMO_DE_ANTITESIS = 2;

export const antitesisDeAdorno: Regla = {
  id: 'antitesis-de-adorno',
  gravedad: 'aviso',
  familia: 'construcciones',
  detecta:
    'Dos o más antítesis de adorno en el mismo texto: el quiasmo («una dirección sin objeto y un objeto sin dirección») y la que se calla la mitad («El objeto que señalaba, no»).',
  porQue:
    'Una en un capítulo puede ayudar a recordar algo. Si salen al final de cada apartado, suenan a eslogan.',
  arreglo:
    'Quédate con la que más ayude a recordar y cuenta las demás en una frase normal, con su porqué: «el objeto sigue vivo aunque la variable haya desaparecido».',
  buscar: (bloques) => {
    const encontradas = enElDocumento(bloques, (bloque) => [
      ...coincidencias(QUIASMO, bloque.voz),
      ...coincidencias(ELIPTICA, bloque.voz),
    ]);
    if (encontradas.length < MINIMO_DE_ANTITESIS) return [];
    return encontradas.map(({ bloque, tramo }) => ({
      bloque,
      ...tramo,
      mensaje: `«${citar(bloque, tramo)}» es una antítesis de adorno, y en este texto hay ${String(encontradas.length)}: una ayuda a recordar, varias suenan a eslogan.`,
    }));
  },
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
const GERUNDIO_TRAS_SER =
  /(?<![\p{L}\p{N}])(?<!(?<!\p{L})qué\s+)(?:es|son|era|eran|fue|fueron|será|serán|sería|serían)\s+(?:(?:el|la|los|las|un|una|unos|unas|su|sus)\s+\p{L}+|nadie|alguien|algo|nada)\s+(\p{L}+(?:ando|iendo|yendo|ándo|iéndo|yéndo)(?:se|lo|la|los|las|le|les|me|te|nos)*)(?![\p{L}\p{N}])/giu;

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

const MULETILLAS =
  /(?<![\p{L}\p{N}])(?:y\s+nada\s+más|y\s+a\s+ning(?:ún|una)\s+otr[oa]s?|y\s+a\s+nadie\s+más|(?:ni|sin)\s+(?:un|una)\s+sol[oa]|cualquier\s+\p{L}+(?:\s+\p{L}+)?\s+de\s+cualquier)(?![\p{L}\p{N}])/giu;
const MINIMO_DE_MULETILLAS = 3;

export const muletillaDeEnfasis: Regla = {
  id: 'muletilla-de-enfasis',
  gravedad: 'aviso',
  familia: 'vocabulario',
  detecta:
    'Tres o más muletillas de énfasis en el mismo texto: «y nada más», «y a ningún otro», «ni un solo», «sin un solo», «cualquier X de cualquier Y».',
  porQue:
    'Una vale para subrayar algo. Seis en un capítulo se oyen como un tic, y el subrayado deja de servir.',
  arreglo:
    'Quita las que no añaden nada: «vale en ese trozo» dice lo mismo que «vale en ese trozo y a ningún otro». Deja la que de verdad corrige una idea del lector.',
  buscar: (bloques) => {
    const encontradas = enElDocumento(bloques, (bloque) => coincidencias(MULETILLAS, bloque.voz));
    if (encontradas.length < MINIMO_DE_MULETILLAS) return [];
    return encontradas.map(({ bloque, tramo }): Marca => ({
      bloque,
      ...tramo,
      mensaje: `«${citar(bloque, tramo)}»: hay ${String(encontradas.length)} muletillas de énfasis en este texto. Una vale; varias se oyen.`,
    }));
  },
};

export const FIGURAS: readonly Regla[] = [antitesisDeAdorno, gerundioComoAdjetivo, muletillaDeEnfasis];
