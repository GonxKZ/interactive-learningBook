/**
 * El ritmo del texto entero: si faltan frases largas, y si el razonamiento se va a los dos puntos en vez de
 * a las conjunciones. Las dos reglas cuentan en todo el documento.
 */
import { coincidencias } from './buscar.ts';
import type { ClaseDeBloque } from './documento.ts';
import { expresion } from './expresiones.ts';
import { palabras } from './frases.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Regla } from './regla.ts';

const LARGA = 30;
/** Con menos frases, un par de largas cambian la cuenta por casualidad. */
const MINIMO_DE_FRASES = 60;
/** Una de cada treinta. De dónde salen las dos cifras está en docs/guias/revision-de-estilo.md. */
const UNA_DE_CADA = 30;

/** Las palabras que se leen en cada frase de un párrafo, con las que van en código o entre comillas. */
const largosDe = ({ frases, original }: BloqueLeido): number[] =>
  frases.map(({ inicio, fin }) => palabras(original.slice(inicio, fin)).length);

export const faltanFrasesLargas: Regla = {
  id: 'faltan-frases-largas',
  gravedad: 'aviso',
  familia: 'ritmo',
  detecta:
    'Un texto de sesenta frases o más en el que menos de una de cada treinta pasa de 30 palabras. Sale una vez, al principio.',
  porQue:
    'Un razonamiento con su causa, su condición y su consecuencia no cabe en doce palabras. Si todo va en frases cortas, el lector tiene que adivinar qué relación hay entre una y la siguiente.',
  arreglo:
    'Busca dos o tres frases seguidas que sean causa y efecto y júntalas con su «porque», su «así que» o su «aunque». No alargues ninguna por alargarla.',
  buscar: (bloques) => {
    const parrafos = bloques.filter(({ bloque, frases }) => bloque.clase === 'parrafo' && frases.length > 0);
    const largos = parrafos.flatMap(largosDe);
    const largas = largos.filter((largo) => largo > LARGA).length;
    const [bloque] = parrafos;
    const [frase] = bloque?.frases ?? [];
    if (bloque === undefined || frase === undefined) return [];
    if (largos.length < MINIMO_DE_FRASES || largas * UNA_DE_CADA >= largos.length) return [];
    return [
      {
        bloque,
        ...frase,
        mensaje: `Solo ${String(largas)} de las ${String(largos.length)} frases de este texto pasan de ${String(LARGA)} palabras: faltan las que llevan su porqué dentro.`,
      },
    ];
  },
};

const CONECTORES = expresion(['porque', 'así que', 'por eso']);
const MINIMO_DE_DOS_PUNTOS = 5;
/**
 * Por cada mil palabras. De veintisiete textos de personas solo uno pasa de nueve (el manual más denso, con
 * 10,2), y la primera versión del capítulo modelo, donde los revisores los oyeron como muletilla, tenía 10,4.
 */
const MAXIMO_POR_MIL = 9;
const CON_DOS_PUNTOS: readonly ClaseDeBloque[] = ['parrafo', 'elemento'];
const CIFRA = /\d/u;

/** Los dos puntos que van dentro de una frase: ni al final del bloque, ni en una hora, ni tras una etiqueta en negrita. */
function dentroDeFrase(bloque: BloqueLeido): Tramo[] {
  const ultimo = bloque.voz.trimEnd().length - 1;
  return coincidencias(/:/gu, bloque.voz).filter(
    ({ inicio }) =>
      inicio < ultimo &&
      !(CIFRA.test(bloque.voz.charAt(inicio - 1)) && CIFRA.test(bloque.voz.charAt(inicio + 1))) &&
      !bloque.negritas.some((negrita) => negrita.inicio <= inicio && inicio <= negrita.fin),
  );
}

export const dosPuntos: Regla = {
  id: 'dos-puntos',
  gravedad: 'aviso',
  familia: 'construcciones',
  detecta:
    'Más de nueve dos puntos dentro de las frases por cada mil palabras, si además ganan a los «porque», «así que» y «por eso» juntos. No cuentan los que cierran un párrafo para presentar un programa o una lista, ni los de los archivos de datos.',
  porQue:
    'Desde que no usamos la raya, el mismo tic se ha pasado a los dos puntos: «No la eliges escribiendo un número: la decide…». Montan una adivinanza y la resuelven, y el razonamiento se queda sin sus conjunciones.',
  arreglo:
    'Deja los dos puntos para presentar una lista, una cita o un ejemplo. Si lo que viene detrás es la causa, escribe «porque». Si es la consecuencia, «así que».',
  buscar: (bloques) => {
    const corridos = bloques.filter((bloque) => CON_DOS_PUNTOS.includes(bloque.bloque.clase));
    const todos = corridos.flatMap((bloque) => dentroDeFrase(bloque).map((tramo) => ({ bloque, ...tramo })));
    const conectores = corridos.reduce(
      (suma, bloque) => suma + coincidencias(CONECTORES, bloque.voz).length,
      0,
    );
    const [primero] = todos;
    if (primero === undefined || todos.length < MINIMO_DE_DOS_PUNTOS || todos.length <= conectores) return [];
    const largo = corridos.reduce((suma, bloque) => suma + palabras(bloque.voz).length, 0);
    if (todos.length * 1000 <= MAXIMO_POR_MIL * largo) return [];
    return [
      {
        ...primero,
        mensaje: `Hay ${String(todos.length)} dos puntos dentro de las frases en ${String(largo)} palabras y ${String(conectores)} «porque», «así que» o «por eso»: el razonamiento se va en los dos puntos.`,
      },
    ];
  },
};

export const RITMO: readonly Regla[] = [faltanFrasesLargas, dosPuntos];
