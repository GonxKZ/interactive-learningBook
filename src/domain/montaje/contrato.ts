/**
 * Lo que exporta el `montaje.ts` de una lámina, para que se pueda levantar en su página y contar paso a paso.
 *
 *   montaje(estado)                   qué sólidos hay cuando está así
 *   REPOSO                            cómo está en el papel, antes de tocarla
 *   estadoDelPaso(recorrido, paso)    cómo está en cada paso de cada recorrido de `lamina.ts`, contados desde 0
 *   alMirar(pieza)                    cómo se queda al tocar una pieza, si no es como en el papel
 *   CONTAR[recorrido](números)        el recorrido entero con los números que ponga quien lee, si los puede cambiar
 *
 * El archivo lo comprueba al escribirse, con `satisfies EstadoDelPaso<Estado>` y `satisfies Contar<Estado>`. La lámina
 * que no cambia nunca exporta solo `montaje`.
 *
 * Contar algo es verlo ocurrir, y mover la cámara no lo es. Si en un recorrido no cambia nada de un paso a otro, hay que
 * decir por qué en `SIN_CAMBIO`. Desde dónde se mira cada paso no va aquí: va en `guion.ts`. Todo esto se comprueba con
 * todas las láminas en `pruebas/laminas/contrato.prueba.ts`.
 *
 * Señalar otra pieza tampoco es que ocurra algo. En las láminas que tienen `relatos.ts` cada paso cambia algo más que la
 * luz, o lo explica `SIN_CAMBIO` con el recorrido y el paso: `'un-fallo/3'`. Hay piezas en las que la luz es el dato, porque
 * encendidas conducen o guardan un 1. `LA_LUZ_ES` dice cuáles y qué quiere decir, y en esas cuenta. Todo eso lo mira
 * `relatos.prueba.ts`.
 */
import type { Entrada, PasoDeRecorrido, Recorrido } from '../anatomia/anatomia.ts';
import type { IdPieza } from '../compartido/identificadores.ts';
import { dicenLoMismo } from './igual.ts';
import { niveles } from './montaje.ts';
import type { Montaje, Solido } from './montaje.ts';

export type EstadoDelPaso<Estado> = (recorrido: string, paso: number) => Estado;

/** Un paso de un recorrido: de qué pieza se habla, qué se dice y cómo está el dibujo. */
export type PasoContado<Estado> = PasoDeRecorrido & { readonly estado: Estado };

/** Un recorrido entero. Los pasos y el dibujo salen juntos, así que lo que se lee es lo que se ve. */
export interface Contado<Estado> {
  readonly titulo: string;
  readonly pasos: readonly [PasoContado<Estado>, PasoContado<Estado>, ...PasoContado<Estado>[]];
}

/** Por el nombre de cada recorrido con entradas, quien lo cuenta con los números que se le den. */
export type Contar<Estado> = Readonly<Record<string, (con: never) => Contado<Estado>>>;

/** Los números que ha puesto quien lee, por el nombre de su entrada. */
export type Puestos = Readonly<Record<string, number>>;

/** Los números con los que se cuenta un recorrido mientras nadie los cambie. */
export const losDelLibro = (entradas: readonly Entrada[]): Puestos =>
  Object.fromEntries(entradas.map(({ id, alEmpezar }) => [id, alEmpezar]));

/** Todas las maneras de poner cada número en uno de sus dos límites o en el del libro. */
export const enLosLimites = (entradas: readonly Entrada[]): readonly Puestos[] =>
  entradas.reduce<readonly Puestos[]>(
    (hechas, { id, desde, hasta, alEmpezar }) =>
      hechas.flatMap((con) =>
        [...new Set([desde, alEmpezar, hasta])].map((numero) => ({ ...con, [id]: numero })),
      ),
    [{}],
  );

/** Un recorrido contado, como va en `lamina.ts`: lo que se dice, sin el dibujo. */
export function comoRecorrido(
  id: string,
  { titulo, pasos: [uno, otro, ...mas] }: Contado<unknown>,
): Recorrido {
  return { id, titulo, pasos: [loQueDice(uno), loQueDice(otro), ...mas.map(loQueDice)] };
}

/** Por qué no cambia nada en un recorrido, por su nombre, o en uno de sus pasos: `leer/3`. */
export type SinCambio = Readonly<Record<string, string>>;

/** Las piezas en las que la luz es el dato, y qué quiere decir que se enciendan. */
export type LaLuzEs = Readonly<Record<string, string>>;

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

/** Un recorrido contado con otros números. */
export interface OtraCuenta {
  readonly titulo: string;
  readonly pasos: readonly PasoDeRecorrido[];
  /** Cómo queda el dibujo en cada paso. Se monta al pedirlo: hacerlos todos a la vez se nota al cambiar un número. */
  readonly enElPaso: (paso: number) => Montaje;
}

/** Un montaje ya leído: cómo está en el papel y en cada paso. */
export interface MontajeLeido {
  readonly enReposo: Montaje;
  /** El mismo paso da siempre el mismo objeto: el motor no recorre dos veces una lista de sólidos que ya tiene. */
  readonly enElPaso: (recorrido: string, paso: number) => Montaje;
  /** Cómo se queda al tocar una pieza. Si falta, como en el papel. */
  readonly alMirar?: (pieza: IdPieza) => Montaje;
  /** Por el nombre de cada recorrido en el que se pueden cambiar los números, quien lo cuenta con otros. */
  readonly contar?: Readonly<Record<string, (con: Puestos) => OtraCuenta>>;
}

const esPasoContado = (algo: unknown): algo is PasoContado<unknown> =>
  esObjeto(algo) &&
  typeof algo['pieza'] === 'string' &&
  typeof algo['texto'] === 'string' &&
  algo['estado'] !== undefined;

const esContado = (algo: unknown): algo is Contado<unknown> =>
  esObjeto(algo) &&
  typeof algo['titulo'] === 'string' &&
  Array.isArray(algo['pasos']) &&
  algo['pasos'].every(esPasoContado);

/** Lo que se dice en un paso, sin el dibujo. */
const loQueDice = ({ estado: _, ...dice }: PasoContado<unknown>): PasoDeRecorrido => dice;

/** Lee lo que exporta un `montaje.ts`. Si no cumple, el error dice qué le falta. */
export function leerMontaje(modulo: Exportado): MontajeLeido {
  const { montaje, REPOSO, estadoDelPaso, alMirar, CONTAR } = modulo;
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
  if (alMirar !== undefined && !esFuncion(alMirar))
    throw new TypeError('`alMirar` es una función: de una pieza, el estado en el que se queda al tocarla');
  if (CONTAR !== undefined && !esObjeto(CONTAR))
    throw new TypeError('`CONTAR` es un objeto con una función por recorrido');
  const hechos = new Map<string, Montaje>();
  const unaVez = (cual: string, estado: () => unknown): Montaje => {
    const hecho = hechos.get(cual) ?? comprobado(montaje(estado()), cual);
    hechos.set(cual, hecho);
    return hecho;
  };
  const conOtros =
    (recorrido: string, cuenta: unknown) =>
    (con: Puestos): OtraCuenta => {
      const cual = `«${recorrido}» con ${JSON.stringify(con)}`;
      const contado = esFuncion(cuenta) ? cuenta(con) : undefined;
      if (!esContado(contado)) throw new TypeError(`\`CONTAR\` no dice el título y los pasos de ${cual}`);
      const { titulo, pasos } = contado;
      const montados = new Map<number, Montaje>();
      return {
        titulo,
        pasos: pasos.map(loQueDice),
        enElPaso: (paso) => {
          const hecho =
            montados.get(paso) ??
            comprobado(montaje(suPaso(pasos, paso).estado), `en el paso ${String(paso + 1)} de ${cual}`);
          montados.set(paso, hecho);
          return hecho;
        },
      };
    };
  return {
    enReposo: comprobado(montaje(REPOSO), 'en `REPOSO`'),
    enElPaso: (recorrido, paso) =>
      unaVez(`en el paso ${String(paso + 1)} de «${recorrido}»`, () => estadoDelPaso(recorrido, paso)),
    ...(alMirar !== undefined && {
      alMirar: (pieza: IdPieza) => unaVez(`al mirar «${pieza}»`, () => alMirar(pieza)),
    }),
    ...(CONTAR !== undefined && {
      contar: Object.fromEntries(
        Object.entries(CONTAR).map(([recorrido, cuenta]) => [recorrido, conOtros(recorrido, cuenta)]),
      ),
    }),
  };
}

const elError = (error: unknown): string => (error instanceof Error ? error.message : String(error));

const esMotivo = (algo: unknown): boolean => typeof algo === 'string' && algo.trim() !== '';

/**
 * Un sólido sin lo que no se ve: de qué pieza es y el número de edición de sus listas. Las listas se escriben enteras,
 * porque es en ellas donde se ve si algo ha cambiado.
 */
function loQueSeVeDe(solido: Solido): Exportado {
  const { copias } = solido;
  return {
    ...solido,
    luz: solido.luz ?? 0,
    pieza: '',
    ejemplar: '',
    ...(solido.forma === 'nube' && { puntos: solido.puntos.join(), edicion: 0 }),
    ...(copias !== undefined && { copias: { ...copias, luces: copias.luces?.join(), edicion: 0 } }),
  };
}

/**
 * Y sin lo que solo lo señala: su luz y, en un hilo, lo gordo que es. Con el hilo engorda la bola de su punta. Las luces de
 * muchos iguales también señalan, menos en un vaso, donde dicen lo lleno que está cada uno.
 */
function sinSenalar(solido: Solido): Exportado {
  const { copias } = solido;
  const apagado: Exportado = {
    ...loQueSeVeDe(solido),
    luz: 0,
    ...(copias !== undefined && solido.forma !== 'vaso' && { copias: { ...copias, luces: '', edicion: 0 } }),
  };
  if (solido.forma === 'hilo') return { ...apagado, radio: 0 };
  return solido.forma === 'esfera' && /\/(?:punta|codo-\d+)$/u.test(solido.id)
    ? { ...apagado, en: 0, mide: 0 }
    : apagado;
}

/** Lo que hay en un montaje, sin la cámara, con cada sólido como lo escriba `decir`. */
const loQueHay = (
  { pose: _, solidos, dentro, ...resto }: Montaje,
  decir: (uno: Solido) => Exportado,
): unknown => ({
  ...resto,
  solidos: solidos.map(decir),
  dentro: dentro === undefined ? undefined : { ...dentro, montaje: loQueHay(dentro.montaje, decir) },
});

/** Lo que se ve, puesto en un texto: así se comparan dos montajes. */
const comoSeVe = (montaje: Montaje): string => JSON.stringify(loQueHay(montaje, loQueSeVeDe));

const tablaDe = (modulo: Exportado, nombre: 'SIN_CAMBIO' | 'LA_LUZ_ES'): Exportado => {
  const tabla = modulo[nombre];
  return esObjeto(tabla) ? tabla : {};
};

/** Los pasos en los que todo está como en el anterior y solo se señala otra cosa. Se cuentan desde 1. */
function pasosQuietos(
  modulo: Exportado,
  { enElPaso }: MontajeLeido,
  recorrido: Recorrido,
): readonly number[] {
  const { id, pasos } = recorrido;
  const luces = tablaDe(modulo, 'LA_LUZ_ES');
  const decir = (uno: Solido): Exportado =>
    esMotivo(luces[uno.pieza ?? '']) ? loQueSeVeDe(uno) : sinSenalar(uno);
  const dibujos = pasos.map((_, paso) => loQueHay(enElPaso(id, paso), decir));
  return dibujos.flatMap((dibujo, paso) =>
    paso > 0 && dicenLoMismo(dibujos[paso - 1], dibujo) ? [paso + 1] : [],
  );
}

/** Los pasos en los que no ocurre nada y nadie dice por qué, con el nombre que llevarían en `SIN_CAMBIO`: `leer/3`. */
export function pasosSinMotivo(modulo: Exportado, recorridos: readonly Recorrido[]): readonly string[] {
  const [leido, motivos] = [leerMontaje(modulo), tablaDe(modulo, 'SIN_CAMBIO')];
  return recorridos
    .filter(({ id }) => !esMotivo(motivos[id]))
    .flatMap((recorrido) =>
      pasosQuietos(modulo, leido, recorrido).map((paso) => `${recorrido.id}/${String(paso)}`),
    )
    .filter((cual) => !esMotivo(motivos[cual]));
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

/** Lo que falla en un recorrido contado con otros números. Tiene que servir igual que los que están escritos. */
function defectosDeOtraCuenta(id: string, con: Puestos, { pasos, enElPaso }: OtraCuenta): readonly string[] {
  const cual = `En «${id}» con ${JSON.stringify(con)}`;
  const montajes = pasos.map((_, paso) => enElPaso(paso));
  return [
    ...(pasos.length < 2 ? [`${cual} hay menos de dos pasos`] : []),
    ...(new Set(montajes.map(comoSeVe)).size < 2 ? [`${cual} no cambia nada de un paso a otro`] : []),
    ...[...new Set(montajes.flatMap(repetidos))].map(
      (nombre) => `${cual} hay dos sólidos que se llaman «${nombre}»`,
    ),
  ];
}

/** Lo que falta para poder contar un recorrido con otros números, y que con los del libro salga lo del libro. */
function defectosDeContar(
  { contar = {}, enElPaso }: MontajeLeido,
  { id, titulo, pasos, entradas }: Recorrido,
): readonly string[] {
  const suya = contar[id];
  if (entradas === undefined)
    return suya === undefined ? [] : [`\`CONTAR\` cuenta «${id}», que en \`lamina.ts\` no tiene entradas`];
  if (suya === undefined)
    return [`En «${id}» se pueden cambiar los números, y \`CONTAR\` no dice cómo se cuenta`];
  const conLosDelLibro = suya(losDelLibro(entradas));
  const [suyos, delLibro] = [
    conLosDelLibro.pasos.map((_, paso) => comoSeVe(conLosDelLibro.enElPaso(paso))),
    pasos.map((_, paso) => comoSeVe(enElPaso(id, paso))),
  ];
  return [
    ...(JSON.stringify([conLosDelLibro.titulo, conLosDelLibro.pasos]) === JSON.stringify([titulo, pasos])
      ? []
      : [`En «${id}», \`CONTAR\` con los números del libro no dice lo mismo que \`lamina.ts\``]),
    ...(JSON.stringify(suyos) === JSON.stringify(delLibro)
      ? []
      : [`En «${id}», \`CONTAR\` con los números del libro no dibuja lo mismo que \`estadoDelPaso\``]),
    ...enLosLimites(entradas).flatMap((con) => defectosDeOtraCuenta(id, con, suya(con))),
  ];
}

/** Lo que falla, o el error que da al buscarlo. */
function loQueFalla(buscar: () => readonly string[]): readonly string[] {
  try {
    return buscar();
  } catch (error) {
    return [elError(error)];
  }
}

/**
 * Lo que le falta a un montaje para poder contar los recorridos de su lámina, y para que se puedan tocar sus piezas, en
 * frases que dicen qué hacer.
 */
export function defectosDelMontaje(
  modulo: Exportado,
  recorridos: readonly Recorrido[],
  piezas: readonly IdPieza[] = [],
): readonly string[] {
  let leido: MontajeLeido;
  try {
    leido = leerMontaje(modulo);
  } catch (error) {
    return [elError(error)];
  }
  const motivos = tablaDe(modulo, 'SIN_CAMBIO');
  const defectos = Object.keys(motivos)
    .filter((nombre) => !recorridos.some(({ id }) => nombre === id || nombre.startsWith(`${id}/`)))
    .map((nombre) => `\`SIN_CAMBIO\` explica «${nombre}», que no es ningún recorrido`);
  const conDosIguales = new Set(repetidos(leido.enReposo));
  const dibujadas = new Set(
    niveles(leido.enReposo).flatMap(({ solidos }) => solidos.map(({ pieza }) => pieza)),
  );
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
        for (const { solidos } of niveles(dibujo)) for (const { pieza } of solidos) dibujadas.add(pieza);
        dibujos.push(comoSeVe(dibujo));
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
  if (typeof modulo['LA_LUZ_ES'] === 'string')
    defectos.push(
      '`LA_LUZ_ES` es una tabla: en qué piezas la luz es el dato, y qué quiere decir en cada una',
    );
  for (const [pieza, motivo] of Object.entries(tablaDe(modulo, 'LA_LUZ_ES'))) {
    if (!dibujadas.has(pieza)) defectos.push(`\`LA_LUZ_ES\` habla de «${pieza}», que no está en el dibujo`);
    if (!esMotivo(motivo)) defectos.push(`\`LA_LUZ_ES\` no dice qué es la luz de «${pieza}»`);
  }
  for (const recorrido of recorridos) defectos.push(...loQueFalla(() => defectosDeContar(leido, recorrido)));
  for (const nombre of Object.keys(leido.contar ?? {}))
    if (!recorridos.some(({ id }) => id === nombre))
      defectos.push(`\`CONTAR\` cuenta «${nombre}», que no es ningún recorrido`);
  const { alMirar } = leido;
  if (alMirar !== undefined)
    for (const pieza of piezas)
      defectos.push(
        ...loQueFalla(() => {
          for (const nombre of repetidos(alMirar(pieza))) conDosIguales.add(nombre);
          return [];
        }),
      );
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
