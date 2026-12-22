/**
 * El programa de las partículas al lado de la hoja en la que se hace la misma cuenta a mano.
 *
 * La máquina de `maquina.ts` ejecuta el programa sentencia a sentencia. Aquí se le añaden los pasos que
 * da un lector, que a veces quiere ir sentencia a sentencia y a veces saltar una vuelta entera, y la hoja,
 * que gana una fila cada vez que el programa la imprime.
 */
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { arrancar, avanzar, loQueToca, terminada } from './maquina.ts';
import type { Hecho, Maquina } from './maquina.ts';
import { examinar, piezas } from './piezas.ts';
import { conCambios } from './programa.ts';
import type { Cambios } from './programa.ts';
import { describir, narrar } from './relato.ts';
import { leerPrograma } from './sintaxis.ts';
import type { Programa } from './sintaxis.ts';

export interface Configuracion extends Cambios {
  /** Lo que avanza la escena en cada paso si el lector la deja sola. */
  readonly ritmo: 'sentencia' | 'vuelta';
}

export interface Particula {
  readonly x: number;
  readonly v: number;
}

export interface Fila {
  readonly t: number;
  readonly dibujo: string;
  readonly particulas: readonly Particula[];
}

export interface Estado extends Configuracion {
  readonly maquina: Maquina;
  readonly hoja: readonly Fila[];
}

export interface Accion {
  /**
   * - `sentencia`: lo siguiente que hace el programa, y nada más.
   * - `vuelta`: hasta volver a la condición del bucle en el que se está, o hasta salir de él.
   * - `salir`: hasta que la función acabe y siga la que la llamó.
   * - `final`: hasta que el programa termine.
   */
  readonly tipo: 'sentencia' | 'vuelta' | 'salir' | 'final';
}

export type Suceso =
  | Hecho
  | { readonly clase: 'da-la-vuelta' | 'sale-del-bucle'; readonly linea: number }
  | { readonly clase: 'sin-bucle'; readonly linea: number }
  | { readonly clase: 'sin-vuelta'; readonly funcion: string }
  | { readonly clase: 'ya-terminado' }
  | { readonly clase: 'ya-parado'; readonly linea: number };

const programas = new Map<string, Programa>();

/** El programa de una configuración. Leerlo da siempre lo mismo, así que se lee una vez. */
export function programaDe({ donde, preguntas }: Cambios): Programa {
  const fuente = conCambios({ donde, preguntas });
  const leido = programas.get(fuente) ?? leerPrograma(fuente);
  programas.set(fuente, leido);
  return leido;
}

const MAS_LEJOS = 99;

/** La casilla que ha escrito el lector, como un entero de dos cifras como mucho. */
const recortar = (donde: number): number =>
  Number.isNaN(donde) ? 0 : Math.trunc(Math.min(MAS_LEJOS, Math.max(-MAS_LEJOS, donde)));

function iniciar({ donde, preguntas, ritmo }: Configuracion): Estado {
  const cambios = { donde: recortar(donde), preguntas };
  return { ...cambios, ritmo, maquina: arrancar(programaDe(cambios)), hoja: [] };
}

/** Las partículas tal como están en la memoria de `main`. */
export function particulasDe({ objetos }: Maquina): readonly Particula[] {
  const casillas = objetos['1/caja']?.casillas ?? [];
  return casillas.flatMap((x, lugar) => {
    const v = casillas[lugar + 1];
    return lugar % 2 === 0 && typeof x === 'number' && typeof v === 'number' ? [{ x, v }] : [];
  });
}

const FILA = /^t=(?<t>\d+) (?<dibujo>.+)\n$/u;

/** La hoja después de una sentencia, con una fila más si lo que ha escrito es una fila. */
function apuntar(hoja: readonly Fila[], maquina: Maquina, hechos: readonly Hecho[]): readonly Fila[] {
  const nuevas = hechos.flatMap((hecho): readonly Fila[] => {
    const leida = hecho.clase === 'imprime' ? FILA.exec(hecho.texto) : null;
    const { t, dibujo } = leida?.groups ?? {};
    if (t === undefined || dibujo === undefined) return [];
    return [{ t: Number(t), dibujo, particulas: particulasDe(maquina) }];
  });
  return nuevas.length === 0 ? hoja : [...hoja, ...nuevas];
}

function sentencia(estado: Estado): Transicion<Estado, Hecho> {
  const { maquina, hechos } = avanzar(programaDe(estado), estado.maquina);
  return { estado: { ...estado, maquina, hoja: apuntar(estado.hoja, maquina, hechos) }, sucesos: hechos };
}

/** De todo lo que pasa en un paso largo se cuenta lo que se ve desde fuera. */
const SE_VE_DESDE_FUERA: ReadonlySet<Hecho['clase']> = new Set(['imprime', 'termina', 'se-para']);

function seguirHasta(inicio: Estado, basta: (estado: Estado) => boolean): Transicion<Estado, Suceso> {
  let paso = sentencia(inicio);
  const sucesos: Suceso[] = [];
  for (;;) {
    sucesos.push(...paso.sucesos.filter(({ clase }) => SE_VE_DESDE_FUERA.has(clase)));
    if (terminada(paso.estado.maquina) || basta(paso.estado)) break;
    paso = sentencia(paso.estado);
  }
  // Si lo último ha sido volver de una función, también se cuenta: dice con qué valor.
  const vuelve = paso.sucesos.filter(({ clase }) => clase === 'devuelve');
  return { estado: paso.estado, sucesos: [...sucesos, ...vuelve] };
}

function vuelta(estado: Estado): Transicion<Estado, Suceso> {
  const programa = programaDe(estado);
  const toca = loQueToca(programa, estado.maquina);
  if (toca === null) return seguirHasta(estado, () => true);
  const { llamada, orden } = toca;
  const { bucle, linea } = orden;
  const mira = bucle === null ? undefined : programa.funciones[llamada.funcion]?.ordenes[bucle];
  if (bucle === null || mira?.clase !== 'mira') return { estado, sucesos: [{ clase: 'sin-bucle', linea }] };
  /** ¿Sigue la ejecución dentro del bucle, en esta misma llamada? */
  const dondeVa = (actual: Estado): 'en-la-condicion' | 'dentro' | 'fuera' => {
    const actuales = actual.maquina.llamadas.find(({ id }) => id === llamada.id);
    if (actuales === undefined) return 'fuera';
    if (actuales.orden === bucle) return 'en-la-condicion';
    return actuales.orden > bucle && actuales.orden < mira.siFalsa ? 'dentro' : 'fuera';
  };
  const tras = seguirHasta(estado, (actual) => dondeVa(actual) !== 'dentro');
  if (terminada(tras.estado.maquina) || tras.sucesos.some(({ clase }) => clase === 'devuelve')) return tras;
  const clase = dondeVa(tras.estado) === 'fuera' ? 'sale-del-bucle' : 'da-la-vuelta';
  return { ...tras, sucesos: [...tras.sucesos, { clase, linea: mira.linea }] };
}

function salir(estado: Estado): Transicion<Estado, Suceso> {
  const { llamadas } = estado.maquina;
  const [actual] = llamadas.slice(-1);
  if (actual === undefined || llamadas.length < 2) {
    return { estado, sucesos: [{ clase: 'sin-vuelta', funcion: 'main' }] };
  }
  return seguirHasta(estado, ({ maquina }) => maquina.llamadas.length < llamadas.length);
}

function reducir(estado: Estado, { tipo }: Accion): Transicion<Estado, Suceso> {
  const { problema, codigo } = estado.maquina;
  if (problema !== null) return { estado, sucesos: [{ clase: 'ya-parado', linea: problema.linea }] };
  if (codigo !== null) return { estado, sucesos: [{ clase: 'ya-terminado' }] };
  if (tipo === 'sentencia') return sentencia(estado);
  if (tipo === 'vuelta') return vuelta(estado);
  return tipo === 'salir' ? salir(estado) : seguirHasta(estado, () => false);
}

function siguiente(estado: Estado): Accion | null {
  const toca = loQueToca(programaDe(estado), estado.maquina);
  if (toca === null) return null;
  return { tipo: estado.ritmo === 'vuelta' && toca.orden.bucle !== null ? 'vuelta' : 'sentencia' };
}

const CASILLAS = 10;

/** Un paso de la caja hecho como en el papel, sin pasar por el programa. */
function aMano({ x, v }: Particula): Particula {
  return x + v < 0 || x + v >= CASILLAS ? { x: x - v, v: -v } : { x: x + v, v };
}

const iguales = (a: readonly Particula[], b: readonly Particula[]): boolean =>
  a.length === b.length && a.every(({ x, v }, lugar) => x === b[lugar]?.x && v === b[lugar].v);

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-programa-junto-al-papel',
  iniciar,
  reducir,
  siguiente,
  describir: (accion, estado) => describir(accion, estado, programaDe(estado)),
  narrar,
  piezas,
  examinar: (estado, id) => examinar(estado, id, programaDe(estado)),
  invariantes: [
    {
      nombre: 'ninguna partícula se sale de la caja',
      seCumple: ({ maquina }) => particulasDe(maquina).every(({ x }) => x >= 0 && x < CASILLAS),
    },
    {
      nombre: 'cada fila de la hoja es la anterior con un paso dado a mano',
      seCumple: ({ hoja }) =>
        hoja.every(({ particulas }, t) => {
          const antes = hoja[t - 1];
          return antes === undefined || iguales(antes.particulas.map(aMano), particulas);
        }),
    },
    {
      nombre: 'el programa solo lee y escribe donde hay algo',
      seCumple: ({ maquina }) => maquina.problema === null,
      exigible: ({ preguntas }) => preguntas === 'en-orden',
    },
  ],
};
