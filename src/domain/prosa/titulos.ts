/**
 * Los títulos de un texto vistos juntos: los que se apoyan en un número y los que se parecen entre sí.
 * Cuentan todos los títulos del documento, también los de las notas, las tablas y los ejercicios. En un
 * archivo de datos no se comparan: los pasos de un ejemplo o las escenas de un laboratorio no son un índice.
 */
import { citar, seLeeDeCorrido } from './buscar.ts';
import { palabras } from './frases.ts';
import type { BloqueLeido, Marca, Regla } from './regla.ts';

const NUMERALES =
  'dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|cien|mil';
const CANTIDADES = `un|una|${NUMERALES}|muchos|muchas|pocos|pocas|varios|varias|ningún|ninguna|\\d+`;
/** Lo que sigue a «una» cuando reparte o enumera: «Dos raíces, una para cada mitad», «…, una detrás de otra». */
const REPARTE = 'para|por|de|del|en|con|sin|a|al|detrás|tras|encima|dentro|junto|sobre|entre';
/** «Dos archivos, un objeto»: el titular inglés con dos cantidades. Con una «o» o una «y» es una lista. */
const MOLDE_INGLES = new RegExp(
  `^(?:${CANTIDADES})\\s+[^,]+,\\s+(?:${CANTIDADES})\\s+(?!(?:${REPARTE})\\s)(?:(?!(?:o|u|y|e)\\s)\\p{L}+\\s*)+$`,
  'iu',
);
const N_MANERAS = new RegExp(
  `^(?:${NUMERALES}|\\d+)\\s+(?:maneras|formas|modos|razones|claves|pasos|trucos|cosas|ideas|motivos)\\s+de(?![\\p{L}\\p{N}])`,
  'iu',
);
/**
 * El título que empieza contando: «Dos contadores», «Las tres casillas malas». Un número más adentro suele
 * ser un dato, y el título ya dice lo que se aprende: «De ocho vías en adelante se gana poco».
 */
const EMPIEZA_CONTANDO = new RegExp(
  `^[¿¡«]?(?:(?:los|las|estos|estas|sus|otros|otras)\\s+)?(?:${NUMERALES}|(?!(?:1\\d|20)\\d{2}(?!\\d))\\d+)(?![\\p{L}\\p{N}])`,
  'iu',
);

/** «1. El lector», «3.1. El oído»: dice en qué orden va el apartado, no cuántas cosas trae. */
const NUMERO_DE_ORDEN = /^\d+(?:\.\d+)*[.)]\s+/u;
const sinOrden = (bloque: BloqueLeido): string => bloque.voz.trim().replace(NUMERO_DE_ORDEN, '');

const titulosDe = (bloques: readonly BloqueLeido[]): BloqueLeido[] =>
  bloques.filter((bloque) => bloque.bloque.clase === 'titulo' && bloque.voz.trim() !== '');

/** El título entero, sin los blancos de los lados. */
function entero(bloque: BloqueLeido): { readonly inicio: number; readonly fin: number } {
  const inicio = bloque.voz.length - bloque.voz.trimStart().length;
  return { inicio, fin: bloque.voz.trimEnd().length };
}

export const titularConNumero: Regla = {
  id: 'titular-con-numero',
  gravedad: 'aviso',
  familia: 'tipografia',
  detecta:
    'Títulos con el molde inglés «N cosas, M cosas» («Dos archivos, un objeto») o la fórmula «N maneras de», y más de un título de cada cinco que empieza contando («Las tres casillas»).',
  porQue:
    'El número promete una lista y no dice qué se aprende. Repetido, todos los títulos suenan igual y el índice deja de orientar.',
  arreglo:
    'Di lo que se aprende en ese apartado: «El enlace decide si un nombre se comparte entre archivos» en vez de «Dos archivos, un objeto».',
  buscar: (bloques) => {
    const titulos = titulosDe(bloques);
    const conNumero = titulos.filter((bloque) => {
      const texto = sinOrden(bloque);
      return MOLDE_INGLES.test(texto) || N_MANERAS.test(texto) || EMPIEZA_CONTANDO.test(texto);
    });
    const demasiados =
      seLeeDeCorrido(bloques) && conNumero.length >= 2 && conNumero.length * 5 > titulos.length;
    return conNumero.flatMap((bloque): Marca[] => {
      const texto = sinOrden(bloque);
      const tramo = entero(bloque);
      const cita = citar(bloque, tramo);
      if (MOLDE_INGLES.test(texto)) {
        return [
          { bloque, ...tramo, mensaje: `«${cita}» sigue el molde de titular inglés «N cosas, M cosas».` },
        ];
      }
      if (N_MANERAS.test(texto))
        return [{ bloque, ...tramo, mensaje: `«${cita}» usa la fórmula «N maneras de».` }];
      if (!demasiados) return [];
      return [
        {
          bloque,
          ...tramo,
          mensaje: `«${cita}» empieza contando, como ${String(conNumero.length)} de los ${String(titulos.length)} títulos de este texto. Con más de uno de cada cinco, se nota el molde.`,
        },
      ];
    });
  },
};

/** Las palabras con las que empieza una hechura de título: «Cuando…», «Lo que…», «Por qué…». */
const HECHURAS = [
  'lo que',
  'por qué',
  'para qué',
  'a qué',
  'de qué',
  'en qué',
  'más allá',
  'cuando',
  'sobre',
  'cómo',
  'qué',
  'cuál',
  'cuáles',
  'cuánto',
  'cuánta',
  'cuántos',
  'cuántas',
  'dónde',
  'quién',
  'quiénes',
  'si',
  'entre',
  'sin',
  'con',
  'desde',
  'hasta',
  'contra',
  'según',
  'hacia',
  'bajo',
  'tras',
  'de',
  'del',
  'en',
  'para',
  'por',
];
/** Las palabras del título en minúsculas, sin los signos de apertura ni la «y» del principio. */
function palabrasDelTitulo(bloque: BloqueLeido): string[] {
  const todas = palabras(bloque.voz).map(({ inicio, fin }) => bloque.voz.slice(inicio, fin).toLowerCase());
  return todas[0] === 'y' ? todas.slice(1) : todas;
}

function hechura(bloque: BloqueLeido): string | null {
  const texto = `${palabrasDelTitulo(bloque).join(' ')} `;
  return HECHURAS.find((comienzo) => texto.startsWith(`${comienzo} `)) ?? null;
}

const MINIMO_DE_IGUALES = 3;

export const titulosConLaMismaHechura: Regla = {
  id: 'titulos-con-la-misma-hechura',
  gravedad: 'aviso',
  familia: 'tipografia',
  detecta:
    'Tres o más títulos del mismo texto que empiezan igual («Cuando…», «Cuando…», «Cuando…»), si pasan de uno de cada cinco. Repetir el nombre de lo que se cuenta («La memoria caché de nivel 1», «…de nivel 2») no es un defecto.',
  porQue:
    'Cada título tiene que distinguirse de los demás en el índice. Si todos salen del mismo molde, el lector no encuentra el apartado que buscaba.',
  arreglo:
    'Cambia alguno para que diga lo que se aprende allí: «Un nombre de dentro oculta al de fuera» en vez de otro «Cuando…».',
  buscar: (bloques) => {
    if (!seLeeDeCorrido(bloques)) return [];
    const titulos = titulosDe(bloques);
    const porHechura = new Map<string, BloqueLeido[]>();
    for (const bloque of titulos) {
      const comienzo = hechura(bloque);
      if (comienzo !== null) porHechura.set(comienzo, [...(porHechura.get(comienzo) ?? []), bloque]);
    }
    return [...porHechura.values()].flatMap((iguales): Marca[] => {
      const [primero, ...siguientes] = iguales;
      const pocos = iguales.length < MINIMO_DE_IGUALES || iguales.length * 5 <= titulos.length;
      if (primero === undefined || pocos) return [];
      return siguientes.map((bloque) => ({
        bloque,
        ...entero(bloque),
        mensaje: `«${citar(bloque, entero(bloque))}» empieza como «${citar(primero, entero(primero))}», y ya son ${String(iguales.length)} de los ${String(titulos.length)} títulos de este texto.`,
      }));
    });
  },
};

export const TITULOS: readonly Regla[] = [titularConNumero, titulosConLaMismaHechura];
