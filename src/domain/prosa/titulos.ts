/**
 * Los títulos de un texto vistos juntos: los que se apoyan en un número y los que se parecen entre sí.
 * Cuentan todos los títulos del documento, también los de las notas, las tablas y los ejercicios.
 */
import { citar } from './buscar.ts';
import { palabras } from './frases.ts';
import type { BloqueLeido, Marca, Regla } from './regla.ts';

const NUMERALES =
  'dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cuarenta|cincuenta|cien|mil';
const CANTIDADES = `un|una|${NUMERALES}|muchos|muchas|pocos|pocas|varios|varias|ningún|ninguna|\\d+`;
/** «Dos archivos, un objeto»: el titular inglés con dos cantidades. */
const MOLDE_INGLES = new RegExp(`^(?:${CANTIDADES})\\s+[^,]+,\\s+(?:${CANTIDADES})\\s+\\p{L}`, 'iu');
const N_MANERAS = new RegExp(
  `^(?:${NUMERALES}|\\d+)\\s+(?:maneras|formas|modos|razones|claves|pasos|trucos|cosas|ideas|motivos)\\s+de(?![\\p{L}\\p{N}])`,
  'iu',
);
/** Un numeral o una cifra que no sea un año. */
const CON_NUMERO = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:${NUMERALES}|(?!(?:1\\d|20)\\d{2}(?!\\d))\\d+)(?![\\p{L}\\p{N}])`,
  'iu',
);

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
    'Títulos con el molde inglés «N cosas, M cosas» («Dos archivos, un objeto») o la fórmula «N maneras de», y más de un título de cada cinco apoyado en un número.',
  porQue:
    'El número promete una lista y no dice qué se aprende. Repetido, todos los títulos suenan igual y el índice deja de orientar.',
  arreglo:
    'Di lo que se aprende en ese apartado: «El enlace decide si un nombre se comparte entre archivos» en vez de «Dos archivos, un objeto».',
  buscar: (bloques) => {
    const titulos = titulosDe(bloques);
    const conNumero = titulos.filter((bloque) => {
      const texto = bloque.voz.trim();
      return MOLDE_INGLES.test(texto) || N_MANERAS.test(texto) || CON_NUMERO.test(texto);
    });
    const demasiados = conNumero.length >= 2 && conNumero.length * 5 > titulos.length;
    return conNumero.flatMap((bloque): Marca[] => {
      const texto = bloque.voz.trim();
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
          mensaje: `«${cita}» se apoya en un número, como ${String(conNumero.length)} de los ${String(titulos.length)} títulos de este texto. Con más de uno de cada cinco, se nota el molde.`,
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
/** Los apartados que todos los capítulos tienen: su título se repite a propósito. */
const FIJOS: ReadonlySet<string> = new Set([
  'ejercicios',
  'resumen',
  'soluciones',
  'referencias',
  'fuentes',
  'bibliografía',
  'para saber más',
]);
const VACIAS: ReadonlySet<string> = new Set(
  'el la lo los las un una unos unas de del a al en con por para sin sobre entre y e o u ni que qué se su sus mi tu le les me te nos no es son ser más muy como cómo'.split(
    ' ',
  ),
);

/** Las palabras del título en minúsculas, sin los signos de apertura ni la «y» del principio. */
function palabrasDelTitulo(bloque: BloqueLeido): string[] {
  const todas = palabras(bloque.voz).map(({ inicio, fin }) => bloque.voz.slice(inicio, fin).toLowerCase());
  return todas[0] === 'y' ? todas.slice(1) : todas;
}

function hechura(lista: readonly string[]): string | null {
  const texto = lista.join(' ');
  return HECHURAS.find((comienzo) => texto === comienzo || texto.startsWith(`${comienzo} `)) ?? null;
}

/** Las parejas de palabras seguidas que dicen algo: «falso amigo», «puntero colgante». */
function parejas(lista: readonly string[]): string[] {
  const llenas = (palabra: string | undefined): palabra is string =>
    palabra !== undefined && palabra.length >= 3 && !VACIAS.has(palabra);
  return lista.flatMap((palabra, indice) => {
    const siguiente = lista[indice + 1];
    return llenas(palabra) && llenas(siguiente) ? [`${palabra} ${siguiente}`] : [];
  });
}

export const titulosConLaMismaHechura: Regla = {
  id: 'titulos-con-la-misma-hechura',
  gravedad: 'aviso',
  familia: 'tipografia',
  detecta:
    'Dos títulos del mismo texto que empiezan igual («Cuando…» y «Cuando…») o que repiten la misma idea («Un falso amigo de 1967» y «El falso amigo de Rust»).',
  porQue:
    'Cada título tiene que distinguirse de los demás en el índice. Dos con la misma hechura parecen el mismo apartado dos veces.',
  arreglo:
    'Cambia el segundo para que diga lo que se aprende allí: «Un nombre de dentro oculta al de fuera» en vez de otro «Cuando…». Los apartados fijos, como «Ejercicios», no cuentan.',
  buscar: (bloques) => {
    const vistos: {
      readonly bloque: BloqueLeido;
      readonly hechura: string | null;
      readonly parejas: string[];
    }[] = [];
    const marcas: Marca[] = [];
    for (const bloque of titulosDe(bloques)) {
      const lista = palabrasDelTitulo(bloque);
      if (FIJOS.has(lista.join(' '))) continue;
      const este = { bloque, hechura: hechura(lista), parejas: parejas(lista) };
      const tramo = entero(bloque);
      const cita = citar(bloque, tramo);
      const igual = vistos.find((visto) => este.hechura !== null && visto.hechura === este.hechura);
      const repetida = este.parejas.find((pareja) => vistos.some((visto) => visto.parejas.includes(pareja)));
      const conLaPareja = vistos.find((visto) => repetida !== undefined && visto.parejas.includes(repetida));
      if (igual !== undefined) {
        marcas.push({
          bloque,
          ...tramo,
          mensaje: `«${cita}» tiene la misma hechura que «${citar(igual.bloque, entero(igual.bloque))}».`,
        });
      } else if (repetida !== undefined && conLaPareja !== undefined) {
        marcas.push({
          bloque,
          ...tramo,
          mensaje: `«${cita}» repite «${repetida}», como «${citar(conLaPareja.bloque, entero(conLaPareja.bloque))}».`,
        });
      }
      vistos.push(este);
    }
    return marcas;
  },
};

export const TITULOS: readonly Regla[] = [titularConNumero, titulosConLaMismaHechura];
