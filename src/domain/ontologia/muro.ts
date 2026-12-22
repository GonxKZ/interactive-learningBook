/**
 * Un muro hecho con unas cuantas palabras del libro: cada piedra es una y descansa en otra que hace falta para
 * entenderla. Si se quita una, se caen las que tiene encima.
 *
 * Que sea verdad depende de cuáles se elijan. Una palabra suele necesitar varias, y en el muro solo se apoya en
 * una: si otra de las que necesita estuviera en otro sitio, al quitarla tendría que caerse y no se caería. Por
 * eso solo entra si todas las que necesita y están en el muro quedan debajo de ella.
 */
import type { IdTermino } from '../compartido/identificadores.ts';
import type { Red } from './red.ts';

export interface Piedra {
  readonly id: IdTermino;
  /** La piedra en la que descansa, o null si está en el suelo. */
  readonly sobre: IdTermino | null;
  /** 0 es la de abajo. */
  readonly fila: number;
  readonly desde: number;
  readonly hasta: number;
}

export interface Obra {
  /** Lo que ocupa una palabra escrita, con su aire a los lados. */
  readonly ancho: (id: IdTermino) => number;
  readonly total: number;
  readonly filas: number;
  /** Cuántas piedras hay en el suelo, si las palabras dan para tanto. */
  readonly cimientos: number;
}

/** Una piedra no se estira más que esto para tapar la de debajo: se ve mejor un hueco. */
const ESTIRON = 1.6;

const cuantas = (red: Red, id: IdTermino): number => red.despues(id).length;

/** Las que más sostienen, sin repetir: dos que sostienen casi lo mismo no dejarían sitio a sus piedras. */
function elegirCimientos(red: Red, { ancho, total, cimientos }: Obra): readonly IdTermino[] {
  const elegidas: IdTermino[] = [];
  const sostenidas = new Set<IdTermino>();
  let queda = total;
  while (elegidas.length < cimientos) {
    const nuevas = (id: IdTermino): number => red.despues(id).filter((otra) => !sostenidas.has(otra)).length;
    const [mejor] = red.palabras
      .filter((id) => !elegidas.includes(id) && red.necesita(id).length === 0 && ancho(id) <= queda)
      .toSorted((a, b) => nuevas(b) - nuevas(a));
    if (mejor === undefined || nuevas(mejor) === 0) break;
    elegidas.push(mejor);
    queda -= ancho(mejor);
    for (const otra of red.despues(mejor)) sostenidas.add(otra);
  }
  return elegidas;
}

export function levantarMuro(red: Red, obra: Obra): readonly Piedra[] {
  const cimientos = elegirCimientos(red, obra);
  /** Cada una, con la que tiene debajo. */
  const debajo = new Map<IdTermino, IdTermino | null>(cimientos.map((id) => [id, null]));

  const hastaElSuelo = (id: IdTermino): readonly IdTermino[] => {
    const camino: IdTermino[] = [];
    for (let una: IdTermino | null = id; una !== null; una = debajo.get(una) ?? null) camino.push(una);
    return camino;
  };
  const encima = (id: IdTermino | null): readonly IdTermino[] =>
    [...debajo].flatMap(([otra, suya]) => (suya === id ? [otra] : []));
  const ocupa = (id: IdTermino): number =>
    Math.max(
      obra.ancho(id),
      encima(id).reduce((suma, otra) => suma + ocupa(otra), 0),
    );
  const cabe = (): boolean => cimientos.reduce((suma, id) => suma + ocupa(id), 0) <= obra.total;

  /** La pone encima de alguna de las que necesita, si no miente y si cabe. */
  function poner(id: IdTermino): boolean {
    const antes = new Set(red.antes(id));
    const despues = new Set(red.despues(id));
    if ([...debajo.keys()].some((otra) => despues.has(otra))) return false;
    const suyas = [...debajo.keys()].filter((otra) => antes.has(otra));
    for (const apoyo of red.necesita(id)) {
      if (!debajo.has(apoyo)) continue;
      const camino = hastaElSuelo(apoyo);
      if (camino.length >= obra.filas || suyas.some((otra) => !camino.includes(otra))) continue;
      debajo.set(id, apoyo);
      if (cabe()) return true;
      debajo.delete(id);
    }
    return false;
  }

  const porPeso = red.palabras.toSorted((a, b) => cuantas(red, b) - cuantas(red, a));
  let puesta = true;
  while (puesta) {
    puesta = false;
    for (const id of porPeso) if (!debajo.has(id) && poner(id)) puesta = true;
  }

  const piedras: Piedra[] = [];
  function colocar(ids: readonly IdTermino[], sobre: IdTermino | null, desde: number, hueco: number): void {
    const suma = ids.reduce((ancho, id) => ancho + ocupa(id), 0);
    if (suma === 0) return;
    const estiron = Math.min(hueco / suma, sobre === null ? Infinity : ESTIRON);
    let x = desde + (hueco - suma * estiron) / 2;
    for (const id of ids) {
      const ancho = ocupa(id) * estiron;
      piedras.push({ id, sobre, fila: hastaElSuelo(id).length - 1, desde: x, hasta: x + ancho });
      colocar(encima(id), id, x, ancho);
      x += ancho;
    }
  }
  colocar(cimientos, null, 0, obra.total);
  return piedras;
}

/** Las que se vienen abajo al quitar una, de abajo arriba. */
export function seCaen(muro: readonly Piedra[], id: IdTermino): readonly IdTermino[] {
  const caidas = new Set([id]);
  for (const piedra of muro.toSorted((a, b) => a.fila - b.fila))
    if (piedra.sobre !== null && caidas.has(piedra.sobre)) caidas.add(piedra.id);
  caidas.delete(id);
  return [...caidas];
}
