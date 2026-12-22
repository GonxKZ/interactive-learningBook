/**
 * Cómo está un montaje en cada paso de sus recorridos.
 *
 * Cada `montaje.ts` exporta una función que va de un estado a unos sólidos, y sus estados con el nombre que mejor los
 * explica. Aquí se busca, entre lo que exporta, el que toca en cada paso. Hay cuatro maneras de decirlo:
 *
 *   `estadoDelPaso(recorrido, paso)`     lo calcula el propio montaje
 *   `{ recorrido, paso }`                el estado es el paso
 *   `PASOS[recorrido][paso]`             una tabla con todos
 *   `DE_AQUI_A_ALLI[paso]`               una lista por recorrido, que se llama como él
 *
 * El montaje que no lo dice de ninguna se queda como está en reposo, y al contarlo solo se mueve la cámara.
 */
import type { Montaje } from '../montaje/montaje.ts';

/** Lo que exporta un `montaje.ts`. */
export type Modulo = Readonly<Record<string, unknown>>;

interface Camino {
  readonly id: string;
  readonly pasos: { readonly length: number };
}

export interface Dibujo {
  readonly enReposo: Montaje;
  /** Los recorridos en los que cambia algo de un paso a otro. */
  readonly cambian: ReadonlySet<string>;
  readonly enElPaso: (recorrido: string, paso: number) => Montaje;
}

type Funcion = (dato: unknown, otro?: unknown) => unknown;

const esFuncion = (algo: unknown): algo is Funcion => typeof algo === 'function';
const esObjeto = (algo: unknown): algo is Modulo =>
  typeof algo === 'object' && algo !== null && !Array.isArray(algo);
const esLista = (algo: unknown): algo is readonly unknown[] => Array.isArray(algo);
const esMontaje = (algo: unknown): algo is Montaje =>
  esObjeto(algo) && typeof algo['metros'] === 'number' && esLista(algo['solidos']) && esObjeto(algo['pose']);

/** El nombre que lleva el estado en reposo, según lo que guarde el montaje. */
const EN_REPOSO = [
  'INICIAL',
  'EN_REPOSO',
  'EN_CALMA',
  'AL_ARRANCAR',
  'ENCENDIDA',
  'VACIA',
  'GUARDA_UN_CERO',
  'GUARDA_UN_UNO',
] as const;
const TABLAS = ['PASOS', 'RECORRIDOS', 'HISTORIAS'] as const;
/** Sin nada señalado: el reposo de los mapas, que solo dicen qué se señala. */
const SIN_SENALAR: Modulo = { ordenador: null, chip: null, direccion: null };

const enMayusculas = (recorrido: string): string => recorrido.replaceAll('-', '_').toUpperCase();

/** Una lista de números en un mapa son las direcciones por las que se pasa. */
const comoEstado = (algo: unknown): unknown =>
  typeof algo === 'number' || algo === null ? { direccion: algo } : algo;

function enTabla(modulo: Modulo, recorrido: string): readonly unknown[] | null {
  for (const nombre of TABLAS) {
    const tabla = modulo[nombre];
    const suya = esObjeto(tabla) ? tabla[recorrido] : undefined;
    if (esLista(suya)) return suya.map(comoEstado);
  }
  return null;
}

/** Las listas de estados que exporta un montaje: las que tienen en cada puesto lo mismo que el reposo. */
function listasDeEstados(modulo: Modulo, reposo: Modulo): ReadonlyMap<string, readonly unknown[]> {
  const datos = Object.keys(reposo);
  const deEstados = (lista: readonly unknown[]): boolean =>
    lista.length > 0 && lista.every((uno) => esObjeto(uno) && datos.every((dato) => dato in uno));
  return new Map(
    Object.entries(modulo).flatMap(([nombre, lista]) =>
      esLista(lista) && deEstados(lista) ? [[nombre, lista]] : [],
    ),
  );
}

/**
 * La lista de un recorrido lleva su nombre. Si a una lámina le quedan un recorrido y una lista por juntar, y miden lo
 * mismo, van juntos. Con más de uno no se adivina: dos caminos de cinco pasos no tienen por qué contar lo mismo.
 */
function enLista(
  modulo: Modulo,
  reposo: Modulo,
  caminos: readonly Camino[],
  recorrido: string,
): readonly unknown[] | null {
  const listas = listasDeEstados(modulo, reposo);
  const suya = listas.get(enMayusculas(recorrido));
  if (suya !== undefined) return suya;
  const nombres = new Set(caminos.map(({ id }) => enMayusculas(id)));
  const [camino, ...otros] = caminos.filter(({ id }) => !listas.has(enMayusculas(id)));
  const [lista, ...otras] = [...listas].filter(([nombre]) => !nombres.has(nombre)).map(([, una]) => una);
  if (otros.length > 0 || otras.length > 0) return null;
  return lista !== undefined && lista.length === camino?.pasos.length ? lista : null;
}

/** El estado de cada paso de un recorrido, o `null` si el montaje no lo dice. */
function estadosDe(
  modulo: Modulo,
  reposo: unknown,
  caminos: readonly Camino[],
  { id, pasos }: Camino,
): readonly unknown[] | null {
  const { estadoDelPaso } = modulo;
  const todos = Array.from({ length: pasos.length }, (_, paso) => paso);
  if (esFuncion(estadoDelPaso)) return todos.map((paso) => estadoDelPaso(id, paso));
  if (!esObjeto(reposo)) return null;
  if ('recorrido' in reposo && 'paso' in reposo)
    return todos.map((paso) => ({ ...reposo, recorrido: id, paso }));
  return enTabla(modulo, id) ?? enLista(modulo, reposo, caminos, id);
}

function reposoDe(modulo: Modulo, caminos: readonly Camino[]): unknown {
  for (const nombre of EN_REPOSO) if (modulo[nombre] !== undefined) return modulo[nombre];
  return (caminos[0] === undefined ? null : enTabla(modulo, caminos[0].id)?.[0]) ?? SIN_SENALAR;
}

/** La función que dibuja. Se llama `montaje`, salvo que la lámina le haya puesto el nombre de lo que enseña. */
function queDibuja(modulo: Modulo, reposo: unknown): ((estado: unknown) => Montaje) | null {
  for (const algo of [modulo['montaje'], ...Object.values(modulo)]) {
    if (esMontaje(algo)) return () => algo;
    if (!esFuncion(algo) || !esMontaje(algo(reposo))) continue;
    return (estado) => {
      const hecho = algo(estado);
      if (!esMontaje(hecho)) throw new TypeError('Lo que se dibuja en un paso no es un montaje');
      return hecho;
    };
  }
  return null;
}

/** Lee un `montaje.ts`. Cada paso se monta una vez: donde nada cambia, los sólidos son los mismos objetos. */
export function leerMontaje(modulo: Modulo, caminos: readonly Camino[]): Dibujo | null {
  const reposo = reposoDe(modulo, caminos);
  const dibujar = queDibuja(modulo, reposo);
  if (dibujar === null) return null;
  const enReposo = dibujar(reposo);
  const estados = new Map(
    caminos.flatMap((camino) => {
      const suyos = estadosDe(modulo, reposo, caminos, camino);
      return suyos === null ? [] : [[camino.id, suyos] as const];
    }),
  );
  const hechos = new Map<string, Montaje>();
  return {
    enReposo,
    cambian: new Set(estados.keys()),
    enElPaso: (recorrido, paso) => {
      const estado = estados.get(recorrido)?.[paso];
      if (estado === undefined) return enReposo;
      const clave = `${recorrido}/${String(paso)}`;
      const hecho = hechos.get(clave) ?? dibujar(estado);
      hechos.set(clave, hecho);
      return hecho;
    },
  };
}
