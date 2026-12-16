/**
 * Fórmulas sin uso legítimo en el libro. Cada una se reconoce en cualquier tiempo verbal, número y
 * género, y la construcción se detiene si aparece.
 */
import { citar, coincidencias, reglaDeFrases } from './buscar.ts';
import { formas } from './expresiones.ts';
import type { Regla } from './regla.ts';

export const cubrirse = reglaDeFrases(
  {
    id: 'cubrirse',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Fórmulas que anuncian que algo importa en lugar de contarlo: «cabe destacar», «es importante señalar», «conviene recordar».',
    porQue:
      'El lector no necesita que le avisen de que viene algo importante: necesita el dato. Son la marca más reconocible del texto escrito en serie.',
    arreglo:
      'Bórrala y empieza por lo que ibas a decir. Si de verdad importa, se notará en lo que pasa cuando falta.',
  },
  {
    enCualquierSitio: [
      '(es|resulta|sería|parece) (muy |especialmente |sumamente )?(importante|fundamental|esencial|crucial|necesario|interesante|conveniente|relevante) (señalar|destacar|subrayar|recordar|mencionar|tener en cuenta|tener presente|notar|resaltar|aclarar|entender|comprender|observar|advertir|insistir en)',
      'cabe (destacar|señalar|mencionar|recordar|resaltar|subrayar|añadir|aclarar|apuntar|preguntarse|notar|decir)',
      '(conviene|convendría) (recordar|señalar|destacar|tener en cuenta|tener presente|mencionar|subrayar|aclarar|insistir en|no olvidar)',
      '(vale|merece) la pena (mencionar|señalar|destacar|recordar|subrayar|notar|resaltar|aclarar|insistir en|tener en cuenta)',
      '(hay|habrá|habría) que tener (en cuenta|presente)',
      'no (hay que|debemos|podemos|se debe|conviene) olvidar',
      'es preciso (señalar|destacar|recordar|aclarar|subrayar|mencionar|tener en cuenta)',
      'huelga (decir|señalar|recordar)',
      'no está de más (recordar|señalar|decir|mencionar|insistir en|aclarar)',
      'es de (destacar|señalar|resaltar|notar)',
      '(esto|eso|ello|lo anterior) no (significa|quiere decir|implica) necesariamente',
      '(debe|deben|debería|deberían|ha de|han de) (entenderse|interpretarse|tratarse|verse|considerarse|leerse) como [^.;:]{1,80}? más que como',
    ],
    mensaje: (cita) => `«${cita}» avisa de que algo importa en vez de contarlo.`,
  },
);

export const resumen = reglaDeFrases(
  {
    id: 'resumen',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Cierres que resumen lo que se acaba de leer: «en resumen», «en definitiva», «como hemos visto».',
    porQue:
      'Repetir lo que el lector tiene dos párrafos más arriba le hace perder el tiempo y suena a redacción escolar.',
    arreglo:
      'Quita el resumen. Si el párrafo necesita un final, que sea un dato nuevo o la consecuencia que todavía no se ha dicho.',
  },
  {
    enCualquierSitio: [
      'en (resumen|conclusión|síntesis|resumidas cuentas)',
      'a modo de (resumen|conclusión|síntesis|recapitulación)',
      'en definitiva',
      '(como|según) (ya )?hemos (visto|comprobado|explicado|comentado|mencionado|dicho)',
      'como (ya )?se ha (visto|explicado|comentado|mencionado|dicho)',
    ],
    alEmpezar: [
      'para (resumir|concluir|terminar|finalizar|cerrar|recapitular)',
      'resumiendo|recapitulando|en suma',
    ],
    mensaje: (cita) => `«${cita}» resume lo que el lector acaba de leer.`,
  },
);

const ADJETIVOS_HINCHADOS =
  '(fundamental|fundamentales|clave|crucial|cruciales|esencial|esenciales|vital|vitales|decisivo|decisivos|central|centrales|determinante|determinantes|primordial|primordiales|trascendental|trascendentales|protagonista|importante|importantes|destacado|destacados|relevante|relevantes|significativo|significativos|preponderante)';

export const inflarImportancia = reglaDeFrases(
  {
    id: 'inflar-importancia',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Frases que inflan la importancia de algo sin decir qué hizo: «desempeña un papel fundamental», «sentó las bases», «marcó un antes y un después».',
    porQue: 'Sirven para cualquier tema, así que no dicen nada de este. El lector las salta.',
    arreglo:
      'Cuenta qué cambió exactamente, con su fecha, su máquina o su número: «desde el Atlas, cada programa ve la memoria entera como suya».',
  },
  {
    enCualquierSitio: [
      `(un|el|su|sus|los|este|ese) papel(es)? (muy )?${ADJETIVOS_HINCHADOS}`,
      `${formas('sentar', 'sienta', 'sientan', 'siente', 'sienten')} (las|los|unas|unos) (bases|cimientos)`,
      'punto de inflexión(?! (de|en) (la|una) (curva|función|gráfica))',
      'piedra angular',
      'un antes y un después',
      `${formas('marcar')} (un|el) (hito|momento (crucial|clave|decisivo|histórico)|punto de inflexión)`,
      'en (constante|continua|permanente) (evolución|transformación)',
      '(el|un|nuestro) panorama (actual|tecnológico|informático)',
      '(un|como|el) testimonio (duradero |vivo |claro )?de',
      '(legado|huella) (duradero|duradera|perdurable|imborrable|indeleble)',
      `${formas('dejar')} (una |su )?huella`,
      'cambio de paradigma',
      `${formas('allanar')} el camino`,
      `se ${formas('erigir', 'erige', 'erigen')} (como|en)|erigiéndose (como|en)`,
      `se ${formas('posicionar')} como|posicionándose como`,
      `se ${formas('consolidar')} como|consolidándose como`,
      'sin precedentes',
      '(cambió|cambiaron|cambiaría|transformó|transformaron|revolucionó|revolucionaron) para siempre',
      `${formas('revolucionar')} (la forma|el modo|la manera)`,
      `${formas('ocupar')} un (lugar|puesto) (fundamental|central|destacado|privilegiado|especial|clave|importante|preponderante)`,
      'de (vital|suma|crucial|capital|primordial) importancia',
      'ampliamente (citado|citada|citados|citadas|reconocido|reconocida|elogiado|elogiada)',
      '(artículo|trabajo|obra|estudio|libro) seminal',
    ],
    mensaje: (cita) => `«${cita}» infla la importancia sin decir qué cambió.`,
  },
);

export const retosYFuturo = reglaDeFrases(
  {
    id: 'retos-y-futuro',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Párrafos de «retos y perspectivas»: «a pesar de sus desafíos», «el futuro parece prometedor», «queda mucho camino por recorrer».',
    porQue:
      'Es el cierre de manual de los textos automáticos. No da ningún dato y vale para cualquier tecnología.',
    arreglo:
      'Nombra el problema concreto que sigue abierto y quién trabaja en él, o termina en el límite que deja la idea.',
  },
  {
    enCualquierSitio: [
      'a pesar de (sus|estos|esos|los|tales) (desafíos|retos|limitaciones|inconvenientes)',
      `(se )?${formas('enfrentar')} (a )?(varios|numerosos|diversos|nuevos|importantes|grandes|múltiples|significativos) (desafíos|retos)`,
      'el futuro (de [^.;:]{1,60} )?(parece|se presenta|se antoja|es|resulta) (prometedor|brillante|apasionante|incierto)',
      'de cara al futuro',
      '(desafíos|retos) y oportunidades|oportunidades y (desafíos|retos)',
      'queda (todavía |aún )?mucho (camino )?por (recorrer|hacer)',
      'invitan? al optimismo',
      '(perspectivas|tendencias) (de futuro|futuras|emergentes)',
      'el tiempo dirá',
    ],
    mensaje: (cita) => `«${cita}» es una fórmula de retos y futuro.`,
  },
);

export const anunciarElCapitulo = reglaDeFrases(
  {
    id: 'anunciar-el-capitulo',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Anuncios de lo que se va a contar: «en este capítulo veremos», «vamos a sumergirnos», «a continuación se explica».',
    porQue: 'El lector ya está leyendo. Anunciar el contenido retrasa el contenido.',
    arreglo: 'Empieza directamente por el problema o por el ejemplo.',
  },
  {
    enCualquierSitio: [
      'en (este|el presente|esta) (capítulo|apartado|artículo|texto|libro|tema|sección|ensayo|lección|página) (veremos|vamos a|exploraremos|aprenderemos|analizaremos|estudiaremos|descubriremos|abordaremos|nos adentraremos|repasaremos|trataremos|conoceremos|examinaremos|presentaremos|recorreremos|se (verá|explorará|analizará|estudiará|abordará|presenta|explica|describe|aborda|analiza))',
      'a continuación,? (veremos|exploraremos|analizaremos|vamos a|se (explica|describe|presenta|muestra|detalla))',
      '(vamos a|voy a) (sumergirnos|adentrarnos|explorar|descubrir|profundizar|desentrañar|analizar|repasar)',
      'sumerjámonos|adentrémonos|exploremos|descubramos|profundicemos|desentrañemos|naveguemos',
      '(te|os|les) (invito|invitamos) a (explorar|descubrir|acompañarnos|adentrarte|sumergirte|recorrer)',
      'acompáñanos|acompáñame',
      'a lo largo de (este|esta) (capítulo|libro|apartado|artículo|sección)',
      '(este|el presente) (capítulo|artículo|apartado|texto) (explora|examina|analiza|aborda|presenta|ofrece|repasa|describe|recorre|se centra en)',
    ],
    mensaje: (cita) => `«${cita}» anuncia lo que se va a contar.`,
  },
);

export const fraseDeAsistente = reglaDeFrases(
  {
    id: 'frase-de-asistente',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Frases de quien atiende una consulta: «¡Claro!», «aquí tienes un resumen», «espero que te sirva», «no tengo acceso a…».',
    porQue:
      'Delatan un texto pegado de una conversación con un asistente. Un libro no contesta a nadie ni avisa de lo que sabe.',
    arreglo: 'Quítala. Si hacía de transición, la frase siguiente suele bastar sola.',
  },
  {
    enCualquierSitio: [
      '¡(claro|por supuesto)',
      '(espero|ojalá) que (esto |este [^.]{0,30})?(te|le|os|les) (sirva|resulte útil|resulte de ayuda|haya servido|ayude|haya ayudado)',
      'aquí (tienes|tiene|tenéis) (un|una) (breve |pequeño |pequeña |rápido |rápida )?(resumen|explicación|lista|versión|guía|desglose)',
      'si (tienes|tiene|tenéis) (más|alguna|cualquier|otra) (pregunta|duda|consulta)',
      'no (dudes|dude|dudéis) en',
      '¿(quieres|te gustaría|deseas|desea|prefieres) que (te )?(añada|amplíe|explique|profundice|incluya|prepare|muestre|escriba|haga)',
      '¿(listo|lista|listos|listas|preparado|preparada|preparados)\\?',
      '¡(empecemos|comencemos|manos a la obra|vamos allá)',
      'como (bien )?(su|el) (propio )?nombre (indica|sugiere|da a entender)',
      '¿(te has|alguna vez te has|nunca te has) preguntado',
      '(hasta|a fecha de|en) mi (última )?(actualización|fecha de corte)',
      'no (dispongo|tengo) (de )?(información|acceso|datos)',
      '(en|según) los resultados de (la )?búsqueda',
      'veamos',
    ],
    mensaje: (cita) => `«${cita}» es una frase de asistente, no de libro.`,
  },
);

export const excusarseEnLasFuentes = reglaDeFrases(
  {
    id: 'excusarse-en-las-fuentes',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Excusas de quien no ha buscado: «la información disponible no permite establecer», «no está ampliamente documentado», «los detalles son escasos».',
    porQue:
      'No dicen nada del tema, solo que el texto no sabe. El lector no puede comprobar dónde se buscó ni qué faltaba.',
    arreglo:
      'Busca el dato. Si de verdad no consta, di qué fuente has mirado y qué es lo que no dice, o quita la frase.',
  },
  {
    enCualquierSitio: [
      'según la información (disponible|de la que dispongo)',
      'la información (disponible|existente) no permite',
      'la información (pública |específica |concreta )?(disponible |existente )?(sobre [^.;:]{1,50} )?es (limitada|escasa|insuficiente)',
      'no (está|están|ha sido|han sido) (ampliamente|bien) documentad[oa]s?',
      '(los|sus) detalles (son|eran|siguen siendo) (escasos|pocos)',
      'hay (muy )?(pocos|escasos) datos (sobre|acerca de)',
      'se sabe (muy )?poco (sobre|acerca de|de)',
    ],
    alEmpezar: ['no se ha podido (determinar|establecer|confirmar|precisar)'],
    mensaje: (cita) => `«${cita}» se excusa en las fuentes en vez de contar lo que se sabe.`,
  },
);

/** Lo que va justo después de un grupo de gente: si da nombres, la atribución deja de ser vaga. */
const DA_NOMBRES = /^(?:\s*,?\s*(?:como|entre\s+ellos|entre\s+otros)\s|\s*\(|\s+del?\s+\p{Lu})/u;

export const atribucionVaga = reglaDeFrases(
  {
    id: 'atribucion-vaga',
    gravedad: 'error',
    familia: 'formulas',
    detecta:
      'Opiniones sin dueño: «muchos expertos», «diversos estudios», «es bien sabido», «hay quien piensa».',
    porQue:
      'El lector no puede comprobar a quién se refiere. Una afirmación que se apoya en nadie no se apoya en nada.',
    arreglo: 'Di quién lo dijo, dónde y cuándo, con su cita. Si no lo sabes, no lo atribuyas.',
  },
  {
    enCualquierSitio: [
      '(muchos|algunos|numerosos|diversos|varios|ciertos) (expertos|especialistas|autores|investigadores|estudiosos|analistas|críticos|observadores|teóricos|científicos)',
      '(diversos|numerosos|varios|muchos|múltiples) (estudios|trabajos|análisis|informes|investigaciones)',
      '(es|está|son|están) (bien|ampliamente|generalmente|comúnmente|universalmente) (sabido|reconocido|aceptado|admitido|conocido)s?',
      'es (de )?sabido que',
      'como (es )?(bien )?sabido',
      '(según|para) (los|muchos|algunos) (expertos|especialistas|críticos|analistas)',
      'la comunidad (científica|informática|académica|técnica) (coincide|considera|reconoce|está de acuerdo)',
      'se (dice|cree|afirma|sostiene|considera) (comúnmente|generalmente|a menudo|habitualmente|ampliamente) que',
      'hay quien(es)? (dice|dicen|piensa|piensan|sostiene|sostienen|afirma|afirman|opina|opinan)',
      '(según|de acuerdo con) (algunas|muchas|diversas|varias|ciertas) fuentes',
      '(diversas|varias|numerosas|algunas) fuentes (señalan|indican|apuntan|sugieren|afirman)',
      'los críticos (señalan|sostienen|argumentan|afirman|coinciden)',
    ],
    descartar: (voz, tramo) => DA_NOMBRES.test(voz.slice(tramo.fin)),
    mensaje: (cita) => `«${cita}» atribuye la idea a alguien sin nombre.`,
  },
);

const RELLENO = [
  /(?<![\p{L}\p{N}])(?:TODO|FIXME|XXX|TBD)(?![\p{L}\p{N}])/gu,
  /\[(?:insertar|insert|completar|añadir|nombre|fecha|cita|referencia|enlace|autor|año)(?![\p{L}\p{N}])[^\]]*\]/giu,
  /lorem\s+ipsum/giu,
];

export const marcadorDeRelleno: Regla = {
  id: 'marcador-de-relleno',
  gravedad: 'error',
  familia: 'formulas',
  detecta: 'Huecos que se quedaron sin rellenar: TODO, FIXME, [fecha], [insertar …], lorem ipsum.',
  porQue: 'Llegarían tal cual al lector.',
  arreglo: 'Escribe lo que falta o quita la frase.',
  buscar: (bloques) =>
    bloques.flatMap((bloque) =>
      RELLENO.flatMap((patron) => coincidencias(patron, bloque.voz)).map((tramo) => ({
        bloque,
        ...tramo,
        mensaje: `«${citar(bloque, tramo)}» es un hueco sin rellenar.`,
      })),
    ),
};

export const FORMULAS: readonly Regla[] = [
  cubrirse,
  resumen,
  inflarImportancia,
  retosYFuturo,
  anunciarElCapitulo,
  fraseDeAsistente,
  atribucionVaga,
  marcadorDeRelleno,
  excusarseEnLasFuentes,
];
