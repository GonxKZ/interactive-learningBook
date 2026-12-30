/**
 * Las fuentes de una escena escritas en papel, una por renglón: nombre, prioridad, cuándo llega la primera, cuánto
 * dura su manejador y, si se repite, cada cuánto.
 */
import type { Fuente } from './cronograma.ts';

export const COMO_MUCHO = 3;
/** Con más letras, el nombre no cabe al lado de su calle. */
const LETRAS = 12;
/** Una prioridad del Cortex-M4 cabe en 8 bits. Los tiempos se paran antes de que el dibujo deje de leerse. */
const LIMITES = [
  { que: 'la prioridad', minimo: 0, maximo: 255 },
  { que: 'cuándo llega', minimo: 1, maximo: 200 },
  { que: 'cuánto dura', minimo: 1, maximo: 200 },
  { que: 'cada cuánto se repite', minimo: 1, maximo: 200 },
] as const;

export const escribirFuentes = (fuentes: readonly Fuente[]): string =>
  fuentes
    .map(({ nombre, prioridad, primera, dura, cada }) =>
      [nombre, prioridad, primera, dura, ...(cada === null ? [] : [cada])].join(', '),
    )
    .join('\n');

export interface MalEscrito {
  readonly error: string;
}

function leerRenglon(renglon: string, cual: number): Fuente | MalEscrito {
  const [nombre = '', ...campos] = renglon.split(',').map((trozo) => trozo.trim());
  const donde = `En el renglón ${cual + 1}`;
  if (nombre === '') return { error: `${donde} falta el nombre.` };
  if (nombre.length > LETRAS) return { error: `${donde} el nombre pasa de ${LETRAS} letras.` };
  if (campos.length < LIMITES.length - 1 || campos.length > LIMITES.length)
    return { error: `${donde} van el nombre y tres números, o cuatro si se repite.` };
  const numeros = campos.map((campo) => (/^\d+$/u.test(campo) ? Number(campo) : Number.NaN));
  const mala = LIMITES.find(({ minimo, maximo }, i) => {
    const numero = numeros[i];
    return numero !== undefined && !(numero >= minimo && numero <= maximo);
  });
  if (mala !== undefined)
    return { error: `${donde}, ${mala.que} es un número entero de ${mala.minimo} a ${mala.maximo}.` };
  const [prioridad = 0, primera = 1, dura = 1, cada = null] = numeros;
  return { nombre, prioridad, primera, dura, cada };
}

export function leerFuentes(texto: string): readonly Fuente[] | MalEscrito {
  const renglones = texto.split('\n').filter((renglon) => renglon.trim() !== '');
  if (renglones.length === 0) return { error: 'Hace falta al menos una fuente.' };
  if (renglones.length > COMO_MUCHO) return { error: `Caben ${COMO_MUCHO} fuentes como mucho.` };
  const fuentes: Fuente[] = [];
  for (const [i, renglon] of renglones.entries()) {
    const leida = leerRenglon(renglon, i);
    if ('error' in leida) return leida;
    if (fuentes.some(({ nombre }) => nombre === leida.nombre))
      return { error: `Hay dos fuentes que se llaman «${leida.nombre}».` };
    fuentes.push(leida);
  }
  return fuentes;
}
