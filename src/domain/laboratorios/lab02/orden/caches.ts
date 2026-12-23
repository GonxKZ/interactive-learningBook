/**
 * Las cachés que hay detrás de los búferes, en la escena que las enseña. Son las de `lab02/coherencia`, con
 * MESI y una línea para cada variable. Lo que pasa en un búfer no les llega: solo se enteran de una escritura
 * cuando sale de él.
 */
import { crearSistema, hacerEntera } from '../coherencia/protocolo.ts';
import { BYTES_POR_LINEA } from '../coherencia/tipos.ts';
import type { Configuracion as ConfiguracionDeCaches, Operacion, Sistema } from '../coherencia/tipos.ts';
import type { Hecho } from './modelo.ts';
import type { Configuracion } from './tipos.ts';

export const configuracionDeCaches = ({ variables, programas }: Configuracion): ConfiguracionDeCaches => ({
  protocolo: 'mesi',
  variables: variables.map((nombre, linea) => ({ nombre, byte: BYTES_POR_LINEA * linea })),
  programas: programas.map(() => []),
  turnos: [],
  ritmo: 'operacion',
});

export const crearCaches = (configuracion: Configuracion): Sistema | null =>
  configuracion.conCaches ? crearSistema(configuracionDeCaches(configuracion)) : null;

/** Lo que un hecho les pide a las cachés, si les pide algo. */
function operacionDe(hecho: Hecho): Operacion | null {
  switch (hecho.tipo) {
    case 'lee':
      return hecho.lectura.de === 'bufer' ? null : { tipo: 'leer', variable: hecho.lectura.variable };
    case 'escribe':
      return hecho.espera
        ? null
        : { tipo: 'escribir', variable: hecho.escritura.variable, valor: hecho.escritura.valor };
    case 'intercambia':
    case 'sale':
      return { tipo: 'escribir', variable: hecho.escritura.variable, valor: hecho.escritura.valor };
    case 'pasa-la-barrera':
      return null;
  }
}

/** Las cachés después de un hecho, y qué línea ha cambiado; `null` si no han intervenido. */
export function enLasCaches(
  configuracion: Configuracion,
  caches: Sistema,
  nucleo: number,
  hecho: Hecho,
): { readonly caches: Sistema; readonly linea: number } | null {
  const operacion = operacionDe(hecho);
  if (operacion === null) return null;
  const { sistema } = hacerEntera(configuracionDeCaches(configuracion), caches, nucleo, operacion);
  return { caches: sistema, linea: operacion.variable };
}
