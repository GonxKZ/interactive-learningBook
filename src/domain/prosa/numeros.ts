/**
 * Los números, como manda la Ortografía de la RAE: cuatro cifras sin nada en medio (1840), cinco o más en
 * grupos de tres con un espacio fino que no se parte entre dos líneas (16 384) y decimales con coma (2,5).
 *
 * Un punto entre cifras también puede ser una versión, un apartado o el nombre de una asignatura. Por eso
 * un decimal con punto solo se señala si detrás va una unidad, y las cinco cifras seguidas, si se está
 * contando algo: «65536 páginas» sí, «el 80386» no.
 */
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { citar, coincidencias, reglaPorBloque } from './buscar.ts';
import type { Hallado } from './buscar.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido } from './regla.ts';

/** Delante de una cantidad no va una letra, otra cifra ni un signo de una versión, una ruta o un intervalo. */
const ANTES = String.raw`(?<![\p{L}\d.,/:#+-])`;
const UNIDADES = String.raw`(?:[KMGT]i?B|kB|B|[kMGT]?Hz|[mnµp]?s|[mµ]?m|[km]?W|m?V|%|×|veces|millones|bits|bytes|ciclos|segundos|(?:mili|micro|nano)segundos)(?![\p{L}\d])`;

/** Hasta los millones: cuatro grupos de cifras con puntos son una dirección IP. */
const MILLARES_CON_PUNTO = new RegExp(
  String.raw`${ANTES}[1-9]\d{0,2}(?:\.\d{3}){1,2}(?![\p{L}\d]|\.\d)`,
  'gu',
);
/** «1,048,576» son millares a la inglesa. Con un grupo solo, «1,024» también puede ser un decimal. */
const MILLARES_CON_COMA = new RegExp(String.raw`${ANTES}[1-9]\d{0,2}(?:,\d{3}){2,}(?![\p{L}\d]|,\d)`, 'gu');
/** Grupos de tres cifras separados por algún blanco, sea el que toca o no. */
const CON_ESPACIOS = new RegExp(
  String.raw`${ANTES}(?<!\d\s)[1-9]\d{0,2}(?:[ \u00a0\u2009\u202f]\d{3})+(?!\d|\s\d)`,
  'gu',
);
const DECIMAL_CON_PUNTO = new RegExp(String.raw`${ANTES}(?:0|[1-9]\d*)\.\d+(?=\s?${UNIDADES})`, 'gu');
/** Palabras acabadas en ese que no son lo que se cuenta: «el 80386 además tiene…». */
const NO_SE_CUENTAN = String.raw`(?:más|menos|además|después|antes|detrás|entonces|mientras|tras|quizás|las|los|sus|dos|tres|seis)(?!\p{L})`;
const CINCO_SEGUIDAS = new RegExp(
  String.raw`${ANTES}[1-9]\d{4,}(?=\s(?:${UNIDADES}|(?!${NO_SE_CUENTAN})\p{Ll}{2,}s(?!\p{L})))`,
  'gu',
);

const VERSION = /(?:versión|versiones|controlador|driver)\s+$/iu;
/** Las asignaturas del MIT: 6.172, 18.404. */
const ASIGNATURA = /^(?:6|18)\.\d{3}$/u;
const HABLA_DE_CURSOS = /(?<!\p{L})(?:MIT|cursos?|asignaturas?)(?!\p{L})/iu;
/** «Las prácticas de 6.828», «los apuntes del 6.172»: lo de delante ya dice que es un curso. */
const DE_UN_CURSO = /(?<!\p{L})(?:prácticas|apuntes|lecciones)\s+del?\s+$/iu;

/** Las cifras como van en el libro. Con `BigInt`, para no redondear los números muy largos. */
const agrupar = (cifras: string): string => numeroEscrito(BigInt(cifras));

const COMO_SE_ESCRIBE = (cifras: string): string =>
  `se escribe «${agrupar(cifras)}», ${cifras.length <= 4 ? 'sin nada en medio' : 'con espacio fino irrompible'}.`;

/** Si el punto es de una versión o del nombre de una asignatura. */
function esUnNombre(bloque: BloqueLeido, tramo: Tramo): boolean {
  if (VERSION.test(bloque.voz.slice(0, tramo.inicio))) return true;
  if (!ASIGNATURA.test(bloque.voz.slice(tramo.inicio, tramo.fin))) return false;
  if (DE_UN_CURSO.test(bloque.voz.slice(0, tramo.inicio))) return true;
  return bloque.frases.some(
    ({ inicio, fin }) =>
      inicio <= tramo.inicio && tramo.fin <= fin && HABLA_DE_CURSOS.test(bloque.voz.slice(inicio, fin)),
  );
}

function conPuntos(bloque: BloqueLeido): Hallado[] {
  return coincidencias(MILLARES_CON_PUNTO, bloque.voz)
    .filter((tramo) => !esUnNombre(bloque, tramo))
    .map((tramo) => {
      const cita = citar(bloque, tramo);
      return {
        ...tramo,
        mensaje: `«${cita}» lleva un punto en los millares: ${COMO_SE_ESCRIBE(cita.replaceAll('.', ''))}`,
      };
    });
}

function conComas(bloque: BloqueLeido): Hallado[] {
  return coincidencias(MILLARES_CON_COMA, bloque.voz).map((tramo) => {
    const cita = citar(bloque, tramo);
    return {
      ...tramo,
      mensaje: `«${cita}» separa los millares con comas: ${COMO_SE_ESCRIBE(cita.replaceAll(',', ''))}`,
    };
  });
}

function conEspacios(bloque: BloqueLeido): Hallado[] {
  return coincidencias(CON_ESPACIOS, bloque.voz).flatMap((tramo): Hallado[] => {
    const escrito = bloque.voz.slice(tramo.inicio, tramo.fin);
    const cifras = escrito.replace(/\s/gu, '');
    // Un espacio corriente entre una cifra y tres suele separar dos números: «el volumen 3 200 páginas…».
    if (cifras.length === 4 && escrito.includes(' ')) return [];
    if (cifras.length === 4) {
      return [{ ...tramo, mensaje: `«${escrito}» tiene cuatro cifras: ${COMO_SE_ESCRIBE(cifras)}` }];
    }
    if (escrito === agrupar(cifras)) return [];
    return [
      {
        ...tramo,
        mensaje: `«${escrito}» puede partirse entre dos líneas o quedar ancho: ${COMO_SE_ESCRIBE(cifras)}`,
      },
    ];
  });
}

function seguidas(bloque: BloqueLeido): Hallado[] {
  return coincidencias(CINCO_SEGUIDAS, bloque.voz).map((tramo) => {
    const cita = citar(bloque, tramo);
    return { ...tramo, mensaje: `«${cita}» son muchas cifras seguidas: ${COMO_SE_ESCRIBE(cita)}` };
  });
}

function decimales(bloque: BloqueLeido): Hallado[] {
  const millares = coincidencias(MILLARES_CON_PUNTO, bloque.voz);
  return coincidencias(DECIMAL_CON_PUNTO, bloque.voz)
    .filter(({ inicio }) => !millares.some((millar) => millar.inicio === inicio))
    .map((tramo) => {
      const cita = citar(bloque, tramo);
      return {
        ...tramo,
        mensaje: `«${cita}» lleva un punto en los decimales: se escribe «${cita.replace('.', ',')}», con coma.`,
      };
    });
}

export const numeros = reglaPorBloque(
  {
    id: 'numeros',
    gravedad: 'error',
    familia: 'tipografia',
    detecta:
      'Números que no siguen la norma de la RAE: un punto en los millares («1.840»), comas a la inglesa («1,048,576»), cuatro cifras separadas, cinco o más juntas o con un espacio que no es el fino irrompible, y decimales con punto delante de una unidad («2.5 GHz»).',
    porQue:
      'El punto de los millares es el decimal del inglés: en un libro lleno de versiones y medidas, «1.024» puede leerse como mil veinticuatro o como poco más de uno.',
    arreglo:
      'Cuatro cifras van juntas: 1840. Cinco o más, en grupos de tres con el espacio fino irrompible U+202F: 16\u202f384. Los decimales, con coma: 2,5. Lo que imprime un programa va como código y se queda como salió.',
  },
  (bloque) => [
    ...conPuntos(bloque),
    ...conComas(bloque),
    ...conEspacios(bloque),
    ...seguidas(bloque),
    ...decimales(bloque),
  ],
);

export const NUMEROS = [numeros] as const;
