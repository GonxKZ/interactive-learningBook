/** Todo lo que el dibujo necesita saber de un paso, buscado una sola vez. */
import { asentar, bitDe, type Bit } from '#dominio/circuitos/conduccion.ts';
import { GND, VDD, type Nodo, type Red } from '#dominio/circuitos/red.ts';
import { redDe } from '#dominio/instrumentos/ins-mesa-de-puertas/circuito.ts';
import { PACIENCIA } from '#dominio/instrumentos/ins-mesa-de-puertas/piezas.ts';
import type { Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import { aspectoDe, corrientes, llegadas, mismoAspecto } from './corriente.ts';
import type { Aspecto, Llegada } from './corriente.ts';
import type { Plano } from './geometria.ts';
import type { Punto, Ramal } from './rutas.ts';

export interface Cambio {
  readonly antes: Aspecto;
  /** Qué parte del paso tarda en llegarle lo nuevo. */
  readonly tramo: readonly [number, number];
  readonly por: string | null;
}

export interface Mirada {
  readonly estado: Estado;
  readonly red: Red;
  readonly cambios: ReadonlyMap<Nodo, Cambio>;
  readonly pasa: ReadonlyMap<string, number>;
  readonly pasaba: ReadonlyMap<string, number>;
  /** En qué parte del paso se mueve lo último: hasta entonces corre lo que corría. */
  readonly alFinal: number;
  /** Hilos de la mesa que aún van a cambiar si nadie toca nada. */
  readonly pendientes: ReadonlySet<Nodo>;
}

/** Los cambios de un paso se ven dentro de esta parte de él: al final hay un momento para mirarlo quieto. */
const SE_VE = [0.05, 0.85] as const;

export function mirar(estado: Estado, anterior: Estado | null): Mirada {
  const red = redDe(estado);
  const pasa = corrientes(red, estado.lecturas, estado.averias);
  const mismaRed = anterior !== null && redDe(anterior) === red;
  const pendientes = porAsentar(estado, red);
  if (!mismaRed) return { estado, red, cambios: new Map(), pasa, pasaba: new Map(), alFinal: 0, pendientes };
  const distintos = red.nodos.filter(
    (nodo) => !mismoAspecto(aspectoDe(anterior.lecturas[nodo]), aspectoDe(estado.lecturas[nodo])),
  );
  const caminos: ReadonlyMap<Nodo, Llegada> =
    distintos.length === 0
      ? new Map()
      : llegadas(red, { antes: anterior.lecturas, ahora: estado.lecturas }, estado.averias);
  const saltosDe = (nodo: Nodo): number => caminos.get(nodo)?.saltos ?? 1;
  const turnos = [...new Set(distintos.map(saltosDe))].sort((uno, otro) => uno - otro);
  const [principio, final] = SE_VE;
  const cada = (final - principio) / Math.max(1, turnos.length);
  return {
    estado,
    red,
    pasa,
    pasaba: corrientes(red, anterior.lecturas, anterior.averias),
    alFinal: distintos.length === 0 ? 0 : final,
    pendientes,
    cambios: new Map(
      distintos.map((nodo) => {
        const desde = principio + cada * turnos.indexOf(saltosDe(nodo));
        const cambio: Cambio = {
          antes: aspectoDe(anterior.lecturas[nodo]),
          tramo: [desde, desde + cada],
          por: caminos.get(nodo)?.por ?? null,
        };
        return [nodo, cambio];
      }),
    ),
  };
}

/** Los hilos que no tienen todavía lo que tendrán cuando el circuito se quede quieto. */
function porAsentar(estado: Estado, red: Red): ReadonlySet<Nodo> {
  if (estado.quieto) return new Set();
  const { lecturas } = asentar(red, estado.entradas, estado.lecturas, PACIENCIA, estado.averias);
  return new Set(red.nodos.filter((nodo) => bitDe(lecturas[nodo]) !== bitDe(estado.lecturas[nodo])));
}

export const conRuta = (ruta: string, dentro: string): string => (ruta === '' ? dentro : `${ruta}/${dentro}`);

/** El hilo al que pertenece un terminal de un tablero, esté en la mesa o dentro de una caja. */
export function nodoEn({ red }: Mirada, ruta: string, terminal: string): Nodo {
  if (terminal === VDD || terminal === GND) return terminal;
  const completo = conRuta(ruta, terminal);
  return red.nodoDe[completo] ?? completo;
}

export interface HiloEnTablero {
  readonly nodo: Nodo;
  readonly ramales: readonly Ramal[];
  readonly tomas: readonly { readonly terminal: string; readonly en: Punto }[];
}

/** Los hilos de un tablero, cada uno con sus cables y con las tomas en las que acaba. */
export function hilosDe(mirada: Mirada, ruta: string, plano: Plano): readonly HiloEnTablero[] {
  const tomas = [
    ...[...plano.entradas, ...plano.salidas].map(({ nombre, en }) => ({ terminal: nombre, en })),
    ...plano.piezas.flatMap(({ puesta, tomas: suyas }) =>
      suyas.map(({ terminal, en }) => ({ terminal: `${puesta.id}/${terminal}`, en })),
    ),
  ];
  const ramales = Map.groupBy(plano.ramales, ({ id }) => nodoEn(mirada, ruta, id.split(' ')[0] ?? ''));
  const porNodo = Map.groupBy(tomas, ({ terminal }) => nodoEn(mirada, ruta, terminal));
  // Los que bajan de los carriles van debajo de los demás.
  const dePila = [VDD, GND].filter((nodo) => ramales.has(nodo) || porNodo.has(nodo));
  return [...new Set([...dePila, ...ramales.keys(), ...porNodo.keys()])].map((nodo) => ({
    nodo,
    ramales: ramales.get(nodo) ?? [],
    tomas: porNodo.get(nodo) ?? [],
  }));
}

/** Por qué toma le ha llegado a un hilo lo que tiene, vista desde este tablero. */
export function origenDe(mirada: Mirada, ruta: string, { nodo, tomas }: HiloEnTablero): Punto | null {
  const por = mirada.cambios.get(nodo)?.por ?? null;
  const prefijo = ruta === '' ? '' : `${ruta}/`;
  const deFuera = tomas.find(({ terminal }) => !terminal.includes('/'))?.en ?? null;
  if (por === null || !por.startsWith(prefijo)) return deFuera;
  const pieza = por.slice(prefijo.length).split('/')[0] ?? '';
  return tomas.find(({ terminal }) => terminal.startsWith(`${pieza}/`))?.en ?? deFuera;
}

/** Lo que mete en el hilo cada una de sus tomas, si está pasando corriente. */
export function loQueEntra(
  { red }: Mirada,
  pasa: Mirada['pasa'],
  ruta: string,
  { nodo, tomas }: HiloEnTablero,
): readonly { readonly en: Punto; readonly cuanta: number }[] {
  if (pasa.size === 0) return [];
  const extremos = [...red.interruptores, ...red.resistencias];
  const deLasPiezas = tomas
    .filter(({ terminal }) => terminal.includes('/'))
    .map(({ terminal, en }) => {
      const [pieza = '', toma = ''] = terminal.split('/');
      const completa = conRuta(ruta, pieza);
      const directa = pasa.get(completa);
      if (directa !== undefined)
        return { en, cuanta: toma === 'arriba' ? -directa : toma === 'abajo' ? directa : 0 };
      let cuanta = 0;
      for (const { id, arriba, abajo } of extremos) {
        if (!id.startsWith(`${completa}/`)) continue;
        if (arriba === nodo) cuanta -= pasa.get(id) ?? 0;
        if (abajo === nodo) cuanta += pasa.get(id) ?? 0;
      }
      return { en, cuanta };
    });
  const [borde, otro] = tomas.filter(({ terminal }) => !terminal.includes('/'));
  if (borde === undefined || otro !== undefined || nodo === VDD || nodo === GND) return deLasPiezas;
  const falta = -deLasPiezas.reduce((suma, { cuanta }) => suma + cuanta, 0);
  return [...deLasPiezas, { en: borde.en, cuanta: falta }];
}

export const bitEn = ({ estado }: Mirada, nodo: Nodo): Bit | null => bitDe(estado.lecturas[nodo]);
