/**
 * Un decisor y un programa, en tres pasos. Primero contesta el decisor, después se ejecuta el programa de
 * verdad, y al final se comparan. El juicio entero se calcula al empezar y se enseña paso a paso.
 */
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Decisor, Juicio, Programa, Respuesta, Resultado } from './decisores.ts';
import { contrariaDe, juzgar, PACIENCIA } from './decisores.ts';
import { examinar } from './piezas.ts';
import { enPalabras, tantosPasos } from './texto.ts';

export interface Configuracion {
  readonly decisor: Decisor;
  readonly programa: Programa;
}

export interface Estado extends Configuracion {
  readonly juicio: Juicio;
  /** Cuántos de los tres pasos se han visto ya. */
  readonly vistos: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

export type Suceso =
  | { readonly tipo: 'contesta'; readonly respuesta: Respuesta | null }
  | { readonly tipo: 'hace'; readonly resultado: Resultado }
  | { readonly tipo: 'compara'; readonly juicio: Juicio }
  | { readonly tipo: 'ya-esta' };

export const PASOS = 3;
/** El mayor número que se admite. Deja sitio para ejecutar de sobra lo que decida. */
export const TOPE = PACIENCIA / 2;

const entre = (minimo: number, numero: number): number =>
  Math.min(TOPE, Math.max(minimo, Math.trunc(numero)));
const acotarDecisor = (decisor: Decisor): Decisor =>
  decisor.tipo === 'limite' ? { ...decisor, pasos: entre(1, decisor.pasos) } : decisor;

function acotarPrograma(programa: Programa): Programa {
  if (programa.tipo === 'cuenta') return { ...programa, hasta: entre(0, programa.hasta) };
  return programa.tipo === 'contraria' ? contrariaDe(acotarDecisor(programa.de)) : programa;
}

/** Cambia el decisor. Si el programa era su contraria, pasa a ser la del nuevo. */
export function cambiarDecisor({ decisor: antes, programa }: Configuracion, decisor: Decisor): Configuracion {
  const eraSuya = programa.tipo === 'contraria' && mismoDato(programa.de, antes);
  return { decisor, programa: eraSuya ? contrariaDe(decisor) : programa };
}

function contarResultado(resultado: Resultado): string {
  if (resultado.tipo === 'se-para') return `se para. Ha dado ${tantosPasos(resultado.pasos)}.`;
  return resultado.repite
    ? `en el paso ${numeroEscrito(resultado.pasos)} vuelve a estar como antes, así que no se para nunca.`
    : `no se ha parado después de ${numeroEscrito(2 * PACIENCIA)} de pasos, y leyendo su texto se ve que no se parará.`;
}

function contarJuicio({ respuesta, deVerdad, veredicto }: Juicio): string {
  if (respuesta === null) {
    return 'El decisor no ha contestado, y tenía que contestar siempre. Tampoco sirve.';
  }
  if (veredicto === 'acierta') return 'El decisor ha acertado.';
  const paso = deVerdad.tipo === 'se-para' ? 'se para' : 'no se para';
  return `El decisor se ha equivocado. Dijo que ${enPalabras(respuesta.respuesta)}, y ${paso}.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-diagonal-contra-un-decisor',
  iniciar: (configuracion) => {
    const decisor = acotarDecisor(configuracion.decisor);
    const programa = acotarPrograma(configuracion.programa);
    return { decisor, programa, juicio: juzgar(decisor, programa), vistos: 0 };
  },
  reducir: (estado) => {
    const { juicio, vistos } = estado;
    const sucesos: readonly Suceso[] = [
      { tipo: 'contesta', respuesta: juicio.respuesta },
      { tipo: 'hace', resultado: juicio.deVerdad },
      { tipo: 'compara', juicio },
    ];
    const suceso = sucesos[vistos];
    return suceso === undefined
      ? { estado, sucesos: [{ tipo: 'ya-esta' }] }
      : { estado: { ...estado, vistos: vistos + 1 }, sucesos: [suceso] };
  },
  siguiente: ({ vistos }) => (vistos < PASOS ? { tipo: 'seguir' } : null),
  describir: (_, { vistos }) =>
    ['Contesta el decisor', 'Se ejecuta el programa de verdad', 'Se comparan los dos'][vistos] ??
    'No queda nada por mirar',
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'contesta':
        return {
          texto:
            suceso.respuesta === null
              ? `El decisor no ha contestado después de ${numeroEscrito(PACIENCIA)} de pasos.`
              : `El decisor contesta que ${enPalabras(suceso.respuesta.respuesta)}. Ha gastado ${tantosPasos(suceso.respuesta.pasos)}.`,
          piezas: ['respuesta'],
        };
      case 'hace':
        return {
          texto: `Al ejecutarlo de verdad, ${contarResultado(suceso.resultado)}`,
          piezas: ['ejecucion'],
        };
      case 'compara':
        return { texto: contarJuicio(suceso.juicio), piezas: ['veredicto'] };
      case 'ya-esta':
        return { texto: 'Ya está todo mirado. Elige otro decisor u otro programa.' };
    }
  },
  piezas: () => ['decisor', 'programa', 'respuesta', 'ejecucion', 'veredicto'],
  examinar,
  invariantes: [
    {
      nombre: 'ningún decisor acierta con su propia contraria',
      seCumple: ({ decisor, programa, juicio }) =>
        programa.tipo !== 'contraria' || !mismoDato(programa.de, decisor) || juicio.veredicto !== 'acierta',
    },
    {
      nombre: 'acertar es decir lo mismo que pasa al ejecutarlo',
      seCumple: ({ juicio: { respuesta, deVerdad, veredicto } }) =>
        respuesta === null
          ? veredicto === 'no-contesta'
          : (veredicto === 'acierta') ===
            ((respuesta.respuesta === 'se-para') === (deVerdad.tipo === 'se-para')),
    },
  ],
};
