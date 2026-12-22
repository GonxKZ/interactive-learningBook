/**
 * Un analizador que lee doce funciones, una detrás de otra. De cada una dice si avisa o calla, y a su lado
 * se ve lo que pasa al ejecutarla con todas las entradas que admite.
 */
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import type { IdPolitica } from './analizador.ts';
import { avisa, caminoQueLeHaceAvisar, POLITICAS } from './analizador.ts';
import { BATERIA } from './bateria.ts';
import type { Funcion } from './funcion.ts';
import { entradaQueFalla } from './funcion.ts';
import { cuantos, examinar, idDeFuncion } from './piezas.ts';
import { contarJuicio } from './texto.ts';

export interface Configuracion {
  readonly politica: IdPolitica;
}

export interface Juicio {
  readonly id: string;
  readonly avisa: boolean;
  readonly falla: boolean;
}

export interface Estado extends Configuracion {
  /** Las funciones que ya se han mirado, en el orden en que se han mirado. */
  readonly juicios: readonly Juicio[];
}

export interface Accion {
  readonly tipo: 'mirar';
  readonly funcion: string;
}

export type Suceso =
  | {
      readonly tipo: 'juzga';
      readonly politica: IdPolitica;
      readonly funcion: Funcion;
      readonly juicio: Juicio;
    }
  | { readonly tipo: 'ya-mirada'; readonly funcion: string }
  | { readonly tipo: 'no-existe'; readonly funcion: string };

const nombreDe = (id: string): string => BATERIA.find((una) => una.id === id)?.nombre ?? id;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-analizador-por-exceso-o-por-defecto',
  iniciar: ({ politica }) => ({ politica, juicios: [] }),
  reducir: (estado, { funcion: id }) => {
    const { politica, juicios } = estado;
    const funcion = BATERIA.find((una) => una.id === id);
    if (funcion === undefined) return { estado, sucesos: [{ tipo: 'no-existe', funcion: id }] };
    if (juicios.some((juicio) => juicio.id === id)) {
      return { estado, sucesos: [{ tipo: 'ya-mirada', funcion: id }] };
    }
    const juicio = { id, avisa: avisa(politica, funcion), falla: entradaQueFalla(funcion) !== null };
    return {
      estado: { ...estado, juicios: [...juicios, juicio] },
      sucesos: [{ tipo: 'juzga', politica, funcion, juicio }],
    };
  },
  siguiente: ({ juicios }) => {
    const pendiente = BATERIA.find(({ id }) => !juicios.some((juicio) => juicio.id === id));
    return pendiente === undefined ? null : { tipo: 'mirar', funcion: pendiente.id };
  },
  describir: ({ funcion }) => `El analizador lee \`${nombreDe(funcion)}\``,
  narrar: (suceso) => {
    if (suceso.tipo === 'ya-mirada') {
      return { texto: `La función \`${nombreDe(suceso.funcion)}\` ya está mirada.` };
    }
    if (suceso.tipo === 'no-existe') return { texto: 'Esa función no es ninguna de las doce.' };
    const { politica, juicio, funcion } = suceso;
    return {
      texto: contarJuicio(funcion, juicio, caminoQueLeHaceAvisar(politica, funcion)),
      piezas: [idDeFuncion(funcion.id)],
    };
  },
  piezas: () => ['analizador', 'funciones', 'cuenta'],
  examinar,
  invariantes: [
    {
      nombre: 'quien aproxima por exceso no deja pasar ninguna que falle',
      seCumple: ({ politica, juicios }) =>
        POLITICAS[politica].garantiza !== 'ningun-falso-negativo' || cuantos(juicios, 'falso-negativo') === 0,
    },
    {
      nombre: 'quien aproxima por defecto no se queja de ninguna que esté bien',
      seCumple: ({ politica, juicios }) =>
        POLITICAS[politica].garantiza !== 'ningun-falso-positivo' || cuantos(juicios, 'falso-positivo') === 0,
    },
  ],
};
