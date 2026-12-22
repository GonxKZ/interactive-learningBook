/**
 * El ritmo del texto entero: frases de la misma medida una detrás de otra, y el razonamiento que se va a
 * los dos puntos en vez de a las conjunciones. Las dos reglas cuentan en todo el documento.
 */
import { coincidencias } from './buscar.ts';
import type { ClaseDeBloque } from './documento.ts';
import { expresion } from './expresiones.ts';
import { palabras } from './frases.ts';
import type { Tramo } from './lectura.ts';
import type { BloqueLeido, Contexto, Marca, Regla } from './regla.ts';
import { dentroDeAlguno, tramosDeTerminos } from './terminos.ts';

const CORTA = 8;
const LARGA = 20;
const RACHA = 6;

interface FraseMedida {
  readonly bloque: BloqueLeido;
  readonly frase: Tramo;
  readonly largo: number;
}

/** Las palabras de cada frase de un párrafo, sin el código ni los nombres de la ontología. */
function medidas(bloque: BloqueLeido, contexto: Contexto): FraseMedida[] {
  const terminos = tramosDeTerminos(bloque.voz, contexto.terminos);
  const cuentan = palabras(bloque.voz).filter((palabra) => !dentroDeAlguno(palabra, terminos));
  return bloque.frases.map((frase) => ({
    bloque,
    frase,
    largo: cuentan.filter((palabra) => frase.inicio <= palabra.inicio && palabra.fin <= frase.fin).length,
  }));
}

export const ritmoDeMetronomo: Regla = {
  id: 'ritmo-de-metronomo',
  gravedad: 'aviso',
  familia: 'ritmo',
  detecta:
    'Seis o más frases seguidas de entre 8 y 20 palabras, sin un titular en medio. Las listas no cortan la racha, y el código y los nombres de la ontología no cuentan.',
  porQue:
    'Frases de la misma medida, una tras otra, suenan a metrónomo, y el lector deja de oír dónde está lo importante. Suelen faltar las largas que llevan su porqué dentro.',
  arreglo:
    'Junta dos frases con su «porque» o su «así que», o deja una corta donde haga falta un golpe. No se trata de contar palabras: la medida tiene que seguir a lo que se dice.',
  buscar: (bloques, contexto) => {
    const marcas: Marca[] = [];
    let racha: FraseMedida[] = [];
    const cerrar = (): void => {
      const [primera] = racha;
      if (primera !== undefined && racha.length >= RACHA) {
        marcas.push({
          bloque: primera.bloque,
          ...primera.frase,
          mensaje: `Empiezan ${String(racha.length)} frases seguidas de entre ${String(CORTA)} y ${String(LARGA)} palabras: suenan a metrónomo.`,
        });
      }
      racha = [];
    };
    for (const bloque of bloques) {
      if (bloque.bloque.clase === 'titulo') cerrar();
      if (bloque.bloque.clase !== 'parrafo') continue;
      for (const medida of medidas(bloque, contexto)) {
        if (medida.largo === 0) continue;
        if (medida.largo >= CORTA && medida.largo <= LARGA) racha.push(medida);
        else cerrar();
      }
    }
    cerrar();
    return marcas;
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

export const RITMO: readonly Regla[] = [ritmoDeMetronomo, dosPuntos];
