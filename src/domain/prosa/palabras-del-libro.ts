/**
 * La misma palabra en todo el libro. Dentro de un capítulo, una palabra quiere decir una sola cosa: el
 * reparto de términos fija cuál. Aquí se buscan los usos que se salen de ese reparto y que se pueden
 * reconocer por las palabras de alrededor.
 */
import { coincidencias } from './buscar.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Marca, Regla } from './regla.ts';

interface Encontrado {
  readonly bloque: BloqueLeido;
  readonly tramo: Tramo;
}

/** Cada coincidencia del patrón en el documento, en orden. */
const enElDocumento = (bloques: readonly BloqueLeido[], patron: RegExp): Encontrado[] =>
  bloques.flatMap((bloque) => coincidencias(patron, bloque.voz).map((tramo) => ({ bloque, tramo })));

const marca = ({ bloque, tramo }: Encontrado, mensaje: string): Marca => ({ bloque, ...tramo, mensaje });

const DEVOLVER = 'devolver|devuelv\\p{L}*|devolv\\p{L}*|devuelt[oa]s?';
const HABLA_DE_MEMORIA = /memoria|malloc|calloc|realloc|free|montón|bloques?|trozos?/iu;
/** «Pedir y devolver memoria», «pides B y devuelves A». Solo cuenta si el párrafo habla de memoria. */
const PEDIR_Y_DEVOLVER = new RegExp(
  `(?<![\\p{L}\\p{N}])p[ie]d\\p{L}*\\s+(?:(?!p[ie]d)\\S+\\s+){0,3}?y\\s+(?:${DEVOLVER})(?![\\p{L}\\p{N}])`,
  'giu',
);
const DEVOLVER_AL_SISTEMA = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${DEVOLVER})\\s+(?:(?:la|el|esa|ese|toda\\s+la|su|sus|los|las)\\s+)?memoria\\s+(?:al|a\\s+la)\\s+(?:sistema|asignador|montón|núcleo|lista)(?![\\p{L}\\p{N}])`,
  'giu',
);
const MENSAJE_DEVOLVER = 'Devolver es lo que hace return. La memoria que se suelta se libera.';

/** Usos que se salen del reparto estén donde estén. */
const FUERA_DEL_REPARTO: readonly { readonly patron: RegExp; readonly mensaje: string }[] = [
  { patron: DEVOLVER_AL_SISTEMA, mensaje: MENSAJE_DEVOLVER },
  {
    patron:
      /(?<![\p{L}\p{N}])un\s+montón(?![\p{L}\p{N}])(?!\s+(?:binari|binomial|de\s+fibonacci|mínim|máxim))/giu,
    mensaje:
      'Montón es la zona de la memoria dinámica. Para lo demás, di una pila de cosas, muchos o varios.',
  },
  {
    patron:
      /(?<![\p{L}\p{N}])(?:montón|montones)\s+(?:binari[oa]s?|binomial(?:es)?|de\s+fibonacci|mínimos?|máximos?|de\s+mínimos|de\s+máximos)(?![\p{L}\p{N}])/giu,
    mensaje: 'La estructura de datos es el montículo. El montón es la zona de la memoria dinámica.',
  },
  {
    patron:
      /(?<![\p{L}\p{N}])(?:(?:memoria|zona|región)\s+del\s+montículo|montículo\s+de\s+memoria)(?![\p{L}\p{N}])/giu,
    mensaje: 'La zona de la memoria dinámica es el montón. El montículo es la estructura de datos.',
  },
  {
    patron:
      /(?<![\p{L}\p{N}])asignaci(?:ón|ones)(?![\p{L}\p{N}])(?!\s+(?:de|del|dinámicas?|estáticas?|automáticas?)(?![\p{L}\p{N}]))/giu,
    mensaje:
      'Asignación, a secas, no dice si es dar valor o pedir memoria: di asignación de memoria o dar valor.',
  },
  {
    patron:
      /(?<![\p{L}\p{N}])reserv\p{L}*\s+(?:(?:un|una|el|la|los|las|más|menos|poca|mucha|toda\s+la)\s+)?(?:memoria|(?:bloques?|trozos?)\s+(?:dinámic[oa]s?|de\s+memoria))(?![\p{L}\p{N}])/giu,
    mensaje:
      'Lo que hace malloc es pedir memoria. Se reserva el sitio de un objeto o se reservan direcciones.',
  },
  {
    patron:
      /(?<![\p{L}\p{N}])(?:(?:fase|etapa|paso|tiempo|momento|proceso|errores?|orden)\s+de\s+enlace|(?:hasta|durante|tras)\s+el\s+enlace|(?:antes|después)\s+del\s+enlace|enlace\s+(?:estático|dinámico|perezoso|incremental))(?![\p{L}\p{N}])(?!\s+(?:interno|externo|de\s+módulo))/giu,
    mensaje:
      'Lo que hace el enlazador se dice enlazar, y su trabajo, el enlazado. Enlace es la propiedad de un nombre.',
  },
];

function fueraDelReparto(bloques: readonly BloqueLeido[]): Marca[] {
  const pedirYDevolver = enElDocumento(bloques, PEDIR_Y_DEVOLVER)
    .filter(({ bloque }) => HABLA_DE_MEMORIA.test(bloque.original))
    .map((encontrado) => marca(encontrado, MENSAJE_DEVOLVER));
  return [
    ...pedirYDevolver,
    ...FUERA_DEL_REPARTO.flatMap(({ patron, mensaje }) =>
      enElDocumento(bloques, patron).map((encontrado) => marca(encontrado, mensaje)),
    ),
  ];
}

const HABLA_DE_MMAP = /mmap|PROT_NONE|MAP_NORESERVE/u;
const RESERVAR =
  /(?<![\p{L}\p{N}])reserv(?:ar|a|an|ó|aron|amos|aba|aban|ará|arán|ando|ado|ada|ados|adas)(?![\p{L}\p{N}])(?!\s+(?:(?:el\s+)?espacio\s+de\s+)?(?:direcciones|sitio|memoria))/giu;

/** En una frase que habla de `mmap`, «reservar» a secas: lo que se reserva son direcciones. */
function reservarConMmap(bloques: readonly BloqueLeido[]): Marca[] {
  return bloques.flatMap((bloque) =>
    bloque.frases
      .filter((frase) => HABLA_DE_MMAP.test(bloque.original.slice(frase.inicio, frase.fin)))
      .flatMap((frase) =>
        coincidencias(RESERVAR, bloque.voz.slice(frase.inicio, frase.fin)).map((tramo) => ({
          bloque,
          inicio: frase.inicio + tramo.inicio,
          fin: frase.inicio + tramo.fin,
          mensaje: 'Lo que hace mmap sin memoria detrás es reservar direcciones: dilo con su complemento.',
        })),
      ),
  );
}

const BLOQUE_DE_LLAVES =
  /(?<![\p{L}\p{N}])(?:bloques?\s+(?:de\s+código|interior(?:es)?|exterior(?:es)?|anidados?|corrientes?|del\s+(?:if|for|while|do|switch|bucle)|de\s+la\s+función)|ámbito\s+de\s+bloque)(?![\p{L}\p{N}])/giu;
const BLOQUE = /(?<![\p{L}\p{N}])bloques?(?![\p{L}\p{N}])/iu;
const LLAVES = /(?<![\p{L}\p{N}])(?:llaves?|begin)(?![\p{L}\p{N}])/iu;
const BLOQUE_DE_MEMORIA =
  /(?<![\p{L}\p{N}])bloques?\s+(?:de\s+memoria|dinámic[oa]s?|libres?|ocupados?|liberados?)(?![\p{L}\p{N}])/giu;

/** Si el texto usa «bloque» para lo que va entre llaves y también para la memoria de `malloc`. */
function bloqueDeDosCosas(bloques: readonly BloqueLeido[]): Marca[] {
  const deLlaves =
    enElDocumento(bloques, BLOQUE_DE_LLAVES).length > 0 ||
    bloques.some((bloque) =>
      bloque.frases.some((frase) => {
        const texto = bloque.original.slice(frase.inicio, frase.fin);
        return BLOQUE.test(texto) && LLAVES.test(texto);
      }),
    );
  if (!deLlaves) return [];
  return enElDocumento(bloques, BLOQUE_DE_MEMORIA).map((encontrado) =>
    marca(
      encontrado,
      'En este texto bloque ya es lo que va entre llaves. A la memoria que da malloc llámala trozo de memoria.',
    ),
  );
}

const NUCLEO_ENTERO =
  /(?<![\p{L}\p{N}])núcleo\s+(?:del?\s+(?:un\s+)?sistema\s+operativo|de\s+(?:linux|windows|freebsd|openbsd|netbsd|xnu|mach|unix|minix))(?![\p{L}\p{N}])/giu;
const NUCLEO_DEL_SISTEMA =
  /(?<![\p{L}\p{N}])(?:modo\s+(?:de\s+)?núcleo|(?:espacio|memoria|pila|hilos?|módulos?|llamadas?|código)\s+(?:de|del|al)\s+núcleo)(?![\p{L}\p{N}])/giu;

/** Lo que va antes en el documento: primero el bloque y luego la posición. */
const antes = (a: Encontrado, b: Encontrado): boolean =>
  a.bloque.indice < b.bloque.indice ||
  (a.bloque.indice === b.bloque.indice && a.tramo.inicio < b.tramo.inicio);

/** El núcleo del sistema operativo usado antes de nombrarlo entero. */
function nucleoSinNombrar(bloques: readonly BloqueLeido[]): Marca[] {
  const [primero] = enElDocumento(bloques, NUCLEO_DEL_SISTEMA);
  if (primero === undefined) return [];
  const [entero] = enElDocumento(bloques, NUCLEO_ENTERO);
  if (entero !== undefined && antes(entero, primero)) return [];
  return [
    marca(primero, 'La primera vez, di núcleo del sistema operativo: núcleo, a secas, es el del procesador.'),
  ];
}

/** Palabras que la primera vez tienen que llevar su complemento para saber de qué se habla. */
const PRIMERA_VEZ: readonly {
  readonly palabra: RegExp;
  readonly complemento: RegExp;
  readonly modismo?: RegExp;
  readonly mensaje: string;
}[] = [
  {
    palabra: /(?<![\p{L}\p{N}])marcos?(?![\p{L}\p{N}])/giu,
    complemento: /^\s+de\s+(?:llamada|página)/iu,
    modismo: /^\s+de\s+(?:la|el|los|las|un|una)\s/iu,
    mensaje: 'La primera vez, di marco de llamada o marco de página.',
  },
  {
    palabra: /(?<![\p{L}\p{N}])segmentación(?![\p{L}\p{N}])/giu,
    complemento: /^\s+(?:del\s+cauce|de\s+(?:la\s+)?memoria|de\s+(?:un\s+)?ELF)/iu,
    mensaje: 'La primera vez, di segmentación del cauce o segmentación de memoria.',
  },
];
const EN_EL = /en\s+el\s+$/iu;

function sinComplemento(bloques: readonly BloqueLeido[]): Marca[] {
  return PRIMERA_VEZ.flatMap(({ palabra, complemento, modismo, mensaje }) => {
    const [primera] = enElDocumento(bloques, palabra).filter(({ bloque, tramo }) => {
      const detras = bloque.voz.slice(tramo.fin);
      return !(modismo?.test(detras) === true && EN_EL.test(bloque.voz.slice(0, tramo.inicio)));
    });
    if (primera === undefined || complemento.test(primera.bloque.voz.slice(primera.tramo.fin))) return [];
    return [marca(primera, mensaje)];
  });
}

const ETIQUETA_AL_EMPEZAR = /^\s*C(?=[.)]\s)/u;
const ETIQUETA_NOMBRADA =
  /(?<=(?:^|[^\p{L}\p{N}])(?:diseño|opción|caso|variante|apartado|respuesta|versión|programa)\s+)C(?![\p{L}\p{N}+#])/giu;
const LENGUAJE_C = /(?<![\p{L}\p{N}])(?:en|de|lenguaje)\s+C(?![\p{L}\p{N}+#])/iu;

/** «C» como nombre de una opción en un texto donde también es el lenguaje. */
function letraDeDosCosas(bloques: readonly BloqueLeido[]): Marca[] {
  if (!bloques.some((bloque) => LENGUAJE_C.test(bloque.voz))) return [];
  const etiquetas = bloques.flatMap((bloque): Encontrado[] => {
    const alEmpezar = ETIQUETA_AL_EMPEZAR.exec(bloque.voz);
    const primera = alEmpezar === null ? [] : [{ inicio: alEmpezar[0].length - 1, fin: alEmpezar[0].length }];
    return [...primera, ...coincidencias(ETIQUETA_NOMBRADA, bloque.voz)].map((tramo) => ({ bloque, tramo }));
  });
  return etiquetas.map((encontrado) =>
    marca(encontrado, 'Aquí C nombra una opción y también el lenguaje. Ponle otro nombre a la opción.'),
  );
}

export const unaPalabraParaDosCosas: Regla = {
  id: 'una-palabra-para-dos-cosas',
  gravedad: 'aviso',
  familia: 'vocabulario',
  detecta:
    'Palabras que el reparto del libro reserva para una cosa usadas para otra: devolver memoria, un montón de cosas, asignación a secas, reservar memoria, el enlace como trabajo del enlazador, bloque para lo que va entre llaves y para la memoria, el núcleo del sistema operativo sin nombrarlo entero, marco y segmentación sin complemento la primera vez, o C como lenguaje y como opción.',
  porQue:
    'Dentro de un capítulo, una palabra quiere decir una sola cosa. Si bloque es lo que va entre llaves, la memoria que da malloc no puede ser otro bloque doce líneas más abajo: el lector cree que habla de lo mismo.',
  arreglo:
    'Usa la palabra que fija el reparto: devolver para return, liberar para free, trozo de memoria si bloque ya es de llaves, enlazar para el enlazador. Si el capítulo trata justo de eso, como uno de asignadores, deja una excepción con el motivo.',
  buscar: (bloques) =>
    [
      ...fueraDelReparto(bloques),
      ...reservarConMmap(bloques),
      ...bloqueDeDosCosas(bloques),
      ...nucleoSinNombrar(bloques),
      ...sinComplemento(bloques),
      ...letraDeDosCosas(bloques),
    ].sort((a, b) => a.bloque.indice - b.bloque.indice || a.inicio - b.inicio),
};

export const PALABRAS_DEL_LIBRO: readonly Regla[] = [unaPalabraParaDosCosas];
