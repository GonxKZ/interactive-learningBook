/** Cómo se cuenta lo que dice el analizador de una función y lo que pasa al ejecutarla. */
import type { Decision } from './analizador.ts';
import type { Entrada, Funcion, Valores } from './funcion.ts';
import { entradaQueFalla } from './funcion.ts';

/** «a», «a y b», «a, b y c». */
const enumerar = (cosas: readonly string[], nexo = 'y'): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} ${nexo} ${cosas.at(-1) ?? ''}`;

const conSigno = (numero: number): string => (numero < 0 ? `−${-numero}` : String(numero));

/** «Recibe `dia`, de 0 a 6, y `hora`, de 0 a 23.» */
export const recibe = (entradas: readonly Entrada[]): string =>
  entradas.length === 0
    ? 'No recibe nada.'
    : `Recibe ${entradas
        .map(({ nombre, desde, hasta }) => `\`${nombre}\`, de ${conSigno(desde)} a ${conSigno(hasta)}`)
        .join(', y ')}.`;

const escribirValores = (valores: Valores): string =>
  enumerar(Object.entries(valores).map(([nombre, valor]) => `\`${nombre} = ${valor}\``));

const escribirDecision = (decision: Decision): string =>
  decision.tipo === 'presta'
    ? `\`${decision.a}\` no escribe nada`
    : `${decision.cumple ? 'se cumple' : 'no se cumple'} \`${decision.pregunta}\``;

function contarCamino({ entradas }: Funcion, camino: readonly Decision[] | null): string {
  if (camino === null || camino.length === 0) return '';
  const cual = entradas.length === 0 ? 'que no existe' : 'que no recorre ninguna entrada';
  return ` Ha contado con un camino ${cual}, en el que ${enumerar(camino.map(escribirDecision), 'y después')}.`;
}

/** Lo que dice el analizador de una función, comparado con lo que pasa al ejecutarla con todas sus entradas. */
export function contarJuicio(
  funcion: Funcion,
  { avisa, falla }: { readonly avisa: boolean; readonly falla: boolean },
  camino: readonly Decision[] | null,
): string {
  const { nombre, variable, entradas } = funcion;
  const hace = `${avisa ? 'Avisa de' : 'Calla ante'} \`${nombre}\``;
  const culpable = entradaQueFalla(funcion) ?? {};
  const siempre = Object.keys(culpable).length === 0;
  if (avisa && falla) {
    return `${hace}, y acierta. ${siempre ? 'Siempre' : `Con ${escribirValores(culpable)}`} usa \`${variable}\` sin valor.`;
  }
  if (falla) {
    return `${hace}, que falla ${siempre ? 'siempre' : `con ${escribirValores(culpable)}`}. Es un falso negativo.`;
  }
  if (avisa) return `${hace}, que está bien. Es un falso positivo.${contarCamino(funcion, camino)}`;
  return entradas.length === 0
    ? `${hace}, y acierta. Nunca usa \`${variable}\` sin valor.`
    : `${hace}, y acierta. Ninguna entrada la hace usar \`${variable}\` sin valor.`;
}
