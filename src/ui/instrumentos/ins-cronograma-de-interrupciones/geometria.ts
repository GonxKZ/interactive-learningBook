/** Dónde cae cada cosa del cronograma, en unidades de tiempo. La hoja de estilos las pasa a ancho. */
import type { Estado, Tramo } from '#dominio/instrumentos/ins-cronograma-de-interrupciones/cronograma.ts';

/** Las unidades que caben a lo ancho. Cuando la historia no cabe, el papel corre hacia la izquierda. */
export const VENTANA = 40;
/** Lo que queda en blanco a la derecha del instante en que se está cuando el papel corre. */
export const MARGEN = 5;
const CADA_CUANTO_UN_NUMERO = 10;

/** El primer instante que se ve. */
export const principio = (ahora: number): number => Math.max(0, ahora - VENTANA + MARGEN);

/** Los instantes que llevan su número debajo, también los que se ven mientras el papel corre de un paso a otro. */
export function numerados(antes: number, ahora: number): readonly number[] {
  const primero = Math.ceil(principio(antes) / CADA_CUANTO_UN_NUMERO);
  const ultimo = Math.floor((principio(ahora) + VENTANA - MARGEN) / CADA_CUANTO_UN_NUMERO);
  return Array.from({ length: ultimo - primero + 1 }, (_, i) => (primero + i) * CADA_CUANTO_UN_NUMERO);
}

export interface Trecho {
  readonly desde: number;
  readonly hasta: number;
}

export interface Bloque extends Trecho {
  readonly hace: Tramo['hace'];
}

export interface Calle {
  /** Lo que ha hecho quien tiene esta calle. */
  readonly bloques: readonly Bloque[];
  /** Los ratos en los que se ha quedado a medias. */
  readonly aMedias: readonly Trecho[];
}

/** Las fuentes, de la más urgente a la menos. A igual prioridad, la que está antes en la lista. */
export const deMasAMenosUrgente = ({ fuentes }: Estado): readonly number[] =>
  fuentes
    .map((_, i) => i)
    .sort((a, b) => (fuentes[a]?.prioridad ?? 0) - (fuentes[b]?.prioridad ?? 0) || a - b);

/** Lo que hay entre un principio, unos bloques seguidos y un final. */
function huecos(desde: number, bloques: readonly Bloque[], hasta: number): readonly Trecho[] {
  const finales = [...bloques.map((bloque) => bloque.desde), hasta];
  return [desde, ...bloques.map((bloque) => bloque.hasta)].flatMap((principioDelHueco, i) => {
    const final = finales[i] ?? hasta;
    return final > principioDelHueco ? [{ desde: principioDelHueco, hasta: final }] : [];
  });
}

/** La calle del programa. Todo lo que no es suyo se lo pasa a medias. */
export function delPrograma({ diario, ahora }: Estado): Calle {
  const bloques = diario.filter(({ hace }) => hace === 'programa' || hace === 'cerrado');
  return { bloques, aMedias: huecos(0, bloques, ahora) };
}

/** La calle de una fuente: los ratos en que ha corrido su manejador. */
export function deLaFuente({ diario, ahora, activas, fuentes }: Estado, fuente: number): Calle {
  const bloques = diario.filter((tramo) => tramo.hace === 'manejador' && tramo.fuente === fuente);
  const entradas = (fuentes[fuente]?.peticiones ?? []).flatMap(({ entra }) =>
    entra === null ? [] : [entra],
  );
  const dentro = activas.some((activa) => activa.fuente === fuente);
  const aMedias = entradas.flatMap((entra, vez) => {
    const siguiente = entradas[vez + 1];
    const suyos = bloques.filter(
      ({ desde }) => desde >= entra && (siguiente === undefined || desde < siguiente),
    );
    const sigue = siguiente === undefined && dentro;
    return huecos(entra, suyos, sigue ? ahora : (suyos.at(-1)?.hasta ?? entra));
  });
  return { bloques, aMedias };
}

export interface Espera extends Trecho {
  /** Si mientras espera está dentro el manejador de la misma fuente, que ocupa la calle entera. */
  readonly conElSuyoDentro: boolean;
}

/**
 * Lo que espera una fuente cada vez que pide paso. Puede volver a pedirlo con su propio manejador dentro, y ese rato va
 * aparte del que pasa después.
 */
export function esperasDe(estado: Estado, fuente: number): readonly Espera[] {
  const { bloques, aMedias } = deLaFuente(estado, fuente);
  const dentro = [...bloques, ...aMedias];
  return (estado.fuentes[fuente]?.peticiones ?? []).flatMap(({ desde, entra, perdida }) => {
    if (perdida) return [];
    const hasta = entra ?? estado.ahora;
    const sale = dentro
      .filter((trecho) => trecho.desde < hasta && trecho.hasta > desde)
      .reduce((ultimo, trecho) => Math.max(ultimo, Math.min(trecho.hasta, hasta)), desde);
    return [
      { desde, hasta: sale, conElSuyoDentro: true },
      { desde: sale, hasta, conElSuyoDentro: false },
    ].filter((espera) => espera.hasta > espera.desde);
  });
}

/** Lo que tarda el procesador en pasar de una cosa a otra. */
export const delProcesador = ({ diario }: Estado): readonly Bloque[] =>
  diario.filter(({ hace }) => hace === 'apila' || hace === 'desapila' || hace === 'encadena');

/** Cuántos marcos hay en la pila. Mientras se apila o se desapila, el de arriba cuenta. */
export const cuantosMarcos = ({ activas, fase }: Estado): number =>
  activas.length + (fase.tipo === 'corre' ? 0 : 1);

/** De quién es cada marco, de abajo arriba: `null`, el programa; un número, el manejador de esa fuente. */
export const deQuienEsCadaMarco = (estado: Estado): readonly (number | null)[] =>
  [null, ...estado.activas.map(({ fuente }) => fuente)].slice(0, cuantosMarcos(estado));

/** El marco al que van las ocho palabras mientras se apilan, o `null` si no se está apilando. */
export const seEstaLlenando = (estado: Estado): number | null =>
  estado.fase.tipo === 'apila' ? cuantosMarcos(estado) - 1 : null;
