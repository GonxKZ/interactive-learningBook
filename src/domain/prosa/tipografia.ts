/**
 * La tipografía de la página: rayas, emojis, comillas, negritas, titulares, listas y tablas. Casi todo
 * son errores porque la norma del libro es tajante y no hay uso legítimo que se confunda con ellos.
 */
import { citar, coincidencias, reglaPorBloque, TEXTO_CORRIDO } from './buscar.ts';
import type { ClaseDeBloque } from './documento.ts';
import { palabras } from './frases.ts';
import { citas, tapar, type Tramo } from './lectura.ts';
import type { BloqueLeido, Marca, Regla } from './regla.ts';
import { dentroDeAlguno } from './terminos.ts';

/** Una raya sola, o un inciso entre dos rayas de la misma frase. */
const RAYA = /[—―](?:[^—―\n.?!]{0,200}[—―])?/gu;
const GUION_CORTO_SUELTO = /(?<=\s)–(?=\s)/gu;
const GUIONES_DOBLES = /(?<!-)-{2,3}(?!-)/gu;
const SOLO_UNA_RAYA = /^\s*[—―–-]\s*$/u;

export const guionLargo: Regla = reglaPorBloque(
  {
    id: 'guion-largo',
    gravedad: 'error',
    familia: 'tipografia',
    detecta:
      'Rayas (—) y lo que hace sus veces: un guion corto entre espacios o dos o tres guiones seguidos, que se publican tal cual.',
    porQue:
      'En este libro no se usan: los textos automáticos las ponen en cada párrafo para meter incisos, y el lector ya las asocia a eso.',
    arreglo:
      'Para un inciso hay comas, paréntesis o dos frases. Si es un intervalo, «1990-2000». Una celda vacía de una tabla puede llevar una raya sola.',
  },
  (bloque) => {
    if (bloque.bloque.clase === 'celda' && SOLO_UNA_RAYA.test(bloque.voz)) return [];
    return [GUION_CORTO_SUELTO, RAYA, GUIONES_DOBLES]
      .flatMap((patron) => coincidencias(patron, bloque.voz))
      .map((tramo) => {
        const cita = citar(bloque, tramo);
        return {
          ...tramo,
          mensaje: cita.startsWith('-')
            ? `«${cita}» se publica tal cual, ${cita.length === 2 ? 'dos' : 'tres'} guiones. Si hace de raya, usa comas, paréntesis o dos frases; si es código, ponlo entre acentos graves.`
            : `«${cita}»: en el libro no hay rayas. Usa comas, paréntesis o dos frases.`,
        };
      });
  },
);

/** Un emoji, con sus variantes de color, sus uniones y sus selectores. */
const EMOJI =
  /(?:\p{Regional_Indicator}{2}|[#*0-9]️?⃣|\p{Extended_Pictographic}|\p{Emoji_Presentation})(?:️|\p{Emoji_Modifier}|‍(?:\p{Extended_Pictographic}|\p{Emoji_Presentation})️?)*/gu;
/** Símbolos que Unicode cuenta como emoji pero que en un texto técnico son tipografía corriente. */
const SIMBOLOS_DE_TEXTO = /^[©®™‼⁉←-⇿⤀-⥿⬀-⯿]$/u;
const PRESENTACION_DE_EMOJI = /\p{Emoji_Presentation}|️/u;

export const emoji: Regla = reglaPorBloque(
  {
    id: 'emoji',
    gravedad: 'error',
    familia: 'tipografia',
    detecta: 'Emojis en el texto. Las flechas, «✓», «✗», «©» y «™» no cuentan.',
    porQue:
      'Un libro de teoría no los usa. Son marca de los textos de redes y de los que escribe una máquina.',
    arreglo:
      'Quítalo. Si hacía de advertencia, di qué puede salir mal; si era un adorno, no hace falta nada.',
  },
  (bloque) =>
    coincidencias(EMOJI, bloque.voz)
      .filter(({ inicio, fin }) => {
        const encontrado = bloque.voz.slice(inicio, fin);
        return PRESENTACION_DE_EMOJI.test(encontrado) || !SIMBOLOS_DE_TEXTO.test(encontrado);
      })
      .map((tramo) => ({ ...tramo, mensaje: `«${citar(bloque, tramo)}»: el libro no lleva emojis.` })),
);

const COMILLAS_RECTAS = /"[^"\n]*"|"/gu;
const APERTURAS_AJENAS = new Set(['“', '‘', "'"]);

export const comillas: Regla = reglaPorBloque(
  {
    id: 'comillas',
    gravedad: 'error',
    familia: 'tipografia',
    detecta:
      'Comillas rectas ("así" o \'así\') y comillas inglesas (“así”) que no van dentro de unas españolas.',
    porQue:
      'El libro usa las españolas, «así», y dentro de ellas las inglesas. Mezclarlas se nota en la página.',
    arreglo: 'Cambia las de fuera por «» y, si hay unas dentro, por “”.',
  },
  (bloque) => {
    const rectas = coincidencias(COMILLAS_RECTAS, bloque.texto).map((tramo) => ({
      ...tramo,
      mensaje: `«${citar(bloque, tramo)}»: comillas rectas. En el libro van las españolas («») y, dentro, las inglesas.`,
    }));
    const inglesas = citas(bloque.texto)
      .filter(({ inicio }) => APERTURAS_AJENAS.has(bloque.texto.charAt(inicio)))
      .map((tramo) => ({
        ...tramo,
        mensaje: `«${citar(bloque, tramo)}»: por fuera van las comillas españolas («»), no las inglesas.`,
      }));
    return [...rectas, ...inglesas];
  },
);

/** A partir de cuántas negritas en un bloque ya no destaca ninguna. */
const NEGRITAS_DE_MAS = 3;
/** A partir de cuántas palabras una negrita es una frase entera y no un término. */
const PALABRAS_DE_UNA_FRASE = 5;

export const negritaEnExceso: Regla = reglaPorBloque(
  {
    id: 'negrita-en-exceso',
    gravedad: 'aviso',
    familia: 'tipografia',
    detecta: 'Tres o más negritas en un mismo párrafo, o una frase entera en negrita. Las tablas no cuentan.',
    porQue:
      'La negrita sirve para el término que se está definiendo o para una advertencia de verdad. Si hay muchas, el ojo salta de una a otra y no lee el párrafo.',
    arreglo:
      'Deja en negrita solo el término que se define aquí. Lo demás va en redonda; si algo importa, que lo diga la frase.',
  },
  (bloque) => {
    const largas = bloque.negritas
      .filter(({ inicio, fin }) => palabras(bloque.texto.slice(inicio, fin)).length >= PALABRAS_DE_UNA_FRASE)
      .map((tramo) => ({
        ...tramo,
        mensaje: 'Una frase entera en negrita: la negrita es para el término que se define.',
      }));
    const [primera] = bloque.negritas;
    const ultima = bloque.negritas.at(-1);
    if (primera === undefined || ultima === undefined || bloque.negritas.length < NEGRITAS_DE_MAS)
      return largas;
    return [
      ...largas,
      {
        inicio: primera.inicio,
        fin: ultima.fin,
        mensaje: `Hay ${bloque.negritas.length} negritas en el mismo párrafo: así ya no destaca ninguna.`,
      },
    ];
  },
  ['parrafo', 'elemento', 'dato'],
);

const FUNCIONALES = new Set(
  'a al ante bajo con contra de del desde e el en entre hacia hasta la las lo los mediante ni o para por que se según sin sobre su sus tras u un una unas unos y'.split(
    ' ',
  ),
);
const MAYUSCULA = /^\p{Lu}/u;
const PUNTUACION_QUE_REINICIA = /[:.¿¡«"“(—–-]/u;
/** Proporción de palabras con mayúscula a partir de la cual el título está escrito «A La Inglesa». */
const PROPORCION_DE_MAYUSCULAS = 0.75;

/** Si un titular pone mayúscula a cada palabra, como los títulos en inglés. */
function enMayusculas(texto: string): boolean {
  const lista = palabras(texto).map(({ inicio, fin }) => ({
    inicio,
    fin,
    palabra: texto.slice(inicio, fin),
  }));
  const resto = lista.slice(1);
  const funcionalEnMayuscula = resto.some(({ palabra, inicio }, indice) => {
    const anterior = lista[indice];
    return (
      anterior !== undefined &&
      FUNCIONALES.has(palabra.toLowerCase()) &&
      MAYUSCULA.test(palabra) &&
      MAYUSCULA.test(anterior.palabra) &&
      // Una letra sola puede ser un nombre: «Una O exclusiva», «La Y lógica». En «Unix Y Linux» no lo es.
      (palabra.length > 1 || MAYUSCULA.test(lista[indice + 2]?.palabra ?? '')) &&
      !PUNTUACION_QUE_REINICIA.test(texto.slice(anterior.fin, inicio))
    );
  });
  const plenas = resto
    .map(({ palabra }) => palabra)
    .filter(
      (palabra) =>
        palabra.length > 1 &&
        !FUNCIONALES.has(palabra.toLowerCase()) &&
        palabra !== palabra.toUpperCase() &&
        !/\p{N}/u.test(palabra),
    );
  const conMayuscula = plenas.filter((palabra) => MAYUSCULA.test(palabra)).length;
  return (
    funcionalEnMayuscula || (plenas.length >= 3 && conMayuscula >= PROPORCION_DE_MAYUSCULAS * plenas.length)
  );
}

/** El titular entero, sin los blancos de los extremos. */
function todoElTitular(bloque: BloqueLeido): Tramo {
  const inicio = bloque.original.search(/\S/u);
  return { inicio: Math.max(inicio, 0), fin: bloque.original.trimEnd().length };
}

export const tituloEnMayusculas: Regla = reglaPorBloque(
  {
    id: 'titulo-en-mayusculas',
    gravedad: 'error',
    familia: 'tipografia',
    detecta: 'Titulares con mayúscula en cada palabra: «Cómo Funciona la Memoria Virtual».',
    porQue:
      'En español los títulos llevan mayúscula solo al principio y en los nombres propios. Lo otro es costumbre del inglés.',
    arreglo: 'Escríbelo como una frase: «Cómo funciona la memoria virtual».',
  },
  (bloque) => {
    // El nombre inglés de algo se presenta en cursiva y lleva las mayúsculas que tenga.
    if (!enMayusculas(tapar(bloque.texto, bloque.cursivas))) return [];
    const tramo = todoElTitular(bloque);
    return [
      { ...tramo, mensaje: `«${citar(bloque, tramo)}» lleva mayúscula en cada palabra, como en inglés.` },
    ];
  },
  ['titulo'],
);

const TITULOS_DE_PLANTILLA = new Set([
  'introducción',
  'conclusión',
  'conclusiones',
  'conclusiones finales',
  'resumen',
  'en resumen',
  'recapitulación',
  'a modo de resumen',
  'a modo de conclusión',
  'para terminar',
  'ventajas e inconvenientes',
  'ventajas y desventajas',
  'ventajas y limitaciones',
  'pros y contras',
  'retos y perspectivas',
  'retos y oportunidades',
  'desafíos y oportunidades',
  'desafíos y perspectivas',
  'perspectivas de futuro',
  'el futuro',
  'mirando al futuro',
  'mirando hacia el futuro',
  'reflexiones finales',
  'consideraciones finales',
  'notas finales',
  'palabras finales',
  'conceptos clave',
  'puntos clave',
  'ideas clave',
  'lecciones aprendidas',
  'lo que hemos aprendido',
]);
const COMIENZOS_DE_PLANTILLA =
  /^(?:explorando|descubriendo|entendiendo|comprendiendo|desmitificando|desentrañando|dominando|sumergiéndonos|adentrándonos|navegando|introducción (?:a|al)|fundamentos (?:de|del)|más allá (?:de|del)|el arte de|el poder de|la magia de|todo lo que (?:necesitas|debes|hay que) saber|una mirada (?:a|al)|un viaje (?:por|a|al|hacia)|un recorrido por|guía (?:completa|definitiva|práctica)|por qué (?:importa|es importante))(?![\p{L}\p{N}])/u;
const COLETILLA_DE_PLANTILLA =
  /:\s*(?:la|el)\s+(?:clave|secreto|corazón|motor|pilar|base)\s+(?:de|del)(?![\p{L}\p{N}])/u;

export const tituloDePlantilla: Regla = reglaPorBloque(
  {
    id: 'titulo-de-plantilla',
    gravedad: 'error',
    familia: 'tipografia',
    detecta:
      'Titulares que valdrían para cualquier capítulo: «Introducción», «Ventajas e inconvenientes», «Explorando…», «Más allá de…».',
    porQue:
      'No dicen qué se aprende ahí. Son el esqueleto de un texto hecho en serie, y el lector se salta lo que viene detrás.',
    arreglo: 'Escribe como título lo que el apartado enseña, en una frase: «Por qué el montón se fragmenta».',
  },
  (bloque) => {
    const normalizado = bloque.texto
      .trim()
      .replace(/[.:?!]+$/u, '')
      .replace(/\s+/gu, ' ')
      .toLowerCase();
    if (
      !TITULOS_DE_PLANTILLA.has(normalizado) &&
      !COMIENZOS_DE_PLANTILLA.test(normalizado) &&
      !COLETILLA_DE_PLANTILLA.test(normalizado)
    ) {
      return [];
    }
    const tramo = todoElTitular(bloque);
    return [
      {
        ...tramo,
        mensaje: `«${citar(bloque, tramo)}» valdría para cualquier capítulo: di qué se aprende aquí.`,
      },
    ];
  },
  ['titulo'],
);

/** El título en negrita con el que empieza un punto de una lista, con su puntuación; nulo si no tiene. */
function tituloDelPunto(bloque: BloqueLeido): Tramo | null {
  const [primera] = bloque.negritas;
  if (primera === undefined || bloque.original.slice(0, primera.inicio).trim() !== '') return null;
  const dentro = bloque.original.slice(primera.inicio, primera.fin).trimEnd();
  const despues = /^\s*[:.]/u.exec(bloque.original.slice(primera.fin));
  const fin = /[:.]$/u.test(dentro)
    ? primera.inicio + dentro.length
    : despues === null
      ? null
      : primera.fin + despues[0].length;
  if (fin === null || bloque.original.slice(fin).trim() === '') return null;
  return { inicio: primera.inicio, fin };
}

/** Los bloques de una clase agrupados por su grupo, en orden. Los que no tienen grupo no cuentan. */
function porGrupo(bloques: readonly BloqueLeido[], clase: ClaseDeBloque): BloqueLeido[][] {
  const grupos = new Map<number, BloqueLeido[]>();
  for (const bloque of bloques) {
    const { grupo } = bloque.bloque;
    if (bloque.bloque.clase !== clase || grupo === undefined) continue;
    grupos.set(grupo, [...(grupos.get(grupo) ?? []), bloque]);
  }
  return [...grupos.values()];
}

export const listaConTitulos: Regla = {
  id: 'lista-con-titulos',
  gravedad: 'aviso',
  familia: 'tipografia',
  detecta: 'Listas cuyos puntos empiezan con un título en negrita y dos puntos: «**Externo**: …».',
  porQue:
    'Es la forma de una presentación, no de un libro: trocea un razonamiento en fichas y obliga al lector a reconstruir lo que las une. Si son cosas sueltas, como tres clases de enlace, la lista vale.',
  arreglo:
    'Si es un razonamiento, cuéntalo en un párrafo con sus «porque» y sus «así que». Si de verdad son cosas sueltas, déjala.',
  buscar: (bloques) =>
    porGrupo(bloques, 'elemento').flatMap((puntos): Marca[] => {
      const conTitulo = puntos.flatMap((bloque) => {
        const tramo = tituloDelPunto(bloque);
        return tramo === null ? [] : [{ bloque, ...tramo }];
      });
      const [primero] = conTitulo;
      if (primero === undefined || conTitulo.length < 2) return [];
      return [
        {
          ...primero,
          mensaje: `${conTitulo.length} puntos de esta lista empiezan con un título en negrita.`,
        },
      ];
    }),
};

export const saltoDeNivel: Regla = {
  id: 'salto-de-nivel',
  gravedad: 'error',
  familia: 'tipografia',
  detecta:
    'Titulares que se saltan un nivel (de un «##» a un «####») o que usan el nivel del título de la página.',
  porQue:
    'El índice de la página y los lectores de pantalla se guían por esos niveles. Un salto deja un apartado colgando de nada.',
  arreglo:
    'Baja de uno en uno: después de «##» viene «###». En un capítulo el primer titular es «##», porque el título lo pone la página.',
  buscar: (bloques, contexto) => {
    const marcas: Marca[] = [];
    let anterior = contexto.nivelDePartida;
    for (const bloque of bloques) {
      const { nivel } = bloque.bloque;
      if (bloque.bloque.clase !== 'titulo' || nivel === undefined) continue;
      const tramo = todoElTitular(bloque);
      if (nivel <= contexto.nivelDePartida) {
        marcas.push({
          bloque,
          ...tramo,
          mensaje: `El nivel ${nivel} es el del título de la página: aquí el primero es el ${contexto.nivelDePartida + 1}.`,
        });
      } else if (nivel > anterior + 1) {
        marcas.push({
          bloque,
          ...tramo,
          mensaje: `Pasa del nivel ${anterior} al ${nivel}: falta uno de nivel ${anterior + 1} en medio.`,
        });
      }
      anterior = nivel;
    }
    return marcas;
  },
};

/** Una página de libro: la norma pide un punto y coma por página como mucho. */
const PALABRAS_POR_PAGINA = 300;

/** Cuánto hay desde el punto y coma anterior, dicho como se diría: «una palabra», no «1 palabras». */
function distanciaAlAnterior(palabras: number): string {
  if (palabras === 0) return 'Otro punto y coma pegado al anterior, sin ninguna palabra en medio.';
  const cuantas = palabras === 1 ? 'una palabra' : `${palabras} palabras`;
  return `Otro punto y coma: el anterior está ${cuantas} más arriba.`;
}

/** Los puntos y coma que separan una enumeración cuyos puntos ya llevan comas: «CA, aritmética; CC, control; …». */
function enumera(bloque: BloqueLeido, posicion: number): boolean {
  const signo = { inicio: posicion, fin: posicion + 1 };
  return bloque.frases
    .filter((frase) => dentroDeAlguno(signo, [frase]))
    .some(({ inicio, fin }) => {
      // El primero de la frase no se calla: se mide desde el de la frase anterior.
      const hayOtroDelante = bloque.voz.slice(inicio, posicion).includes(';');
      return hayOtroDelante && bloque.voz.slice(inicio, fin).includes(',');
    });
}

export const puntoYComa: Regla = {
  id: 'punto-y-coma',
  gravedad: 'aviso',
  familia: 'tipografia',
  detecta:
    'Un punto y coma a menos de trescientas palabras (una página) del anterior. En los datos, dentro del mismo campo. Los de una enumeración cuyos puntos ya llevan comas cuentan como uno.',
  porQue:
    'Uno por página ya es bastante. En serie, el punto y coma da a la prosa un tono de informe y suele esconder dos frases que piden un punto o un «porque».',
  arreglo:
    'Cámbialo por un punto, o por la conjunción que dice cómo se relacionan las dos partes: «porque», «así que», «pero».',
  buscar: (bloques) => {
    const marcas: Marca[] = [];
    let palabrasAntes = 0;
    let anterior: number | null = null;
    for (const bloque of bloques) {
      if (!TEXTO_CORRIDO.includes(bloque.bloque.clase)) continue;
      // Cada campo de un archivo de datos se lee en su sitio (una ficha, un paso, una nota), no detrás
      // del campo anterior del archivo: la página empieza y acaba con él.
      const campoSuelto = bloque.bloque.clase === 'dato';
      if (campoSuelto) anterior = null;
      const comienzos = palabras(bloque.voz).map(({ inicio }) => inicio);
      for (const { inicio } of coincidencias(/;/gu, bloque.voz)) {
        const posicion = palabrasAntes + comienzos.filter((comienzo) => comienzo < inicio).length;
        const cerca = anterior !== null && posicion - anterior < PALABRAS_POR_PAGINA;
        if (anterior !== null && cerca && !enumera(bloque, inicio)) {
          marcas.push({
            bloque,
            inicio,
            fin: inicio + 1,
            mensaje: distanciaAlAnterior(posicion - anterior),
          });
        }
        anterior = posicion;
      }
      palabrasAntes += comienzos.length;
      if (campoSuelto) anterior = null;
    }
    return marcas;
  },
};

export const lineaDeSeparacion: Regla = reglaPorBloque(
  {
    id: 'linea-de-separacion',
    gravedad: 'error',
    familia: 'tipografia',
    detecta: 'Líneas horizontales de separación («---» en una línea sola).',
    porQue:
      'Los apartados ya se separan con sus titulares. Una raya en medio corta la lectura sin decir por qué.',
    arreglo: 'Quítala. Si ahí empieza otra cosa, ponle un titular que diga cuál.',
  },
  () => [{ inicio: 0, fin: 0, mensaje: 'Una línea de separación: si empieza otra cosa, ponle un titular.' }],
  ['separador'],
);

/** Una tabla con estas celdas o menos (dos de cabecera y dos datos) no necesita ser tabla. */
const CELDAS_DE_DOS_DATOS = 4;

export const tablaParaDosDatos: Regla = {
  id: 'tabla-para-dos-datos',
  gravedad: 'aviso',
  familia: 'tipografia',
  detecta: 'Tablas de cuatro celdas o menos.',
  porQue:
    'Una tabla pide al lector que cambie de modo de lectura. Para dos datos no compensa: se leen antes en una frase.',
  arreglo: 'Cuéntalo en una frase. La tabla merece la pena cuando hay filas y columnas que comparar.',
  buscar: (bloques) =>
    porGrupo(bloques, 'celda').flatMap((celdas): Marca[] => {
      const [primera] = celdas;
      if (primera === undefined || celdas.length > CELDAS_DE_DOS_DATOS) return [];
      return [
        {
          bloque: primera,
          ...todoElTitular(primera),
          mensaje: `Una tabla de ${celdas.length} celdas: dos datos se cuentan en una frase.`,
        },
      ];
    }),
};

export const TIPOGRAFIA: readonly Regla[] = [
  guionLargo,
  emoji,
  comillas,
  negritaEnExceso,
  tituloEnMayusculas,
  tituloDePlantilla,
  listaConTitulos,
  saltoDeNivel,
  puntoYComa,
  lineaDeSeparacion,
  tablaParaDosDatos,
];
