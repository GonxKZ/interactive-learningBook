/**
 * Lo que exporta el `montaje.ts` de una lámina, para que se pueda levantar en su página y contar paso a paso.
 *
 *   montaje(estado)                   qué sólidos hay cuando está así
 *   REPOSO                            cómo está en el papel, antes de tocarla
 *   estadoDelPaso(recorrido, paso)    cómo está en cada paso de cada recorrido de `lamina.ts`, contados desde 0
 *
 * El archivo lo comprueba al escribirse, con `satisfies EstadoDelPaso<Estado>`. La lámina que no cambia nunca exporta
 * solo `montaje`.
 *
 * Contar algo es verlo ocurrir. Si en un recorrido no cambia nada de un paso a otro, solo se mueve la cámara, y hay que
 * decir por qué en `SIN_CAMBIO`. Todo esto se comprueba con todas las láminas en `pruebas/laminas/contrato.prueba.ts`.
 */
import type { Recorrido } from '../anatomia/anatomia.ts';
import type { Montaje } from './montaje.ts';

export type EstadoDelPaso<Estado> = (recorrido: string, paso: number) => Estado;

/** Por el nombre de cada recorrido en el que no cambia nada, por qué. */
export type SinCambio = Readonly<Record<string, string>>;

/** La lámina que cambia de estado. */
export interface MontajeConPasos<Estado = unknown> {
  readonly montaje: (estado: Estado) => Montaje;
  readonly REPOSO: Estado;
  readonly estadoDelPaso: EstadoDelPaso<Estado>;
  readonly SIN_CAMBIO?: SinCambio;
}

/** La que está siempre igual. */
export interface MontajeFijo {
  readonly montaje: Montaje | (() => Montaje);
  readonly SIN_CAMBIO?: SinCambio;
}

/** Lo que exporta un módulo cualquiera, sin saber todavía si cumple. */
export type Exportado = Readonly<Record<string, unknown>>;

type Funcion = (dato?: unknown, otro?: unknown) => unknown;

const esFuncion = (algo: unknown): algo is Funcion => typeof algo === 'function';
const esObjeto = (algo: unknown): algo is Exportado => typeof algo === 'object' && algo !== null;
const esMontaje = (algo: unknown): algo is Montaje =>
  esObjeto(algo) &&
  typeof algo['metros'] === 'number' &&
  Array.isArray(algo['solidos']) &&
  esObjeto(algo['pose']);

/** Un montaje ya leído: cómo está en el papel y en cada paso. */
export interface MontajeLeido {
  readonly enReposo: Montaje;
  readonly enElPaso: (recorrido: string, paso: number) => Montaje;
}

/** Lee lo que exporta un `montaje.ts`. Si no cumple, el error dice qué le falta. */
export function leerMontaje(modulo: Exportado): MontajeLeido {
  const { montaje, REPOSO, estadoDelPaso } = modulo;
  const comprobado = (algo: unknown, cuando: string): Montaje => {
    if (!esMontaje(algo)) throw new TypeError(`\`montaje\` no da un montaje ${cuando}`);
    return algo;
  };
  if (montaje === undefined) throw new TypeError('No exporta `montaje`');
  if (REPOSO === undefined && estadoDelPaso === undefined) {
    if (esFuncion(montaje) && montaje.length > 0)
      throw new TypeError('`montaje` pide un estado, y no exporta `REPOSO` ni `estadoDelPaso`');
    const fijo = comprobado(esFuncion(montaje) ? montaje() : montaje, 'sin estado');
    return { enReposo: fijo, enElPaso: () => fijo };
  }
  if (!esFuncion(montaje)) throw new TypeError('Tiene estados, y `montaje` no es una función');
  if (REPOSO === undefined) throw new TypeError('No exporta `REPOSO`, el estado en el que está en el papel');
  if (!esFuncion(estadoDelPaso))
    throw new TypeError('No exporta `estadoDelPaso(recorrido, paso)`, el estado de cada paso');
  return {
    enReposo: comprobado(montaje(REPOSO), 'en `REPOSO`'),
    enElPaso: (recorrido, paso) =>
      comprobado(montaje(estadoDelPaso(recorrido, paso)), `en el paso ${String(paso + 1)} de «${recorrido}»`),
  };
}

const elError = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Lo que le falta a un montaje para poder contar los recorridos de su lámina, en frases que dicen qué hacer. */
export function defectosDelMontaje(modulo: Exportado, recorridos: readonly Recorrido[]): readonly string[] {
  let leido: MontajeLeido;
  try {
    leido = leerMontaje(modulo);
  } catch (error) {
    return [elError(error)];
  }
  const motivos = esObjeto(modulo['SIN_CAMBIO']) ? modulo['SIN_CAMBIO'] : {};
  const defectos = Object.keys(motivos)
    .filter((nombre) => !recorridos.some(({ id }) => id === nombre))
    .map((nombre) => `\`SIN_CAMBIO\` explica «${nombre}», que no es ningún recorrido`);
  for (const { id, pasos } of recorridos) {
    const dibujos: string[] = [];
    try {
      for (const paso of pasos.keys()) dibujos.push(JSON.stringify(leido.enElPaso(id, paso)));
    } catch (error) {
      defectos.push(elError(error));
      continue;
    }
    const cambia = new Set(dibujos).size > 1;
    const motivo = motivos[id];
    if (cambia && motivo !== undefined) defectos.push(`En «${id}» sí cambia algo: quítalo de \`SIN_CAMBIO\``);
    if (!cambia && (typeof motivo !== 'string' || motivo.trim() === ''))
      defectos.push(`En «${id}» no cambia nada de un paso a otro, y \`SIN_CAMBIO\` no dice por qué`);
  }
  return defectos;
}

function conoce<Nombre extends string>(
  conocidos: readonly Nombre[] | Readonly<Record<Nombre, unknown>>,
  cual: string,
): cual is Nombre {
  return Array.isArray(conocidos) ? conocidos.includes(cual) : Object.hasOwn(conocidos, cual);
}

/**
 * De los recorridos que conoce un montaje, en una lista o como filas de una tabla, el que se llama así. Uno que no
 * conoce es un error: dibujar otra cosa en su lugar sería contar algo falso.
 */
export function suRecorrido<Nombre extends string>(
  conocidos: readonly Nombre[] | Readonly<Record<Nombre, unknown>>,
  cual: string,
): Nombre {
  if (conoce(conocidos, cual)) return cual;
  throw new RangeError(`El montaje no conoce el recorrido «${cual}»`);
}
