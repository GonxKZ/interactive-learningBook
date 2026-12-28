/** La función compilada: dónde está cada trozo y por dónde pasa el procesador con un pedido. */
import { GRABADO } from './grabado.ts';
import { claveDe, COSAS } from './perfil.ts';
import type { Cosa, Pedido, Perfil } from './perfil.ts';

/** Lo que se hace con todos los pedidos, o la cosa que tiene que pasar para que se haga. */
export type Zona = 'todos' | Cosa;
export type Parte = 'seguida' | 'aparte';

export interface Sitio {
  readonly parte: Parte;
  readonly byte: number;
}

export interface Trozo extends Sitio {
  readonly zona: Zona;
  readonly mide: number;
}

export type Cuando = 'siempre' | Cosa | `no-${Cosa}`;

export interface Salto {
  /** Lo que hay justo después de la instrucción que salta. */
  readonly detras: Sitio;
  readonly cuando: Cuando;
  /** `null` si es la vuelta a quien llamó. */
  readonly adonde: Sitio | null;
}

export interface Funcion {
  readonly trozos: readonly Trozo[];
  readonly saltos: readonly Salto[];
}

const sitio = (escrito: string): Sitio =>
  escrito.startsWith('a')
    ? { parte: 'aparte', byte: Number(escrito.slice(1)) }
    : { parte: 'seguida', byte: Number(escrito) };

const esCosa = (texto: string): texto is Cosa => COSAS.some((cosa) => cosa === texto);

function leerTrozo(escrito: string): Trozo {
  const [, zona = '', donde = '', mide = ''] = /^(\w+):(a?\d+)\+(\d+)$/u.exec(escrito) ?? [];
  return { ...sitio(donde), zona: esCosa(zona) ? zona : 'todos', mide: Number(mide) };
}

function leerCuando(escrito: string): Cuando {
  const cosa = escrito.replace(/^no-/u, '');
  if (!esCosa(cosa)) return 'siempre';
  return escrito === cosa ? cosa : `no-${cosa}`;
}

function leerSalto(escrito: string): Salto {
  const [, detras = '', cuando = '', adonde = ''] = /^(a?\d+):([\w-]+)>(\w+)$/u.exec(escrito) ?? [];
  return {
    detras: sitio(detras),
    cuando: leerCuando(cuando),
    adonde: adonde === 'fin' ? null : sitio(adonde),
  };
}

/** Lo que dejó GCC con ese perfil, o sin ninguno. */
export function compilada(perfil: Perfil | null): Funcion {
  const [trozos, saltos] = GRABADO[claveDe(perfil)];
  return { trozos: trozos.split(' ').map(leerTrozo), saltos: saltos.split(' ').map(leerSalto) };
}

export function seDa(cuando: Cuando, pedido: Pedido): boolean {
  if (cuando === 'siempre') return true;
  const cosa = COSAS.find((una) => cuando.endsWith(una));
  return cosa !== undefined && pedido[cosa] !== cuando.startsWith('no-');
}

/** Lo que se ejecuta seguido, y el salto con el que se acaba. */
export interface Tramo {
  readonly desde: Sitio;
  readonly salto: Salto;
}

export const PRINCIPIO: Sitio = { parte: 'seguida', byte: 0 };

/** Desde un sitio, hasta el primer salto que se dé con ese pedido. */
export function tramoDesde({ saltos }: Funcion, desde: Sitio, pedido: Pedido): Tramo | null {
  const salto = saltos.find(
    ({ detras, cuando }) => detras.parte === desde.parte && detras.byte > desde.byte && seDa(cuando, pedido),
  );
  return salto === undefined ? null : { desde, salto };
}

export const mideTramo = ({ desde, salto }: Tramo): number => salto.detras.byte - desde.byte;

/** Lo que cabe en una línea de la caché. */
export const LINEA = 64;

/** Las líneas de la caché por las que pasa un tramo, cada una con su nombre. */
export function lineasDe({ desde, salto }: Tramo): readonly string[] {
  const [primera, ultima] = [Math.floor(desde.byte / LINEA), Math.floor((salto.detras.byte - 1) / LINEA)];
  return Array.from({ length: ultima - primera + 1 }, (_, cual) => `${desde.parte}/${primera + cual}`);
}

export const lineasDeTodos = (tramos: readonly Tramo[]): readonly string[] => [
  ...new Set(tramos.flatMap(lineasDe)),
];

/** Los saltos dados. La vuelta a quien llamó no cuenta, que hay una con cualquier disposición. */
export const saltosDe = (tramos: readonly Tramo[]): number =>
  tramos.filter(({ salto }) => salto.adonde !== null).length;

/** El camino entero de un pedido. */
export function caminoDe(funcion: Funcion, pedido: Pedido): readonly Tramo[] {
  const tramos: Tramo[] = [];
  let desde: Sitio | null = PRINCIPIO;
  while (desde !== null) {
    const tramo: Tramo | null = tramoDesde(funcion, desde, pedido);
    if (tramo === null) return tramos;
    tramos.push(tramo);
    desde = tramo.salto.adonde;
  }
  return tramos;
}
