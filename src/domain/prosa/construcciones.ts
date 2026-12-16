/**
 * Construcciones: moldes de frase que delatan el texto hecho en serie. Unas no tienen uso legítimo y
 * detienen la construcción; las que a veces son la mejor forma de decir algo salen como aviso.
 */
import { citar, pares, reglaDeFrases, reglaPorBloque, TEXTO_CORRIDO } from './buscar.ts';
import type { Hallado } from './buscar.ts';
import type { ClaseDeBloque } from './documento.ts';
import { palabras } from './frases.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Regla } from './regla.ts';

/** Bloques con frases completas, donde se puede mirar qué frase sigue a cuál. */
const CON_FRASES: readonly ClaseDeBloque[] = ['parrafo', 'elemento', 'dato'];

const textoDe = (bloque: BloqueLeido, tramo: Tramo): string => bloque.voz.slice(tramo.inicio, tramo.fin);

/** «No es X, es Y» con el mismo verbo a los dos lados. Las preposiciones repetidas no cuentan. */
const NEGACION_REPETIDA =
  /(?<![\p{L}\p{N}])no\s+(\p{L}+)\s+([^,.;:¿?¡!]{1,80}?)[,;:]\s+\1(?![\p{L}\p{N}])/giu;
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

export const noEsXEsY = reglaPorBloque(
  {
    id: 'no-es-x-es-y',
    gravedad: 'error',
    familia: 'construcciones',
    detecta:
      'Negar algo para afirmar lo contrario con el mismo verbo: «no es una dirección: es una promesa».',
    porQue:
      'Es el giro más repetido de los textos automáticos. Corrige una idea que el lector no tenía y le hace leer dos veces lo que cabe en una.',
    arreglo:
      'Di solo lo que es: «un puntero guarda una promesa». Si la confusión existe de verdad, cuéntala.',
  },
  (bloque) =>
    [...bloque.voz.matchAll(NEGACION_REPETIDA)].flatMap((encontrada): Hallado[] => {
      const [entera, verbo = '', medio = ''] = encontrada;
      const fin = encontrada.index + entera.length;
      const esDecir = verbo.toLowerCase() === 'es' && /^\s+decir(?![\p{L}])/u.test(bloque.voz.slice(fin));
      if (NO_SON_VERBOS.has(verbo.toLowerCase()) || !/\p{L}/u.test(medio) || esDecir) return [];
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

/** «…la seguridad, no la comodidad.»: el contraste cierra la frase con una pieza paralela a la anterior. */
const CONTRASTE_FINAL =
  /,\s+no\s+(?:el|la|los|las|lo|un|una|unos|unas|de|del|en|por|con|para|a|al|sobre|desde|hasta|entre|sin)\s+[^,;:¿?¡!]{1,40}?[.!]?$/iu;
const CLASE_DE: Readonly<Record<string, string>> = {
  el: 'definido',
  la: 'definido',
  los: 'definido',
  las: 'definido',
  lo: 'definido',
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

const EMPIEZA_NEGANDO = /^[¿¡«"(]*no\s+\p{L}+/iu;
const EMPIEZA_AFIRMANDO = /^[¿¡«"(]*(?:es|son|era|eran|fue|fueron)(?![\p{L}\p{N}])/iu;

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
      [...contrastesFinales(bloque), ...negacionYAfirmacion(bloque)].map((hallado) => ({
        bloque,
        ...hallado,
      })),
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
      '(la palabra|el término|el vocablo) [^.;:]{0,30}?(significa|quiere decir|designa)',
    ],
    mensaje: (cita) => `«${cita}» define la palabra en vez de explicar la cosa.`,
  },
);

/** Las formas de un adjetivo o de un nombre: «rápido» da «rápida», «rápidos» y «rápidas». */
function formasDe(lema: string): readonly string[] {
  if (lema.endsWith('o')) return [lema, `${lema.slice(0, -1)}a`, `${lema}s`, `${lema.slice(0, -1)}as`];
  if (lema.endsWith('or')) return [lema, `${lema}a`, `${lema}es`, `${lema}as`];
  if (lema.endsWith('z')) return [lema, `${lema.slice(0, -1)}ces`];
  if (/[aeiouáéíóú]$/u.test(lema)) return [lema, `${lema}s`];
  return [lema, `${lema}es`];
}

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
  ].flatMap(formasDe),
);

const PIEZA_DE_LISTA = String.raw`(?:(?:el|la|los|las|su|sus|más|muy|tan)\s+)?(\p{L}+)`;
const TRES_EN_FILA = new RegExp(
  String.raw`(?<![\p{L}\p{N}],\s{0,3})(?<![\p{L}\p{N}])${PIEZA_DE_LISTA},\s+${PIEZA_DE_LISTA},?\s+(?:y|e)\s+${PIEZA_DE_LISTA}(?![\p{L}\p{N}])(?!,?\s+(?:y|e)\s)`,
  'giu',
);

export const triada = reglaPorBloque(
  {
    id: 'triada',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Tres cualidades en fila: «rápidas, eficientes y escalables», «claridad, previsibilidad y portabilidad».',
    porQue:
      'El trío de adjetivos es el molde más reconocible del texto automático. Suena completo y no dice cuánto ni frente a qué.',
    arreglo: 'Quédate con la cualidad que puedes demostrar y demuéstrala con un número o un caso.',
  },
  (bloque) =>
    [...bloque.voz.matchAll(TRES_EN_FILA)].flatMap((encontrada): Hallado[] => {
      const cualidades = encontrada.slice(1).filter((pieza) => CUALIDADES.has(pieza.toLowerCase()));
      if (cualidades.length < 2) return [];
      const tramo = { inicio: encontrada.index, fin: encontrada.index + encontrada[0].length };
      return [{ ...tramo, mensaje: `«${citar(bloque, tramo)}» son tres cualidades en fila.` }];
    }),
);

const PREGUNTA_DE_TITULAR = /^¿(?:y\s+)?(?:el|la|los|las|lo|su|sus|un|una)\s+\p{L}+(?:\s+\p{L}+)?\?$/iu;
const RESPUESTA =
  /^[«"(]*(?:porque|sí|no|pues|entonces|la respuesta|respuesta|simple|sencillo|fácil|depende)(?![\p{L}\p{N}])/iu;

/** Cada pregunta del bloque con la frase que la sigue. */
function preguntasConSiguiente(
  bloque: BloqueLeido,
): { readonly pregunta: Tramo; readonly siguiente: Tramo }[] {
  return pares(bloque.frases)
    .filter(([pregunta]) => textoDe(bloque, pregunta).endsWith('?'))
    .map(([pregunta, siguiente]) => ({ pregunta, siguiente }));
}

export const preguntaRetoricaBreve = reglaPorBloque(
  {
    id: 'pregunta-retorica-breve',
    gravedad: 'error',
    familia: 'construcciones',
    detecta:
      'Una pregunta de dos o tres palabras que se contesta en la frase siguiente: «¿El resultado? Un desastre.».',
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

export const preguntaYRespuesta = reglaPorBloque(
  {
    id: 'pregunta-y-respuesta',
    gravedad: 'aviso',
    familia: 'construcciones',
    detecta:
      'Una pregunta que el propio texto contesta en la frase siguiente: «¿Para qué complicarlo? Porque…».',
    porQue:
      'Una pregunta de verdad ayuda a pensar; la que se contesta sola solo retrasa la respuesta. Si se repite, se nota el molde.',
    arreglo:
      'Si la pregunta es la que se haría el lector, déjale pensarla: pon la respuesta más tarde o en una predicción. Si no, afirma directamente.',
  },
  (bloque) =>
    preguntasConSiguiente(bloque).flatMap(({ pregunta, siguiente }): Hallado[] => {
      const respuesta = RESPUESTA.exec(textoDe(bloque, siguiente));
      if (respuesta === null || PREGUNTA_DE_TITULAR.test(textoDe(bloque, pregunta))) return [];
      const tramo = { inicio: pregunta.inicio, fin: siguiente.inicio + respuesta[0].length };
      return [{ ...tramo, mensaje: 'La pregunta se contesta en la frase siguiente.' }];
    }),
  CON_FRASES,
);

const CIERRES_REDONDOS = [
  /^(?:y\s+)?(?:esa|ese|eso|esto|esta|este|ahí|aquí)\s+(?:es|está|son|reside|radica)\s+(?:la clave|la diferencia|el truco|el secreto|lo importante|lo que importa|la cuestión|el problema|el quid|todo)[.!]?$/iu,
  /^(?:y\s+)?eso\s+(?:lo\s+)?cambia\s+todo[.!]?$/iu,
  /^así\s+de\s+(?:simple|sencillo|fácil)[.!]?$/iu,
  /^(?:ni más ni menos|nada más y nada menos|y punto)[.!]?$/iu,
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
  preguntaRetoricaBreve,
  preguntaYRespuesta,
  sentenciaFinal,
  telegramas,
];
