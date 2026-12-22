/**
 * Una red simulada: mensajes que tardan, se pierden, se repiten y se adelantan unos a otros, y cables que
 * se cortan.
 *
 * Cada mensaje sabe a qué hora salió y a qué hora llegará. Cuánto tarda y si se pierde se sortea con la
 * semilla y con el identificador del mensaje, de modo que cambiar el orden de dos sucesos que no tienen
 * que ver no cambia la suerte de los demás.
 *
 * La red también funciona sin reloj. Entonces un mensaje no tiene horas y espera a que alguien lo entregue:
 * así se recorren todos los órdenes en que podrían llegar.
 */
import { sortear, sortearEntero } from './sorteo.ts';

/** La hora de lo que no tiene hora. */
export const SIN_HORA = -1;

export interface Mensaje<Nodo extends string, Carga> {
  /** «s1-s2-3»: el tercero que S1 manda a S2, contando desde uno. */
  readonly id: string;
  readonly de: Nodo;
  readonly a: Nodo;
  readonly salida: number;
  readonly llegada: number;
  readonly carga: Carga;
}

/** Cómo es la red de una escena. No cambia mientras dura. */
export interface CondicionesDeRed {
  readonly semilla: number;
  /** Lo que tarda un mensaje, en milisegundos y con los dos extremos incluidos; `null` si no hay reloj. */
  readonly viaje: { readonly minimo: number; readonly maximo: number } | null;
  /** Probabilidad de que un mensaje se pierda por el camino, entre 0 y 1. */
  readonly perdida: number;
}

export interface Red<Nodo extends string, Carga> {
  /** Los que están de camino, por orden de llegada y, si empatan, por identificador. */
  readonly mensajes: readonly Mensaje<Nodo, Carga>[];
  /** Los cables cortados, en orden alfabético. */
  readonly cortados: readonly string[];
  /** Cuántos mensajes han salido en cada sentido: «s1-s2» y «s2-s1» son dos cuentas. Sin mensajes, no está. */
  readonly enviados: Readonly<Record<string, number>>;
}

export const redVacia = <Nodo extends string, Carga>(): Red<Nodo, Carga> => ({
  mensajes: [],
  cortados: [],
  enviados: {},
});

/** El cable que une dos nodos. Es el mismo en los dos sentidos. */
export const cableDe = (uno: string, otro: string): string =>
  uno < otro ? `${uno}-${otro}` : `${otro}-${uno}`;

export const hayCable = (
  { cortados }: Pick<Red<string, unknown>, 'cortados'>,
  uno: string,
  otro: string,
): boolean => !cortados.includes(cableDe(uno, otro));

export const buscarMensaje = <Nodo extends string, Carga>(
  { mensajes }: Red<Nodo, Carga>,
  id: string,
): Mensaje<Nodo, Carga> | undefined => mensajes.find((mensaje) => mensaje.id === id);

const porLlegada = (uno: Mensaje<string, unknown>, otro: Mensaje<string, unknown>): number => {
  if (uno.llegada !== otro.llegada) return uno.llegada - otro.llegada;
  if (uno.id === otro.id) return 0;
  return uno.id < otro.id ? -1 : 1;
};

const conMensajes = <Nodo extends string, Carga>(
  red: Red<Nodo, Carga>,
  mensajes: readonly Mensaje<Nodo, Carga>[],
): Red<Nodo, Carga> => ({ ...red, mensajes: mensajes.toSorted(porLlegada) });

const horaDeLlegada = ({ semilla, viaje }: CondicionesDeRed, id: string, ahora: number): number =>
  viaje === null ? SIN_HORA : ahora + sortearEntero(semilla, `viaje ${id}`, viaje.minimo, viaje.maximo);

/** Pone un mensaje de camino. Si el cable está cortado se pierde nada más salir, y `mensaje` es `null`. */
export function enviar<Nodo extends string, Carga>(
  red: Red<Nodo, Carga>,
  { de, a, carga }: Pick<Mensaje<Nodo, Carga>, 'de' | 'a' | 'carga'>,
  ahora: number,
  condiciones: CondicionesDeRed,
): { readonly red: Red<Nodo, Carga>; readonly mensaje: Mensaje<Nodo, Carga> | null } {
  if (!hayCable(red, de, a)) return { red, mensaje: null };
  const sentido = `${de}-${a}`;
  const cual = (red.enviados[sentido] ?? 0) + 1;
  const id = `${sentido}-${cual}`;
  const salida = condiciones.viaje === null ? SIN_HORA : ahora;
  const mensaje = { id, de, a, salida, llegada: horaDeLlegada(condiciones, id, ahora), carga };
  return {
    red: conMensajes({ ...red, enviados: { ...red.enviados, [sentido]: cual } }, [...red.mensajes, mensaje]),
    mensaje,
  };
}

/** Si la mala suerte se queda con este mensaje. Se sabe cuando debería llegar. */
export const sePierde = ({ semilla, perdida }: CondicionesDeRed, { id }: Mensaje<string, unknown>): boolean =>
  sortear(semilla, `pérdida ${id}`) < perdida;

/** Saca un mensaje de la red, porque llega o porque se pierde. */
export const retirar = <Nodo extends string, Carga>(red: Red<Nodo, Carga>, id: string): Red<Nodo, Carga> => ({
  ...red,
  mensajes: red.mensajes.filter((mensaje) => mensaje.id !== id),
});

/** El mensaje llega `ms` milisegundos más tarde de lo previsto. */
export const retrasar = <Nodo extends string, Carga>(
  red: Red<Nodo, Carga>,
  id: string,
  ms: number,
): Red<Nodo, Carga> =>
  conMensajes(
    red,
    red.mensajes.map((mensaje) =>
      mensaje.id === id ? { ...mensaje, llegada: mensaje.llegada + ms } : mensaje,
    ),
  );

/** Pone de camino otra copia de un mensaje, con su propio número y su propio retraso. */
export function duplicar<Nodo extends string, Carga>(
  red: Red<Nodo, Carga>,
  id: string,
  ahora: number,
  condiciones: CondicionesDeRed,
): { readonly red: Red<Nodo, Carga>; readonly mensaje: Mensaje<Nodo, Carga> | null } {
  const original = buscarMensaje(red, id);
  return original === undefined ? { red, mensaje: null } : enviar(red, original, ahora, condiciones);
}

/** Corta unos cables. Lo que iba por ellos se pierde. */
export function cortar<Nodo extends string, Carga>(
  red: Red<Nodo, Carga>,
  cables: readonly string[],
): { readonly red: Red<Nodo, Carga>; readonly perdidos: readonly Mensaje<Nodo, Carga>[] } {
  const cortados = [...new Set([...red.cortados, ...cables])].sort();
  const perdidos = red.mensajes.filter(({ de, a }) => cortados.includes(cableDe(de, a)));
  return {
    red: { ...red, cortados, mensajes: red.mensajes.filter((mensaje) => !perdidos.includes(mensaje)) },
    perdidos,
  };
}

export const reparar = <Nodo extends string, Carga>(
  red: Red<Nodo, Carga>,
  cables: readonly string[],
): Red<Nodo, Carga> => ({ ...red, cortados: red.cortados.filter((cable) => !cables.includes(cable)) });

/** Los cables que unen a los de un lado con los del otro. */
export function cablesEntre(nodos: readonly string[], lado: readonly string[]): readonly string[] {
  const enfrente = nodos.filter((nodo) => !lado.includes(nodo));
  return lado.flatMap((uno) => enfrente.map((otro) => cableDe(uno, otro))).toSorted();
}

/** Todos los cables que hay entre unos nodos. */
export const cablesDe = (nodos: readonly string[]): readonly string[] =>
  nodos.flatMap((uno, orden) => nodos.slice(orden + 1).map((otro) => cableDe(uno, otro)));
