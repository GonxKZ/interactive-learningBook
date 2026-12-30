/**
 * Los trabajos de una escena escritos en papel, uno por renglón: letra, cuándo llega y cuánto dura. Detrás puede ir lo
 * que hace con el disco, como «disco 4/12», y los billetes que tiene, como «billetes 50».
 */
import type { Encargo } from './maquina.ts';
import { literal } from '#dominio/texto/marcado.ts';

export const COMO_MUCHO = 6;

const LIMITES = {
  llega: { que: 'cuándo llega', minimo: 0, maximo: 200 },
  dura: { que: 'cuánto dura', minimo: 1, maximo: 1000 },
  cada: { que: 'cuánto corre entre dos esperas', minimo: 1, maximo: 120 },
  tarda: { que: 'cuánto tarda el disco', minimo: 1, maximo: 120 },
  billetes: { que: 'el número de billetes', minimo: 1, maximo: 1000 },
} as const;

export const escribirEncargos = (encargos: readonly Encargo[]): string =>
  encargos
    .map(({ nombre, llega, dura, disco, billetes }) =>
      [
        nombre,
        llega,
        dura,
        ...(disco === undefined ? [] : [`disco ${String(disco.cada)}/${String(disco.tarda)}`]),
        ...(billetes === undefined ? [] : [`billetes ${String(billetes)}`]),
      ].join(', '),
    )
    .join('\n');

export interface MalEscrito {
  readonly error: string;
}

const esError = (leido: unknown): leido is MalEscrito =>
  typeof leido === 'object' && leido !== null && 'error' in leido;

function leerNumero(escrito: string, cual: keyof typeof LIMITES, donde: string): number | MalEscrito {
  const { que, minimo, maximo } = LIMITES[cual];
  const numero = /^\d+$/u.test(escrito) ? Number(escrito) : Number.NaN;
  return numero >= minimo && numero <= maximo
    ? numero
    : { error: `${donde}, ${que} es un número entero de ${String(minimo)} a ${String(maximo)}.` };
}

/** Lo que va detrás de los tres primeros campos. */
function leerExtra(campo: string, donde: string): Pick<Encargo, 'disco' | 'billetes'> | MalEscrito {
  const [, cada, tarda] = /^disco\s+(\S+?)\s*\/\s*(\S+)$/u.exec(campo) ?? [];
  if (cada !== undefined && tarda !== undefined) {
    const [corre, espera] = [leerNumero(cada, 'cada', donde), leerNumero(tarda, 'tarda', donde)];
    if (esError(corre)) return corre;
    return esError(espera) ? espera : { disco: { cada: corre, tarda: espera } };
  }
  const [, cuantos] = /^billetes\s+(\S+)$/u.exec(campo) ?? [];
  if (cuantos === undefined) {
    const falla = campo === '' ? 'hay una coma sin nada detrás' : `no se entiende «${literal(campo)}»`;
    return { error: `${donde} ${falla}. Puede ir «disco 4/12» o «billetes 50».` };
  }
  const billetes = leerNumero(cuantos, 'billetes', donde);
  return esError(billetes) ? billetes : { billetes };
}

function leerRenglon(renglon: string, cual: number): Encargo | MalEscrito {
  const donde = `En el renglón ${String(cual + 1)}`;
  const [nombre = '', cuando, cuanto, ...extras] = renglon.split(',').map((trozo) => trozo.trim());
  if (!/^\p{Lu}$/u.test(nombre)) return { error: `${donde}, el nombre es una letra mayúscula.` };
  if (cuando === undefined || cuanto === undefined)
    return { error: `${donde} faltan números: van la letra, cuándo llega y cuánto dura.` };
  const [llega, dura] = [leerNumero(cuando, 'llega', donde), leerNumero(cuanto, 'dura', donde)];
  if (esError(llega)) return llega;
  if (esError(dura)) return dura;
  let encargo: Encargo = { nombre, llega, dura };
  for (const extra of extras) {
    const leido = leerExtra(extra, donde);
    if (esError(leido)) return leido;
    encargo = { ...encargo, ...leido };
  }
  return encargo;
}

export function leerEncargos(texto: string): readonly Encargo[] | MalEscrito {
  const renglones = texto.split('\n').filter((renglon) => renglon.trim() !== '');
  if (renglones.length === 0) return { error: 'Hace falta al menos un trabajo.' };
  if (renglones.length > COMO_MUCHO) return { error: `Caben ${String(COMO_MUCHO)} trabajos como mucho.` };
  const encargos: Encargo[] = [];
  for (const [cual, renglon] of renglones.entries()) {
    const leido = leerRenglon(renglon, cual);
    if (esError(leido)) return leido;
    if (encargos.some(({ nombre }) => nombre === leido.nombre))
      return { error: `Hay dos trabajos que se llaman ${leido.nombre}.` };
    encargos.push(leido);
  }
  return encargos;
}
