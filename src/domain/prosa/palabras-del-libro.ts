/**
 * La misma palabra en todo el libro. Dentro de un capítulo, una palabra quiere decir una sola cosa: el
 * reparto de términos fija cuál. Aquí se buscan los usos que se salen de ese reparto y que se pueden
 * reconocer por las palabras de alrededor.
 */
import { coincidencias, seLeeDeCorrido } from './buscar.ts';
import { alEmpezar, expresion, formas } from './expresiones.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Marca, Regla } from './regla.ts';
import { dentroDeAlguno } from './terminos.ts';

interface Encontrado {
  readonly bloque: BloqueLeido;
  readonly tramo: Tramo;
}

/** Cada coincidencia del patrón en el documento, en orden. */
const enElDocumento = (bloques: readonly BloqueLeido[], patron: RegExp): Encontrado[] =>
  bloques.flatMap((bloque) => coincidencias(patron, bloque.voz).map((tramo) => ({ bloque, tramo })));

const marca = ({ bloque, tramo }: Encontrado, mensaje: string): Marca => ({ bloque, ...tramo, mensaje });

/** Si el texto dice algo de la lista. Con `search`, que no recuerda dónde se quedó como hace `test`. */
const dice = (texto: string, patron: RegExp): boolean => texto.search(patron) >= 0;

const DEVOLVER = '(devolver|devuelv\\p{L}*|devolv\\p{L}*|devuelt[oa]s?)';
const HABLA_DE_MEMORIA = expresion(['memorias?', '([mc]|re)alloc', 'free', 'montón', 'bloques?', 'trozos?']);
/** «Pedir y devolver memoria», «pides B y devuelves A». Solo cuenta si el párrafo habla de memoria. */
const PEDIR_Y_DEVOLVER = expresion([`p[ie]d\\p{L}* ((?!p[ie]d)\\S+ ){0,3}?y ${DEVOLVER}`]);
const MENSAJE_DEVOLVER = 'Devolver es lo que hace return. La memoria que se suelta se libera.';

/** Usos que se salen del reparto estén donde estén. */
const FUERA_DEL_REPARTO: readonly { readonly patron: RegExp; readonly mensaje: string }[] = [
  {
    patron: expresion([
      `${DEVOLVER} (toda )?((el|la|los|las|su|sus|ese|esa) )?memoria (al|a la) (sistema|asignador|montón|núcleo|lista)`,
    ]),
    mensaje: MENSAJE_DEVOLVER,
  },
  {
    // «Un montón por hilo» es la zona de memoria, y «un montón de páginas» dice de qué está hecha. Solo es
    // una cantidad si detrás va en plural algo que no sea memoria. «Un montón de más de 64 MiB» dice lo que mide.
    patron: expresion([
      '(un montón|montones) de (código|gente|tiempo|trabajo|(?!(páginas|bloques|trozos|objetos|nodos|mínimos|máximos|dos|tres|seis|dieciséis|veinti(dós|trés|séis)|unos|unas|más|menos)(?!\\p{L}))\\p{Ll}+s)',
    ]),
    mensaje: 'Montón es la zona de la memoria dinámica. Para lo demás, di muchos o varios.',
  },
  {
    patron: expresion([
      '(montón|montones) (binari[oa]s?|binomial(es)?|de fibonacci|(de )?mínimos?|(de )?máximos?)',
    ]),
    mensaje: 'La estructura de datos es el montículo. El montón es la zona de la memoria dinámica.',
  },
  {
    patron: expresion(['(memoria|zona|región) del montículo', 'montículo de memoria']),
    mensaje: 'La zona de la memoria dinámica es el montón. El montículo es la estructura de datos.',
  },
  {
    patron: expresion([
      'reserv\\p{L}* ((un|una|el|la|los|las|más|menos|poca|mucha|toda la) )?(memoria|(bloques?|trozos?) (dinámic[oa]s?|de memoria))',
    ]),
    mensaje:
      'Lo que hace malloc es pedir memoria. Se reserva el sitio de un objeto o se reservan direcciones.',
  },
  {
    patron: expresion([
      '(fase|etapa|paso|tiempo|momento|proceso|errores|error|orden) de enlace',
      '((hasta|durante|tras) el|(antes|después) del) enlace(?! (interno|externo|de módulo))',
      '(?<!bibliotecas? de )enlace (estático|dinámico|perezoso|incremental)',
    ]),
    mensaje:
      'Lo que hace el enlazador se dice enlazar, y su trabajo, el enlazado. Enlace es la propiedad de un nombre.',
  },
];

/** Recorre las frases de todos los bloques y marca lo que encuentra el patrón en las que cumplen la condición. */
function enLasFrases(
  bloques: readonly BloqueLeido[],
  patron: RegExp,
  mensaje: string,
  condicion: (original: string) => boolean,
): Marca[] {
  return bloques.flatMap((bloque) =>
    bloque.frases
      .filter((frase) => condicion(bloque.original.slice(frase.inicio, frase.fin)))
      .flatMap((frase) =>
        coincidencias(patron, bloque.voz.slice(frase.inicio, frase.fin)).map((tramo) => ({
          bloque,
          inicio: frase.inicio + tramo.inicio,
          fin: frase.inicio + tramo.fin,
          mensaje,
        })),
      ),
  );
}

const ASIGNACION = expresion(['asignaci(ón|ones)(?! (de|del|dinámicas?|estáticas?|automáticas?)(?!\\p{L}))']);
const PIDE_MEMORIA = expresion(['([mc]|re)alloc', 'free', 'asignador(es)?', 'montón']);
/** Lo que acompaña a la asignación del signo igual, la que copia o mueve un valor. */
const DA_VALOR = expresion([
  '(operador|constructor)(es)?',
  '(sentencia|copia|compuesta|variable)s?',
  'expresi(ón|ones)',
  'movimiento',
  'lvalue',
]);

/** «Asignación» es el nombre del signo igual. Solo se confunde con pedir memoria en una frase que hable de ella. */
const asignacionDeMemoria = (bloques: readonly BloqueLeido[]): Marca[] =>
  enLasFrases(
    bloques,
    ASIGNACION,
    'Aquí asignación no dice si es dar valor o pedir memoria. Si es lo segundo, di asignación de memoria.',
    (frase) => dice(frase, PIDE_MEMORIA) && !frase.includes('=') && !dice(frase, DA_VALOR),
  );

const ENLACE_DE_ACCESO = expresion(['enlaces? de (acceso|control)']);

function fueraDelReparto(bloques: readonly BloqueLeido[]): Marca[] {
  const pedirYDevolver = enElDocumento(bloques, PEDIR_Y_DEVOLVER)
    .filter(({ bloque }) => dice(bloque.original, HABLA_DE_MEMORIA))
    .map((encontrado) => marca(encontrado, MENSAJE_DEVOLVER));
  return [
    ...pedirYDevolver,
    ...FUERA_DEL_REPARTO.flatMap(({ patron, mensaje }) =>
      enElDocumento(bloques, patron)
        // En un marco de llamada, el enlace estático es el de acceso: el que lleva al bloque de fuera.
        .filter(({ bloque }) => !dice(bloque.voz, ENLACE_DE_ACCESO))
        .map((encontrado) => marca(encontrado, mensaje)),
    ),
  ];
}

const HABLA_DE_MMAP = expresion(['mmap', 'PROT_NONE', 'MAP_NORESERVE']);
const RESERVAR = expresion([
  `${formas('reservar', 'reservamos')}(?! ((\\S+ ){0,4}?de )?direcciones| (espacio de )?memoria| sitio)`,
]);

/** En una frase que habla de `mmap`, «reservar» a secas: lo que se reserva son direcciones. */
const reservarConMmap = (bloques: readonly BloqueLeido[]): Marca[] =>
  enLasFrases(
    bloques,
    RESERVAR,
    'Lo que hace mmap sin memoria detrás es reservar direcciones: dilo con su complemento.',
    (frase) => dice(frase, HABLA_DE_MMAP),
  );

const BLOQUE_DE_LLAVES = expresion([
  'bloques? (de código|interior(es)?|exterior(es)?|anidados?|corrientes?|de la función)',
  'bloques? del (if|for|while|do|switch|bucle)',
  'ámbito de bloque',
]);
const BLOQUE = expresion(['bloques?']);
const LLAVES = expresion(['llaves?', 'begin']);
const BLOQUE_DE_MEMORIA = expresion(['bloques? (de memoria|dinámic[oa]s?|libres?|ocupados?|liberados?)']);

/** Si el bloque de texto llama «bloque» a lo que va entre llaves, o los nombra en la misma frase. */
const hablaDeLlaves = (bloque: BloqueLeido): boolean =>
  dice(bloque.voz, BLOQUE_DE_LLAVES) ||
  bloque.frases
    .map(({ inicio, fin }) => bloque.original.slice(inicio, fin))
    .some((frase) => dice(frase, BLOQUE) && dice(frase, LLAVES));

/** Si el texto usa «bloque» para lo que va entre llaves y también para la memoria de `malloc`. */
function bloqueDeDosCosas(bloques: readonly BloqueLeido[]): Marca[] {
  if (!bloques.some(hablaDeLlaves)) return [];
  return enElDocumento(bloques, BLOQUE_DE_MEMORIA).map((encontrado) =>
    marca(
      encontrado,
      'En este texto bloque ya es lo que va entre llaves. A la memoria que da malloc llámala trozo de memoria.',
    ),
  );
}

const NUCLEO_ENTERO = expresion([
  'núcleo (de|del|de un) sistema operativo',
  'núcleo de (linux|windows|freebsd|openbsd|netbsd|xnu|mach|unix|minix)',
]);
const NUCLEO_DEL_SISTEMA = expresion([
  'modo (de )?núcleo',
  '(espacio|memoria|pila|hilos?|módulos?|llamadas?|código) (de|del) núcleo',
  'llamadas? al núcleo',
]);

/** Si `a` empieza antes de que `b` acabe: «el código del núcleo del sistema operativo» ya lo nombra entero. */
const antes = (a: Encontrado, b: Encontrado): boolean =>
  a.bloque.indice < b.bloque.indice || (a.bloque.indice === b.bloque.indice && a.tramo.inicio < b.tramo.fin);

/** El núcleo del sistema operativo usado antes de nombrarlo entero. */
function nucleoSinNombrar(bloques: readonly BloqueLeido[]): Marca[] {
  const [primero] = enElDocumento(bloques, NUCLEO_DEL_SISTEMA);
  if (primero === undefined || dentroDeAlguno(primero.tramo, primero.bloque.enlazados)) return [];
  const [entero] = enElDocumento(bloques, NUCLEO_ENTERO);
  if (entero !== undefined && antes(entero, primero)) return [];
  return [
    marca(primero, 'La primera vez, di núcleo del sistema operativo: núcleo, a secas, es el del procesador.'),
  ];
}

/** Palabras que la primera vez tienen que llevar algo que diga de cuál se habla. */
const PRIMERA_VEZ: readonly {
  /** La palabra, sin los usos en los que significa otra cosa. */
  readonly palabra: RegExp;
  /** Lo que, justo detrás de la palabra, dice de cuál se habla. */
  readonly complemento: RegExp;
  /** Lo que lo dice en cualquier sitio de la frase. */
  readonly pista: RegExp;
  readonly mensaje: string;
}[] = [
  {
    // «En el marco de la norma» es un modismo; «en el marco de `retirar`», cuyo código está tapado, no.
    palabra: expresion([
      '(?<!(en el|dentro del) (?=marco del?\\s\\p{L}))marcos?(?! (de (trabajo|referencia)|teóricos?|ideológicos?|(conceptual|legal|general)(es)?)(?!\\p{L}))',
    ]),
    complemento: alEmpezar(['de (\\p{L}+ )?(llamada|página|pila)', 'físicos?', 'nativos?']),
    pista: expresion(['paginación']),
    mensaje: 'La primera vez, di marco de llamada o marco de página.',
  },
  {
    palabra: expresion(['(?<!(fallos?|violación|violaciones|error|errores) de )segmentación']),
    complemento: alEmpezar(['del cauce', 'de (la )?memoria', 'de (un )?ELF']),
    pista: expresion(['paginación', 'cauce']),
    mensaje: 'La primera vez, di segmentación del cauce o segmentación de memoria.',
  },
];

function sinComplemento(bloques: readonly BloqueLeido[]): Marca[] {
  return PRIMERA_VEZ.flatMap(({ palabra, complemento, pista, mensaje }) => {
    const [primera] = enElDocumento(bloques, palabra);
    if (primera === undefined) return [];
    const { bloque, tramo } = primera;
    const loDiceDetras = complemento.test(bloque.voz.slice(tramo.fin).trimStart());
    const loDiceLaFrase = bloque.frases
      .filter((frase) => dentroDeAlguno(tramo, [frase]))
      .some((frase) => dice(bloque.voz.slice(frase.inicio, frase.fin), pista));
    // En cursiva o en negrita es donde se presenta: la frase está diciendo qué es. En un `<T>` o en un
    // `<Define>` lo dice la ficha, a un toque.
    const sePresenta = dentroDeAlguno(tramo, [...bloque.cursivas, ...bloque.negritas, ...bloque.enlazados]);
    return loDiceDetras || loDiceLaFrase || sePresenta ? [] : [marca(primera, mensaje)];
  });
}

/** «C. El estado lo crea quien llama», la tercera opción de una lista. */
const ETIQUETA_AL_EMPEZAR = /(?<=^\s*)C(?=[.)]\s)/gu;
/** «Para este caso C tiene remedio» habla del lenguaje: «este caso» ya está completo sin la letra. */
const ETIQUETA_NOMBRADA = expresion([
  '(?<=(?<!(este|esta|ese|esa|aquel|aquella|cada|cualquier|todo|toda|algún|ningún) )(diseño|opción|caso|variante|apartado|respuesta) )C(?![+#])',
]);
const LENGUAJE_C = expresion(['(en|de|lenguaje) C(?![+#])']);

/** «C» como nombre de una opción en un texto donde también es el lenguaje. */
function letraDeDosCosas(bloques: readonly BloqueLeido[]): Marca[] {
  if (!bloques.some((bloque) => dice(bloque.voz, LENGUAJE_C))) return [];
  return [ETIQUETA_AL_EMPEZAR, ETIQUETA_NOMBRADA]
    .flatMap((patron) => enElDocumento(bloques, patron))
    .map((encontrado) =>
      marca(encontrado, 'Aquí C nombra una opción y también el lenguaje. Ponle otro nombre a la opción.'),
    );
}

/** Lo que solo se nota si el texto se lee de corrido: la primera vez de una palabra, o dos usos lejanos. */
const deUnSitioAOtro = (bloques: readonly BloqueLeido[]): Marca[] => [
  ...bloqueDeDosCosas(bloques),
  ...nucleoSinNombrar(bloques),
  ...sinComplemento(bloques),
  ...letraDeDosCosas(bloques),
];

export const unaPalabraParaDosCosas: Regla = {
  id: 'una-palabra-para-dos-cosas',
  gravedad: 'aviso',
  familia: 'vocabulario',
  detecta:
    'Palabras que el reparto del libro reserva para una cosa usadas para otra: devolver memoria, un montón de cosas, asignación a secas en una frase sobre memoria, reservar memoria o el enlace como trabajo del enlazador. En un texto que se lee de corrido, también bloque para lo que va entre llaves y para la memoria, el núcleo del sistema operativo sin nombrarlo entero, marco y segmentación sin complemento la primera vez, o C como lenguaje y como opción.',
  porQue:
    'Dentro de un capítulo, una palabra quiere decir una sola cosa. Si bloque es lo que va entre llaves, la memoria que da malloc no puede ser otro bloque doce líneas más abajo: el lector cree que habla de lo mismo.',
  arreglo:
    'Usa la palabra que fija el reparto: devolver para return, liberar para free, trozo de memoria si bloque ya es de llaves, enlazar para el enlazador. Si el capítulo trata justo de eso, como uno de asignadores, deja una excepción con el motivo.',
  buscar: (bloques) => [
    ...fueraDelReparto(bloques),
    ...asignacionDeMemoria(bloques),
    ...reservarConMmap(bloques),
    ...(seLeeDeCorrido(bloques) ? deUnSitioAOtro(bloques) : []),
  ],
};

export const PALABRAS_DEL_LIBRO: readonly Regla[] = [unaPalabraParaDosCosas];
