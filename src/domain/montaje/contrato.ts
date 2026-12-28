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
 * Contar algo es verlo ocurrir, y mover la cámara no lo es. Si en un recorrido no cambia nada de un paso a otro, hay que
 * decir por qué en `SIN_CAMBIO`. Desde dónde se mira cada paso no va aquí: va en `guion.ts`. Todo esto se comprueba con
 * todas las láminas en `pruebas/laminas/contrato.prueba.ts`.
 *
 * Señalar otra pieza tampoco es que ocurra algo. En las láminas que tienen `relatos.ts` cada paso cambia algo más que la
 * luz, o lo explica `SIN_CAMBIO` con el recorrido y el paso: `'un-fallo/3'`. Si en una lámina la luz es el dato, porque lo
 * encendido conduce o guarda un 1, lo dice en `LA_LUZ_ES` y entonces cuenta. Todo eso lo mira `relatos.prueba.ts`.
 */
import type { PasoDeRecorrido, Recorrido } from '../anatomia/anatomia.ts';
import { dicenLoMismo } from './igual.ts';
import { niveles } from './montaje.ts';
import type { Montaje, Solido } from './montaje.ts';

export type EstadoDelPaso<Estado> = (recorrido: string, paso: number) => Estado;

/** Por qué no cambia nada en un recorrido, por su nombre, o en uno de sus pasos: `leer/3`. */
export type SinCambio = Readonly<Record<string, string>>;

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
  /** El mismo paso da siempre el mismo objeto: el motor no recorre dos veces una lista de sólidos que ya tiene. */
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
  const hechos = new Map<string, Montaje>();
  return {
    enReposo: comprobado(montaje(REPOSO), 'en `REPOSO`'),
    enElPaso: (recorrido, paso) => {
      const cual = `en el paso ${String(paso + 1)} de «${recorrido}»`;
      const hecho = hechos.get(cual) ?? comprobado(montaje(estadoDelPaso(recorrido, paso)), cual);
      hechos.set(cual, hecho);
      return hecho;
    },
  };
}

const elError = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Lo que se ve, sin la cámara. */
const loQueSeVe = ({ pose: _, dentro, ...resto }: Montaje): unknown => ({
  ...resto,
  dentro: dentro === undefined ? undefined : { ...dentro, montaje: loQueSeVe(dentro.montaje) },
});

/** Un sólido sin lo que lo señala: su luz y, en un hilo, lo gordo que es. Con el hilo engorda la bola de su punta. */
function sinSenalar(solido: Solido): Exportado {
  const { luz: _, ...resto } = solido;
  if (solido.forma === 'hilo') return { ...resto, radio: 0 };
  return solido.forma === 'esfera' && /\/(?:punta|codo-\d+)$/u.test(solido.id)
    ? { ...resto, en: 0, mide: 0 }
    : resto;
}

const loQueHay = ({ solidos, dentro }: Montaje, laLuzEsDato: boolean): unknown => ({
  solidos: solidos.map((solido) => ({ ...sinSenalar(solido), luz: laLuzEsDato ? solido.luz : 0 })),
  dentro: dentro === undefined ? undefined : { ...dentro, montaje: loQueHay(dentro.montaje, laLuzEsDato) },
});

const esMotivo = (algo: unknown): boolean => typeof algo === 'string' && algo.trim() !== '';

/** Los pasos en los que todo está como en el anterior y solo se señala otra cosa. Se cuentan desde 1. */
function pasosQuietos(
  modulo: Exportado,
  { enElPaso }: MontajeLeido,
  recorrido: Recorrido,
): readonly number[] {
  const { id, pasos } = recorrido;
  const laLuzEsDato = esMotivo(modulo['LA_LUZ_ES']);
  const dibujos = pasos.map((_, paso) => loQueHay(enElPaso(id, paso), laLuzEsDato));
  return dibujos.flatMap((dibujo, paso) =>
    paso > 0 && dicenLoMismo(dibujos[paso - 1], dibujo) ? [paso + 1] : [],
  );
}

const motivosDe = (modulo: Exportado): Exportado =>
  esObjeto(modulo['SIN_CAMBIO']) ? modulo['SIN_CAMBIO'] : {};

/** Los pasos en los que no ocurre nada y nadie dice por qué, en frases que dicen qué hacer. */
export function pasosSinMotivo(modulo: Exportado, recorridos: readonly Recorrido[]): readonly string[] {
  const [leido, motivos] = [leerMontaje(modulo), motivosDe(modulo)];
  return recorridos
    .filter(({ id }) => !esMotivo(motivos[id]))
    .flatMap((recorrido) =>
      pasosQuietos(modulo, leido, recorrido)
        .map((paso) => ({ paso, cual: `${recorrido.id}/${String(paso)}` }))
        .filter(({ cual }) => !esMotivo(motivos[cual]))
        .map(
          ({ paso, cual }) =>
            `En «${recorrido.id}», el paso ${String(paso)} es igual que el anterior y solo se señala otra cosa. Haz que ocurra algo, o di por qué no en \`SIN_CAMBIO\`, en «${cual}»`,
        ),
    );
}

/** Los nombres que llevan dos sólidos de un mismo nivel. Con uno solo, el motor no abre la lámina. */
const repetidos = (montaje: Montaje): readonly string[] =>
  niveles(montaje).flatMap(({ solidos }) =>
    solidos.map(({ id }) => id).filter((id, i, todos) => todos.indexOf(id) !== i),
  );

/** Un nombre que ninguna lámina le pone a un recorrido. */
const NINGUNO = 'un-recorrido-que-no-existe';

/** Si dibuja algo para ese paso, sin quejarse. Lo que no existe no se puede dibujar. */
function dibuja({ enElPaso }: MontajeLeido, recorrido: string, paso: number): boolean {
  try {
    enElPaso(recorrido, paso);
    return true;
  } catch {
    return false;
  }
}

/** Lo que le falta a un montaje para poder contar los recorridos de su lámina, en frases que dicen qué hacer. */
export function defectosDelMontaje(modulo: Exportado, recorridos: readonly Recorrido[]): readonly string[] {
  let leido: MontajeLeido;
  try {
    leido = leerMontaje(modulo);
  } catch (error) {
    return [elError(error)];
  }
  const motivos = motivosDe(modulo);
  const defectos = Object.keys(motivos)
    .filter((nombre) => !recorridos.some(({ id }) => nombre === id || nombre.startsWith(`${id}/`)))
    .map((nombre) => `\`SIN_CAMBIO\` explica «${nombre}», que no es ningún recorrido`);
  const conDosIguales = new Set(repetidos(leido.enReposo));
  const cambiaDeEstado = modulo['estadoDelPaso'] !== undefined;
  if (cambiaDeEstado && dibuja(leido, NINGUNO, 0))
    defectos.push('`estadoDelPaso` contesta a un recorrido que no existe: pásalo por `suRecorrido`');
  for (const recorrido of recorridos) {
    const { id, pasos } = recorrido;
    const dibujos: string[] = [];
    try {
      for (const paso of pasos.keys()) {
        const dibujo = leido.enElPaso(id, paso);
        for (const nombre of repetidos(dibujo)) conDosIguales.add(nombre);
        dibujos.push(JSON.stringify(loQueSeVe(dibujo)));
      }
    } catch (error) {
      defectos.push(elError(error));
      continue;
    }
    if (cambiaDeEstado && dibuja(leido, id, pasos.length))
      defectos.push(
        `En «${id}» dibuja un paso ${String(pasos.length + 1)}, y tiene ${String(pasos.length)}: pásalo por \`suPaso\` o por \`suNumero\``,
      );
    const cambia = new Set(dibujos).size > 1;
    const motivo = motivos[id];
    if (cambia && motivo !== undefined) defectos.push(`En «${id}» sí cambia algo: quítalo de \`SIN_CAMBIO\``);
    if (!cambia && !esMotivo(motivo))
      defectos.push(`En «${id}» no cambia nada de un paso a otro, y \`SIN_CAMBIO\` no dice por qué`);
    const explicados = Object.keys(motivos).filter((nombre) => nombre.startsWith(`${id}/`));
    const quietos = explicados.length === 0 ? [] : pasosQuietos(modulo, leido, recorrido);
    for (const nombre of explicados) {
      if (!quietos.some((paso) => nombre === `${id}/${String(paso)}`))
        defectos.push(`En «${nombre}» sí cambia algo, o no hay tal paso: quítalo de \`SIN_CAMBIO\``);
    }
  }
  return [...defectos, ...[...conDosIguales].map((nombre) => `Hay dos sólidos que se llaman «${nombre}»`)];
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

/** De una lista con uno por paso, el que toca. Si no hay tantos es un error, por lo mismo que en `suRecorrido`. */
export function suPaso<Uno>(pasos: readonly Uno[], paso: number): Uno {
  const suyo = pasos[paso];
  if (suyo === undefined) throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)}`);
  return suyo;
}

/** Los pasos de un recorrido, tal como los cuenta su lámina. De uno que no tiene, ninguno. */
export const pasosDe = (
  { recorridos }: { readonly recorridos: readonly Recorrido[] },
  cual: string,
): readonly PasoDeRecorrido[] => recorridos.find(({ id }) => id === cual)?.pasos ?? [];

/** El número de un paso, para el montaje que los lleva por su número. Uno de más es un error, como en `suPaso`. */
export function suNumero(pasos: readonly unknown[], paso: number): number {
  suPaso(pasos, paso);
  return paso;
}
