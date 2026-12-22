/**
 * Construcciones: moldes de frase que delatan el texto hecho en serie. Unas no tienen uso legítimo y
 * detienen la construcción; las que a veces son la mejor forma de decir algo salen como aviso.
 */
import { citar, pares, reglaDeFrases, reglaPorBloque, TEXTO_CORRIDO } from './buscar.ts';
import type { Hallado } from './buscar.ts';
import type { ClaseDeBloque } from './documento.ts';
import { flexiones } from './expresiones.ts';
import { palabras } from './frases.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Marca, Regla } from './regla.ts';

/** Bloques con frases completas, donde se puede mirar qué frase sigue a cuál. */
const CON_FRASES: readonly ClaseDeBloque[] = ['parrafo', 'elemento', 'dato'];

const textoDe = (bloque: BloqueLeido, tramo: Tramo): string => bloque.voz.slice(tramo.inicio, tramo.fin);

/**
 * «No es X, es Y» con el mismo verbo a los dos lados. Las preposiciones repetidas no cuentan, y si
 * delante va un pronombre («no lo copia en disco, lo copia en memoria»), lo que se repite es el verbo.
 * Una negación dentro de una subordinada («como no es primo, es compuesto») da una razón, no corrige.
 */
const NEGACION_REPETIDA =
  /(?<![\p{L}\p{N}])no\s+(?:(lo|la|los|las|le|les|se|me|te|nos|os)\s+)?(?!(?:lo|la|los|las|le|les|se|me|te|nos|os)\s)(\p{L}+)\s+([^,.;:¿?¡!]{1,80}?)[,;:]\s+(?:\1\s+)?\2(?![\p{L}\p{N}])/giu;
const SUBORDINA = '(?:que|si|cuando|como|aunque|porque|mientras|donde)';
/** La cláusula en la que está la negación empieza por una de esas palabras, o la deja abierta antes de un inciso. */
const EN_SUBORDINADA = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${SUBORDINA}\\s+|(?<=(?:^|[.,;:¿?¡!])\\s*)${SUBORDINA}\\s[^.,;:¿?¡!]*|${SUBORDINA},[^.,;:¿?¡!]*,\\s*)$`,
  'iu',
);

const enSubordinada = (bloque: BloqueLeido, inicio: number): boolean =>
  EN_SUBORDINADA.test(bloque.voz.slice(0, inicio));

const NO_SON_VERBOS: ReadonlySet<string> = new Set([
  'a',
  'al',
  'con',
  'de',
  'del',
  'desde',
  'el',
  'en',
  'entre',
  'hacia',
  'hasta',
  'más',
  'menos',
  'muy',
  'nada',
  'para',
  'por',
  'siempre',
  'sin',
  'sobre',
  'solo',
  'tan',
  'todo',
  'un',
  'una',
  'ya',
]);

/** Verbos que solo dicen qué se puede o se debe hacer: «no puede evitarlo, puede detectarlo» no corrige a nadie. */
const AUXILIARES: ReadonlySet<string> = new Set([
  'puede',
  'pueden',
  'podía',
  'podían',
  'podrá',
  'podrán',
  'podría',
  'podrían',
  'pudo',
  'pudieron',
  'debe',
  'deben',
  'debía',
  'debían',
  'deberá',
  'deberán',
  'debería',
  'deberían',
  'suele',
  'suelen',
  'solía',
  'solían',
]);

/**
 * Si entre el signo y el verbo repetido hay algo tapado (código, una cita), ese algo es el sujeto de la
 * segunda frase: «…, `intermediario()` tiene más trabajo» no repite el verbo para corregir.
 */
function hayAlgoEnMedio(bloque: BloqueLeido, inicio: number, fin: number): boolean {
  const encontrado = bloque.voz.slice(inicio, fin);
  const signo = Math.max(
    encontrado.lastIndexOf(','),
    encontrado.lastIndexOf(';'),
    encontrado.lastIndexOf(':'),
  );
  return (
    bloque.original.slice(inicio + signo + 1, fin).trim() !== bloque.voz.slice(inicio + signo + 1, fin).trim()
  );
}

export const noEsXEsY = reglaPorBloque(
  {
    id: 'no-es-x-es-y',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Negar algo para afirmar lo contrario con el mismo verbo: «no es una dirección: es una promesa».',
    porQue:
      'Es el giro más repetido de los textos automáticos: corrige una idea que el lector no tenía. Solo hace falta si deshace una confusión que la gente tiene de verdad.',
    arreglo:
      'Di solo lo que es: «un puntero guarda una promesa». Si la confusión es real y frecuente, déjala y cuenta de dónde sale.',
  },
  (bloque) =>
    [...bloque.voz.matchAll(NEGACION_REPETIDA)].flatMap((encontrada): Hallado[] => {
      const [entera, , verbo = '', medio = ''] = encontrada;
      const fin = encontrada.index + entera.length;
      const esDecir = verbo.toLowerCase() === 'es' && /^\s+decir(?![\p{L}])/u.test(bloque.voz.slice(fin));
      const sinPalabras = NO_SON_VERBOS.has(verbo.toLowerCase()) || AUXILIARES.has(verbo.toLowerCase());
      if (sinPalabras || !/\p{L}/u.test(medio) || esDecir) return [];
      if (enSubordinada(bloque, encontrada.index) || hayAlgoEnMedio(bloque, encontrada.index, fin)) return [];
      const tramo = { inicio: encontrada.index, fin };
      return [{ ...tramo, mensaje: `«${citar(bloque, tramo)}» niega algo para afirmarlo justo después.` }];
    }),
);

const descripcionDeCorregir = {
  id: 'corregir-al-lector',
  gravedad: 'aviso',
  familia: 'construcciones',
  detecta:
    'Contrastes que corrigen al lector: «no se trata de X, sino de Y», «X, no Y», «más que X, Y», «no solo X, sino también Y».',
  porQue:
    'Cuando nadie ha dicho X, desmentirlo es un relleno con aire de profundidad. Usado como muletilla, el lector nota el molde.',
  arreglo:
    'Si la creencia equivocada existe y es común, cuéntala como tal. Si no, quédate con la parte afirmativa.',
} as const;

const contrastes = reglaDeFrases(descripcionDeCorregir, {
  enCualquierSitio: [
    'no se trata (solo |solamente |únicamente )?de [^.;:]{1,80}?[,;] sino de',
    'no se trata de [^.;]{1,80}?[.;:] se trata de',
    'no (solo|sólo|solamente|únicamente) [^.;:]{1,120}? sino (que )?(también|además)',
    'no (solo|sólo) eso[,:]',
    'no (es|son|era|eran|fue|fueron|será|serán) [^.;:¿?¡!]{1,80}?,? sino',
  ],
  alEmpezar: ['más que [^,.;:]{1,60},'],
  mensaje: (cita) => `«${cita}» corrige una idea que nadie ha defendido.`,
});

/**
 * «No lo copia, lo comparte»: el mismo pronombre a los dos lados con verbos distintos. Con el mismo
 * verbo ya es un error de «no es X, es Y».
 */
const PRONOMBRE_REPETIDO =
  /(?<![\p{L}\p{N}])no\s+(lo|la|los|las|le|les|se|me|te|nos|os)\s+(\p{L}+)[^,.;:¿?¡!]{0,80}?[,;:]\s+\1\s+(\p{L}+)/giu;

function pronombreRepetido(bloque: BloqueLeido): Hallado[] {
  return [...bloque.voz.matchAll(PRONOMBRE_REPETIDO)].flatMap((encontrada): Hallado[] => {
    const [entera, , antes = '', despues = ''] = encontrada;
    if (antes.toLowerCase() === despues.toLowerCase() || enSubordinada(bloque, encontrada.index)) return [];
    const tramo = { inicio: encontrada.index, fin: encontrada.index + entera.length };
    return [{ ...tramo, mensaje: `«${citar(bloque, tramo)}» corrige una idea que nadie ha defendido.` }];
  });
}

/** «…la seguridad, no la comodidad.»: el contraste cierra la frase con una pieza paralela a la anterior. */
const CONTRASTE_FINAL =
  /,\s+no\s+(?:el|la|los|las|un|una|unos|unas|de|del|en|por|con|para|a|al|sobre|desde|hasta|entre|sin)\s+[^,;:¿?¡!]{1,40}?[.!]?$/iu;
const CLASE_DE: Readonly<Record<string, string>> = {
  el: 'definido',
  la: 'definido',
  los: 'definido',
  las: 'definido',
  un: 'indefinido',
  una: 'indefinido',
  unos: 'indefinido',
  unas: 'indefinido',
  de: 'de',
  del: 'de',
  a: 'a',
  al: 'a',
};
const claseDe = (palabra: string): string => CLASE_DE[palabra.toLowerCase()] ?? palabra.toLowerCase();

function contrastesFinales(bloque: BloqueLeido): Hallado[] {
  return bloque.frases.flatMap((frase): Hallado[] => {
    const texto = textoDe(bloque, frase);
    const encontrado = CONTRASTE_FINAL.exec(texto);
    if (encontrado === null) return [];
    const anteriores = palabras(texto.slice(0, encontrado.index))
      .slice(-6)
      .map(({ inicio, fin }) => claseDe(texto.slice(inicio, fin)));
    const cola = encontrado[0];
    const paralela = palabras(cola)
      .slice(1, 2)
      .some(({ inicio, fin }) => anteriores.includes(claseDe(cola.slice(inicio, fin))));
    if (!paralela) return [];
    const tramo = { inicio: frase.inicio + encontrado.index, fin: frase.fin };
    return [{ ...tramo, mensaje: `«${citar(bloque, tramo)}» corrige una idea que nadie ha defendido.` }];
  });
}

/** Negar que algo exista o que baste no corrige a nadie: «No hay copia en la biblioteca. Es un artículo…». */
const EMPIEZA_NEGANDO =
  /^[¿¡«"(]*no\s+(?!(?:hay|había|hubo|ha\s+habido|basta|bastaba|existe|existen|hace\s+falta)(?!\p{L}))\p{L}+/iu;
/** «Es preciso contarlo» no dice lo que la cosa es. */
const EMPIEZA_AFIRMANDO =
  /^[¿¡«"(]*(?:es|son|era|eran|fue|fueron)(?![\p{L}\p{N}])(?!\s+(?:preciso|necesario|posible|imposible|mejor|fácil|difícil|decir|verdad|cierto|probable)(?!\p{L}))/iu;

/** «No mide cuánto vive. Es una propiedad…»: la misma corrección partida en dos frases. */
function negacionYAfirmacion(bloque: BloqueLeido): Hallado[] {
  return pares(bloque.frases).flatMap(([anterior, siguiente]): Hallado[] => {
    if (!EMPIEZA_NEGANDO.test(textoDe(bloque, anterior))) return [];
    const afirmacion = EMPIEZA_AFIRMANDO.exec(textoDe(bloque, siguiente));
    if (afirmacion === null) return [];
    const tramo = { inicio: anterior.inicio, fin: siguiente.inicio + afirmacion[0].length };
    return [{ ...tramo, mensaje: 'Niega en una frase para afirmar en la siguiente.' }];
  });
}

export const corregirAlLector: Regla = {
  ...descripcionDeCorregir,
  buscar: (bloques, contexto) => [
    ...contrastes.buscar(bloques, contexto),
    ...bloques.flatMap((bloque) =>
      [...contrastesFinales(bloque), ...negacionYAfirmacion(bloque), ...pronombreRepetido(bloque)].map(
        (hallado) => ({
          bloque,
          ...hallado,
        }),
      ),
    ),
  ],
};

export const gerundioValorativo = reglaDeFrases(
  {
    id: 'gerundio-valorativo',
    gravedad: 'error',
    familia: 'construcciones',
    detecta:
      'Un gerundio al final de la frase que opina sobre lo que se acaba de decir: «…, destacando su sencillez», «…, lo que subraya su valor».',
    porQue:
      'Añade una valoración que nadie ha pedido y que el lector no puede comprobar. Es de las marcas más claras de la escritura automática.',
    arreglo:
      'Quita la coletilla. Si la valoración se sostiene, dila en una frase propia con el dato que la apoya.',
  },
  {
    enCualquierSitio: [
      ', (destacando|subrayando|resaltando|evidenciando|simbolizando|consolidándose|posicionándose|erigiéndose)',
      ', poniendo de (relieve|manifiesto)',
      ', sentando las bases',
      ', marcando (un|una|el) (hito|antes|punto|momento|nuevo|nueva)',
      ', contribuyendo a',
      ', (garantizando|asegurando) así',
      ', reflejando (su|la|el|un|una) (importancia|relevancia|influencia|compromiso|evolución|capacidad|papel|valor)',
      ', lo que (subraya|evidencia|destaca|resalta|ilustra|pone de (relieve|manifiesto)|demuestra su|refleja (su|la))',
    ],
    mensaje: (cita) => `«${cita}» cuelga una opinión al final de la frase.`,
  },
);

export const gerundioDeEfecto = reglaDeFrases(
  {
    id: 'gerundio-de-efecto',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Una consecuencia encadenada con un gerundio o con «lo que»: «…, permitiendo compartirlas», «…, lo que permite…».',
    porQue:
      'A veces es la forma más corta de decirlo. Repetida, deja frases largas que nunca terminan y suena a folleto.',
    arreglo:
      'Prueba a cortar la frase y contar la consecuencia en la siguiente: «Así, dos procesos pueden compartirlas».',
  },
  {
    enCualquierSitio: [
      ', (permitiendo|facilitando|mejorando|optimizando|potenciando|fomentando|impulsando|favoreciendo|proporcionando|aportando|ofreciendo)',
      ', (garantizando|asegurando)(?! así)',
      ', lo que (permite|facilita|garantiza|asegura|mejora|favorece|optimiza|contribuye|aporta|proporciona)',
    ],
    mensaje: (cita) => `«${cita}» encadena la consecuencia con un gerundio.`,
  },
);

export const serEsquivado = reglaDeFrases(
  {
    id: 'ser-esquivado',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Rodeos para no escribir «es» o «tiene»: «actúa como», «sirve como», «cuenta con», «alberga», «constituye un elemento».',
    porQue:
      'Los verbos sencillos son los que usa una persona. El rodeo alarga la frase y le da un tono de catálogo.',
    arreglo:
      'Prueba con «es» o «tiene»: «la TLB es una caché de traducciones», «el procesador tiene varias TLB».',
  },
  {
    enCualquierSitio: [
      '(actúa|actúan|actuaba|actuaban|actuó|sirve|sirven|servía|servían|sirvió) como( (un|una|unos|unas|el|la|los|las))?',
      '(cuenta|cuentan|contaba|contaban|contó|contará) con (un|una|unos|unas|dos|tres|cuatro|cinco|seis|ocho|varios|varias|numerosos|numerosas|múltiples|diversos|diversas|\\d+)',
      'alberga|albergan|albergaba|albergaban|albergó',
      '(ofrece|ofrecen|ofrecía|ofrecían|presenta|presentan|presentaba|presentaban) (una amplia|un amplio|numerosas|numerosos|diversas|diversos|múltiples|una gran|un gran) (gama|variedad|abanico|ventajas|posibilidades|opciones|beneficios)',
      '(constituye|constituyen|constituía|constituían|constituyó|representa|representan|representaba|representó|supone|suponen|suponía|supuso) (un|una) (pilar|elemento|componente|pieza|herramienta|avance|hito|desafío|reto|paso|cambio|salto|mejora|ejemplo|referente|ruptura)',
    ],
    mensaje: (cita) => `«${cita}» da un rodeo: quizá baste con «es» o «tiene».`,
  },
);

export const relacionVaga = reglaDeFrases(
  {
    id: 'relacion-vaga',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta: 'Relaciones que no dicen cuál es: «está estrechamente relacionado con», «se asocia a».',
    porQue: 'Decir que dos cosas están relacionadas no enseña nada; lo que enseña es cómo.',
    arreglo: 'Di qué hace una con la otra: «la paginación permite proteger un proceso de otro porque…».',
  },
  {
    enCualquierSitio: [
      '(está|están|estaba|estaban|estará|estarán|estuvo|estuvieron) (estrechamente |íntimamente |directamente |profundamente )?(relacionad|vinculad|ligad|asociad)[oa]s? (con|a|al)',
      'se (asocia|asocian|asociaba|asociaban|vincula|vinculan|relaciona|relacionan) (a menudo |con frecuencia |estrechamente |habitualmente |directamente )?(con|a|al)',
    ],
    mensaje: (cita) => `«${cita}» dice que hay relación sin decir cuál.`,
  },
);

export const definirLaPalabra = reglaDeFrases(
  {
    id: 'definir-la-palabra',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta: 'Definiciones que hablan de la palabra en lugar de la cosa: «el término X hace referencia a…».',
    porQue:
      'Es el arranque de una enciclopedia escrita en serie. Al lector le interesa la cosa, no el término.',
    arreglo:
      'Cuenta la situación y nombra la cosa al final: «…a ese puntero que apunta a memoria liberada lo llamamos colgante».',
  },
  {
    enCualquierSitio: [
      '(el|este|dicho) (término|concepto|vocablo|nombre) [^.;:]{0,40}?(hace referencia|se refiere|alude) a',
      '(la|esta) palabra [^.;:]{0,40}?(hace referencia|se refiere|alude) a',
      '(la palabra|el término|el vocablo)(?! que ) [^.;:]{0,30}?(significa|quiere decir|designa)',
    ],
    mensaje: (cita) => `«${cita}» define la palabra en vez de explicar la cosa.`,
  },
);

/** Cualidades que los textos automáticos ponen de tres en tres. */
const CUALIDADES: ReadonlySet<string> = new Set(
  [
    'accesible',
    'accesibilidad',
    'agilidad',
    'ágil',
    'calidad',
    'claridad',
    'claro',
    'coherencia',
    'coherente',
    'colaboración',
    'comodidad',
    'completo',
    'consistencia',
    'consistente',
    'creatividad',
    'dinámico',
    'eficacia',
    'eficaz',
    'eficiencia',
    'eficiente',
    'elegancia',
    'elegante',
    'escalabilidad',
    'escalable',
    'estabilidad',
    'estable',
    'excelencia',
    'fiabilidad',
    'fiable',
    'flexibilidad',
    'flexible',
    'fluidez',
    'fluido',
    'innovación',
    'innovador',
    'intuitivo',
    'legibilidad',
    'legible',
    'ligero',
    'limpio',
    'mantenibilidad',
    'mantenible',
    'moderno',
    'modularidad',
    'portabilidad',
    'portable',
    'potencia',
    'potente',
    'práctico',
    'precisión',
    'preciso',
    'predecible',
    'previsibilidad',
    'previsible',
    'productividad',
    'rapidez',
    'rápido',
    'rendimiento',
    'resiliencia',
    'rigor',
    'riguroso',
    'robustez',
    'robusto',
    'seguridad',
    'seguro',
    'sencillez',
    'sencillo',
    'simple',
    'simplicidad',
    'solidez',
    'sólido',
    'sostenibilidad',
    'sostenible',
    'transparencia',
    'transparente',
    'usabilidad',
    'velocidad',
    'versatilidad',
    'versátil',
  ].flatMap((lema) => flexiones(lema)),
);

/** Adverbios que pueden ir delante de una lista sin ser parte de ella: «como siempre, simple y elegante». */
const ADVERBIOS: ReadonlySet<string> = new Set([
  'siempre',
  'nunca',
  'también',
  'tampoco',
  'ahora',
  'antes',
  'después',
  'así',
  'bien',
  'mal',
  'aún',
  'todavía',
  'casi',
]);

const PIEZA_DE_LISTA = String.raw`(?:(?:el|la|los|las|su|sus|más|muy|tan)\s+)?(\p{L}+)`;
const TRES_EN_FILA = new RegExp(
  String.raw`(?<![\p{L}\p{N}],\s*)(?<!:\s*)(?<![\p{L}\p{N}])${PIEZA_DE_LISTA},\s+${PIEZA_DE_LISTA},?\s+(?:y|e)\s+${PIEZA_DE_LISTA}(?![\p{L}\p{N}])(?!,?\s+(?:y|e)\s)`,
  'giu',
);

export const triada = reglaPorBloque(
  {
    id: 'triada',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Tres cualidades en fila: «rápidas, eficientes y escalables», «claridad, previsibilidad y portabilidad». Las que vienen detrás de dos puntos son una lista que el texto anuncia, y no cuentan.',
    porQue:
      'El trío de adjetivos es el molde más reconocible del texto automático. Suena completo y no dice cuánto ni frente a qué.',
    arreglo: 'Quédate con la cualidad que puedes demostrar y demuéstrala con un número o un caso.',
  },
  (bloque) =>
    [...bloque.voz.matchAll(TRES_EN_FILA)].flatMap((encontrada): Hallado[] => {
      const piezas = encontrada.slice(1).map((pieza) => pieza.toLowerCase());
      const cualidades = piezas.filter((pieza) => CUALIDADES.has(pieza));
      if (cualidades.length < 2 || piezas.some((pieza) => ADVERBIOS.has(pieza))) return [];
      const tramo = { inicio: encontrada.index, fin: encontrada.index + encontrada[0].length };
      return [{ ...tramo, mensaje: `«${citar(bloque, tramo)}» son tres cualidades en fila.` }];
    }),
);

const PREGUNTA_DE_TITULAR = /^¿(?:y\s+)?(?:el|la|los|las|lo|su|sus|un|una)\s+\p{L}+(?:\s+\p{L}+)?\?$/iu;
const RESPUESTA =
  /^[«"(]*(?:(?:porque|sí|no|pues|entonces|la\s+respuesta|respuesta|simple|sencillo|fácil|depende)(?![\p{L}\p{N}])|\p{L}+\s+(?:contesta|responde)(?![\p{L}\p{N}]))/iu;
/** Palabras que solo contestan si la frase es corta: «Todo el programa.» sí, «Todos nuestros lectores recordarán…» no. */
const RESPUESTA_SUELTA =
  /^[«"(]*(?:nadie|nada|ninguno|ninguna|todo|toda|todos|todas|uno|una|que)(?![\p{L}\p{N}])/iu;
const PALABRAS_DE_RESPUESTA = 8;
/** Lo que, al empezar un párrafo, contesta la pregunta con la que acaba el anterior. */
const RESPUESTA_AL_EMPEZAR =
  /^[«"(]*(?:(?:la\s+respuesta|porque|depende|nadie|nada)(?![\p{L}\p{N}])|(?:sí|no)(?=[.,;:!]))/iu;

/** Cada pregunta del bloque con la frase que la sigue. */
function preguntasConSiguiente(
  bloque: BloqueLeido,
): { readonly pregunta: Tramo; readonly siguiente: Tramo }[] {
  return pares(bloque.frases)
    .filter(([pregunta]) => textoDe(bloque, pregunta).endsWith('?'))
    .map(([pregunta, siguiente]) => ({ pregunta, siguiente }));
}

export const remateConPregunta = reglaPorBloque(
  {
    id: 'remate-con-pregunta',
    gravedad: 'error',
    familia: 'construcciones',
    detecta:
      'El remate con pregunta: una pregunta de dos o tres palabras que se contesta en la frase siguiente, como un anuncio: «¿El resultado? Un desastre.».',
    porQue: 'Es un truco de anuncio para crear una intriga que no existe. Repetido, el lector lo ve venir.',
    arreglo: 'Dilo de una vez: «El resultado fue un programa que fallaba en producción».',
  },
  (bloque) =>
    preguntasConSiguiente(bloque)
      .filter(({ pregunta }) => PREGUNTA_DE_TITULAR.test(textoDe(bloque, pregunta)))
      .map(({ pregunta, siguiente }) => {
        const tramo = { inicio: pregunta.inicio, fin: siguiente.fin };
        return {
          ...tramo,
          mensaje: `«${citar(bloque, tramo)}» se pregunta y se contesta para crear intriga.`,
        };
      }),
  CON_FRASES,
);

const descripcionDePreguntaYRespuesta = {
  id: 'pregunta-y-respuesta',
  gravedad: 'aviso',
  familia: 'construcciones',
  detecta:
    'Una pregunta que el propio texto contesta enseguida, con una respuesta suelta («¿Cuánto dura? Todo el programa.») o al empezar el párrafo siguiente («La respuesta es…»).',
  porQue:
    'Una pregunta de verdad ayuda a pensar; la que se contesta sola solo retrasa la respuesta. Si se repite, se nota el molde.',
  arreglo:
    'Si la pregunta es la que se haría el lector, déjale pensarla: pon la respuesta más tarde o en una predicción. Si no, afirma directamente.',
} as const;

/** El párrafo que acaba en una pregunta y el siguiente, que la contesta nada más empezar. */
function preguntaEntreParrafos(bloques: readonly BloqueLeido[]): Marca[] {
  return pares(bloques).flatMap(([anterior, siguiente]): Marca[] => {
    const pregunta = anterior.frases.at(-1);
    const respuesta = siguiente.frases[0];
    const ambosParrafos = anterior.bloque.clase === 'parrafo' && siguiente.bloque.clase === 'parrafo';
    if (!ambosParrafos || pregunta === undefined || respuesta === undefined) return [];
    if (!textoDe(anterior, pregunta).endsWith('?')) return [];
    if (!RESPUESTA_AL_EMPEZAR.test(textoDe(siguiente, respuesta))) return [];
    return [
      {
        bloque: anterior,
        ...pregunta,
        mensaje: 'El párrafo acaba en una pregunta que el siguiente contesta nada más empezar.',
      },
    ];
  });
}

const preguntaYRespuestaEnElBloque = reglaPorBloque(
  descripcionDePreguntaYRespuesta,
  (bloque) =>
    preguntasConSiguiente(bloque).flatMap(({ pregunta, siguiente }): Hallado[] => {
      const texto = textoDe(bloque, siguiente);
      const esCorta = palabras(texto).length <= PALABRAS_DE_RESPUESTA;
      const respuesta = RESPUESTA.exec(texto) ?? (esCorta ? RESPUESTA_SUELTA.exec(texto) : null);
      if (respuesta === null || PREGUNTA_DE_TITULAR.test(textoDe(bloque, pregunta))) return [];
      const tramo = { inicio: pregunta.inicio, fin: siguiente.inicio + respuesta[0].length };
      return [{ ...tramo, mensaje: 'La pregunta se contesta en la frase siguiente.' }];
    }),
  CON_FRASES,
);

export const preguntaYRespuesta: Regla = {
  ...descripcionDePreguntaYRespuesta,
  buscar: (bloques, contexto) => [
    ...preguntaYRespuestaEnElBloque.buscar(bloques, contexto),
    ...preguntaEntreParrafos(bloques),
  ],
};

const CIERRES_REDONDOS = [
  /^(?:y\s+)?(?:esa|ese|eso|esto|esta|este|ahí|aquí)\s+(?:es|está|son|reside|radica)\s+(?:la\s+clave|la\s+diferencia|el\s+truco|el\s+secreto|lo\s+importante|lo\s+que\s+importa|la\s+cuestión|el\s+problema|el\s+quid|todo)[.!]?$/iu,
  /^(?:y\s+)?eso\s+(?:lo\s+)?cambia\s+todo[.!]?$/iu,
  /^así\s+de\s+(?:simple|sencillo|fácil)[.!]?$/iu,
  /^(?:ni\s+más\s+ni\s+menos|nada\s+más\s+y\s+nada\s+menos|y\s+punto)[.!]?$/iu,
  /;\s+(?:el|la|los|las|lo)\s+\p{L}+,\s+no[.!]?$/iu,
];

export const sentenciaFinal = reglaPorBloque(
  {
    id: 'sentencia-final',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Una frase redonda que cierra el párrafo: «Y ahí está la clave.», «El sitio era bueno; el momento, no.».',
    porQue:
      'Remata lo que el párrafo ya ha dicho. Suena a eslogan, y al final de cada párrafo se vuelve un tic.',
    arreglo: 'Bórrala y mira si el párrafo se sostiene. Casi siempre termina mejor en el último dato.',
  },
  (bloque) => {
    const ultima = bloque.frases.at(-1);
    if (ultima === undefined || bloque.frases.length < 2) return [];
    const texto = textoDe(bloque, ultima).trim();
    if (!CIERRES_REDONDOS.some((cierre) => cierre.test(texto))) return [];
    return [{ ...ultima, mensaje: `«${citar(bloque, ultima)}» remata el párrafo con una frase redonda.` }];
  },
  TEXTO_CORRIDO,
);

const PALABRAS_DE_TELEGRAMA = 4;
const TELEGRAMAS_SEGUIDOS = 3;

export const telegramas = reglaPorBloque(
  {
    id: 'telegramas',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Tres o más frases de cuatro palabras o menos seguidas: «Sin copias. Sin esperas. Sin sorpresas.».',
    porQue:
      'El ritmo de eslogan se nota fabricado y deja al lector sin los verbos que explican cómo se pasa de una idea a otra.',
    arreglo: 'Junta las frases en una que diga qué relación hay entre ellas.',
  },
  (bloque) => {
    const corta = (frase: Tramo): boolean => palabras(textoDe(bloque, frase)).length <= PALABRAS_DE_TELEGRAMA;
    const hallados: Hallado[] = [];
    let seguidas: Tramo[] = [];
    for (const frase of [...bloque.frases, null]) {
      if (frase !== null && corta(frase)) {
        seguidas.push(frase);
        continue;
      }
      const [primera] = seguidas;
      const ultima = seguidas.at(-1);
      if (primera !== undefined && ultima !== undefined && seguidas.length >= TELEGRAMAS_SEGUIDOS) {
        hallados.push({
          inicio: primera.inicio,
          fin: ultima.fin,
          mensaje: `${seguidas.length} frases telegráficas seguidas.`,
        });
      }
      seguidas = [];
    }
    return hallados;
  },
  TEXTO_CORRIDO,
);

export const CONSTRUCCIONES: readonly Regla[] = [
  noEsXEsY,
  corregirAlLector,
  gerundioValorativo,
  gerundioDeEfecto,
  serEsquivado,
  relacionVaga,
  definirLaPalabra,
  triada,
  remateConPregunta,
  preguntaYRespuesta,
  sentenciaFinal,
  telegramas,
];
