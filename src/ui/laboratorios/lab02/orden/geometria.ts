/** Las cuentas del dibujo de `lab02/orden`: el tablero de finales, el sitio de cada escritura y qué viaja. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { copiaDe } from '#dominio/laboratorios/lab02/coherencia/protocolo.ts';
import { responde, sePuedeLeer } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import {
  columnasDe,
  esperaAlBufer,
  finalDe,
  finalesImaginables,
  instruccionSiguiente,
  mismoFinal,
  registrosDe,
} from '#dominio/laboratorios/lab02/orden/modelo.ts';
import { enCodigoLaEscritura } from '#dominio/laboratorios/lab02/orden/textos.ts';
import type {
  Configuracion,
  Escritura,
  Estado,
  Instruccion,
  Valores,
} from '#dominio/laboratorios/lab02/orden/tipos.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const idDeEscritura = ({ nucleo, instruccion }: Escritura): IdPieza =>
  `escritura-${nucleo}-${instruccion}`;
export const idDeFinal = (valores: Valores): IdPieza => `finales/${valores.join('-')}`;

/** Las cuartillas que caben en cada búfer: las que escribe el programa que más escribe. */
export const puestosDe = ({ programas }: Configuracion): number =>
  Math.max(1, ...programas.map((programa) => programa.filter(({ tipo }) => tipo === 'escribir').length));

/** Si la siguiente instrucción de un núcleo no puede pasar porque le quedan escrituras en el búfer. */
export function estaParado({ configuracion, maquina }: Estado, nucleo: number): boolean {
  const siguiente = instruccionSiguiente(configuracion, maquina, nucleo);
  return siguiente !== null && esperaAlBufer(siguiente) && (maquina.nucleos[nucleo]?.bufer.length ?? 0) > 0;
}

const registroDe = (instruccion: Instruccion): string | null =>
  'registro' in instruccion ? instruccion.registro : null;

/** El registro que se ve al lado de cada instrucción. Si dos escriben en el mismo, va con la última. */
export function registroAlLado(programa: readonly Instruccion[], sitio: number): string | null {
  const suyo = programa[sitio] === undefined ? null : registroDe(programa[sitio]);
  if (suyo === null) return null;
  return programa.slice(sitio + 1).some((otra) => registroDe(otra) === suyo) ? null : suyo;
}

/** El sitio de un registro entre los de su núcleo. */
export const lugarDelRegistro = (programa: readonly Instruccion[], registro: string): number =>
  registrosDe(programa).indexOf(registro);

/** La última escritura que ha salido de un búfer, si es en la memoria donde está y no en una caché. */
export function clavadaEnLaMemoria({ maquina, caches }: Estado, variable: number): Escritura | null {
  const visible = maquina.visibles[variable] ?? null;
  if (visible === null || caches === null) return visible;
  return sePuedeLeer(copiaDe(caches, visible.nucleo, variable).estado) ? null : visible;
}

/** La misma, si está en la caché de este núcleo. */
export function clavadaEnLaCache(
  { maquina, caches }: Estado,
  nucleo: number,
  variable: number,
): Escritura | null {
  const visible = maquina.visibles[variable] ?? null;
  if (visible === null || caches === null || visible.nucleo !== nucleo) return null;
  return sePuedeLeer(copiaDe(caches, nucleo, variable).estado) ? visible : null;
}

/** Las escrituras que siguen en un búfer ajeno cuando alguien acaba de leer esa variable sin encontrarlas. */
export function lasQueNoHaVisto(anterior: Estado | null, { maquina, ronda }: Estado): readonly IdPieza[] {
  if (anterior === null || anterior.ronda !== ronda) return [];
  const quien = maquina.nucleos.findIndex(
    ({ hechas }, cual) => hechas !== anterior.maquina.nucleos[cual]?.hechas,
  );
  const hecha = quien === -1 ? null : instruccionSiguiente(anterior.configuracion, anterior.maquina, quien);
  if (hecha === null || (hecha.tipo !== 'leer' && hecha.tipo !== 'intercambiar')) return [];
  return maquina.nucleos.flatMap(({ bufer }, cual) =>
    cual === quien ? [] : bufer.filter(({ variable }) => variable === hecha.variable).map(idDeEscritura),
  );
}

// ---------------------------------------------------------------------------------------------------
// El tablero

export interface Tablero {
  /** Los nombres de lo que va en filas y de lo que va en columnas. */
  readonly nombres: readonly [string, string];
  /** Los valores de cada columna, escritos. */
  readonly columnas: readonly string[];
  readonly filas: readonly { readonly rotulo: string; readonly huecos: readonly Valores[] }[];
}

/** Por dónde se parte lo que cuenta para que el tablero salga lo más cuadrado posible, con más ancho que alto. */
function porDondeSeParte(cuantos: readonly number[]): number {
  const total = cuantos.reduce((producto, uno) => producto * uno, 1);
  let filas = 1;
  let corte = 0;
  for (const [lugar, uno] of cuantos.entries()) {
    if ((filas * uno) ** 2 > total) break;
    filas *= uno;
    corte = lugar + 1;
  }
  return corte;
}

/** Los finales imaginables en una rejilla: lo primero que cuenta va en filas y lo demás, en columnas. */
export function tableroDe(configuracion: Configuracion): Tablero {
  const cuenta = columnasDe(configuracion);
  const cuentan = cuenta.map(({ nombre }) => nombre);
  const mitad = porDondeSeParte(cuenta.map(({ valores }) => valores.length));
  const huecos = finalesImaginables(configuracion);
  const [enFila, enColumna] = [
    (valores: Valores) => valores.slice(0, mitad).join(' '),
    (valores: Valores) => valores.slice(mitad).join(' '),
  ];
  return {
    nombres: [cuentan.slice(0, mitad).join(' '), cuentan.slice(mitad).join(' ')],
    columnas: [...new Set(huecos.map(enColumna))],
    filas: [...new Set(huecos.map(enFila))].map((rotulo) => ({
      rotulo,
      huecos: huecos.filter((valores) => enFila(valores) === rotulo),
    })),
  };
}

/** En qué puesto se consiguió un final, desde 1, o 0 si todavía no. */
export const puestoDe = ({ conseguidos }: Estado, valores: Valores): number =>
  conseguidos.findIndex((uno) => mismoFinal(uno, valores)) + 1;

/** El final en el que ha acabado esta ronda, si ha acabado. */
export const finalDeLaRonda = ({ configuracion, maquina }: Estado): Valores | null =>
  finalDe(configuracion, maquina);

// ---------------------------------------------------------------------------------------------------
// Lo que viaja

type Tramo = readonly [number, number];
type Tramos = readonly [entero: Tramo, primero: Tramo, segundo: Tramo];
/** Si en el mismo paso acaba la ronda, lo demás se aprieta y queda sitio para ver caer la ficha. */
const SIN_FINAL: Tramos = [
  [0, 0.9],
  [0, 0.45],
  [0.5, 0.95],
];
const CON_FINAL: Tramos = [
  [0, 0.55],
  [0, 0.28],
  [0.3, 0.58],
];
const LA_FICHA: Tramo = [0.62, 0.98];

const nombreDe = ({ variables }: Configuracion, variable: number): string => variables[variable] ?? '?';

/** De dónde llega una línea a la caché que no la tenía: de la que responde de ella o de la memoria. */
function deDondeLlega({ caches, configuracion }: Estado, nucleo: number, variable: number): IdPieza {
  const nombre = nombreDe(configuracion, variable);
  const quien = (caches?.copias ?? []).findIndex(
    (copias, otro) => otro !== nucleo && responde(copias[variable]?.estado ?? 'I'),
  );
  return quien === -1 ? `memoria/${nombre}` : `nucleo-${quien}/cache/${nombre}`;
}

/** Lo que le pasa a la línea en la caché antes de usarla. Vacío si no hay cachés o si ya la tenía. */
function traerLaLinea(anterior: Estado, nucleo: number, variable: number, tramo: Tramo): readonly Viaje[] {
  const { caches, configuracion } = anterior;
  if (caches === null || sePuedeLeer(copiaDe(caches, nucleo, variable).estado)) return [];
  const nombre = nombreDe(configuracion, variable);
  const valor = anterior.maquina.visibles[variable]?.valor ?? 0;
  return [
    {
      desde: deDondeLlega(anterior, nucleo, variable),
      hacia: `nucleo-${nucleo}/cache/${nombre}`,
      que: `${nombre} ${valor}`,
      tramo,
    },
  ];
}

/** Dónde mira un núcleo cuando no tiene la variable en su búfer. */
const dondeMira = ({ caches, configuracion }: Estado, nucleo: number, variable: number): IdPieza =>
  caches === null
    ? `memoria/${nombreDe(configuracion, variable)}`
    : `nucleo-${nucleo}/cache/${nombreDe(configuracion, variable)}`;

function alEjecutar(anterior: Estado, nucleo: number, [entero, primero, segundo]: Tramos): readonly Viaje[] {
  const { configuracion, maquina } = anterior;
  const suyo = maquina.nucleos[nucleo];
  const instruccion = instruccionSiguiente(configuracion, maquina, nucleo);
  if (suyo === undefined || instruccion === null || instruccion.tipo === 'barrera') return [];
  const { variable } = instruccion;
  const escribe = (tramo: Tramo): Viaje => {
    const valor = 'valor' in instruccion ? instruccion.valor : 0;
    const escritura: Escritura = { nucleo, instruccion: suyo.hechas, variable, valor };
    return {
      desde: `nucleo-${nucleo}/programa/${suyo.hechas}`,
      hacia: idDeEscritura(escritura),
      que: enCodigoLaEscritura(configuracion, escritura),
      tramo,
    };
  };
  if (instruccion.tipo === 'escribir') {
    // Con búfer se queda en él, y a la caché no le pasa nada.
    const antes = configuracion.modelo === 'tso' ? [] : traerLaLinea(anterior, nucleo, variable, primero);
    return [...antes, escribe(antes.length === 0 ? entero : segundo)];
  }
  const registro = registroDe(instruccion);
  const enElBufer = suyo.bufer.findLast((otra) => otra.variable === variable) ?? null;
  const trae = enElBufer === null ? traerLaLinea(anterior, nucleo, variable, primero) : [];
  const valor = enElBufer?.valor ?? maquina.visibles[variable]?.valor ?? 0;
  const lee = (tramo: Tramo): readonly Viaje[] =>
    registro === null
      ? []
      : [
          {
            desde: enElBufer === null ? dondeMira(anterior, nucleo, variable) : idDeEscritura(enElBufer),
            hacia: `nucleo-${nucleo}/${registro}`,
            que: String(valor),
            tramo,
          },
        ];
  if (instruccion.tipo === 'leer') return [...trae, ...lee(trae.length === 0 ? entero : segundo)];
  return [...trae, ...(trae.length === 0 ? lee(primero) : lee(segundo)), escribe(segundo)];
}

/** Lo que va de un sitio a otro en un paso. Una escritura que sale del búfer no se cuenta: se mueve ella. */
export function viajesDe(anterior: Estado, estado: Estado): readonly Viaje[] {
  if (estado.ronda !== anterior.ronda) return [];
  const { configuracion, maquina } = estado;
  const acaba = finalDeLaRonda(estado);
  const tramos = acaba === null ? SIN_FINAL : CON_FINAL;
  const ejecuta = maquina.nucleos.findIndex(
    ({ hechas }, cual) => hechas !== anterior.maquina.nucleos[cual]?.hechas,
  );
  const vacia = maquina.nucleos.findIndex(
    ({ bufer }, cual) => bufer.length < (anterior.maquina.nucleos[cual]?.bufer.length ?? 0),
  );
  const [sale] = anterior.maquina.nucleos[vacia]?.bufer ?? [];
  const primeros =
    ejecuta !== -1
      ? alEjecutar(anterior, ejecuta, tramos)
      : sale === undefined
        ? []
        : traerLaLinea(anterior, vacia, sale.variable, tramos[1]);
  if (acaba === null) return primeros;
  const fichas = configuracion.programas.flatMap((programa, nucleo) =>
    registrosDe(programa).map((registro, lugar) => ({
      desde: `nucleo-${nucleo}/${registro}`,
      hacia: idDeFinal(acaba),
      que: String(maquina.nucleos[nucleo]?.registros[lugar]?.valor ?? 0),
      tramo: LA_FICHA,
    })),
  );
  const enMemoria = configuracion.alFinal.map((variable) => ({
    desde: `memoria/${nombreDe(configuracion, variable)}`,
    hacia: idDeFinal(acaba),
    que: String(maquina.visibles[variable]?.valor ?? 0),
    tramo: LA_FICHA,
  }));
  return [...primeros, ...fichas, ...enMemoria];
}

/** Cuándo le llega a cada pieza lo último que recibe en este paso. */
export function llegadasDe(viajes: readonly Viaje[]): ReadonlyMap<string, number> {
  const llegadas = new Map<string, number>();
  for (const { hacia, tramo = [0, 0.9] } of viajes)
    llegadas.set(hacia, Math.max(tramo[1], llegadas.get(hacia) ?? 0));
  return llegadas;
}
