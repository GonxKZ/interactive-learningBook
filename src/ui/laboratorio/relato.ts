/** Lo que se lee al pie de la lámina en cada paso de una historia: qué ha ocurrido y qué puede decidir el lector. */
import type { Pista } from '#aplicacion/laboratorio/pista.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { SIN_EMPEZAR } from './textos.ts';
import type { Dibujo } from './vista.ts';

export interface Relato {
  readonly texto: string;
  /** Por qué no sigue la historia, si este es su último paso. */
  readonly cierre: 'terminada' | 'cortada' | null;
  /** Lo que puede elegir el lector para el paso siguiente. */
  readonly posibles: readonly string[];
}

/** Los que se miden, como mucho: más no cambian el alto y pesarían en la página. */
const MEDIDOS = 24;
/** Letras de un renglón. Cada casilla empieza el suyo, y solo hace falta para ordenar. */
const RENGLON = 48;

/** Lo que el lector puede decidir ahora: las alternativas del motor, si hay más de una, y lo que añada el dibujo. */
export function posiblesEn<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  dibujo: Pick<Dibujo<Configuracion, Estado, Accion, Suceso>, 'acciones'>,
  estado: Estado,
): readonly Accion[] {
  const alternativas = motor.alternativas?.(estado) ?? [];
  // Con una sola no hay nada que elegir: es lo que va a ocurrir.
  const elegibles = alternativas.length > 1 ? alternativas : [];
  const demas = (dibujo.acciones?.(estado) ?? []).filter(
    (accion) => !elegibles.some((una) => mismoDato(una, accion)),
  );
  return [...elegibles, ...demas];
}

/** Lo que se lee en cada paso de una historia, desde antes de empezar hasta el último. */
export function relatosDe<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  dibujo: Pick<Dibujo<Configuracion, Estado, Accion, Suceso>, 'acciones'>,
  { partida, pasos, cierre }: Pista<Configuracion, Estado, Accion, Suceso>,
): readonly Relato[] {
  const posibles = (estado: Estado): readonly string[] =>
    posiblesEn(motor, dibujo, estado).map((accion) => motor.describir(accion, estado));
  const alAcabar = (paso: number) => (paso < pasos.length || cierre === 'calculando' ? null : cierre);
  return [
    { texto: SIN_EMPEZAR, cierre: alAcabar(0), posibles: posibles(partida) },
    ...pasos.map(({ estado, sucesos }, lugar) => ({
      texto: sucesos.map((suceso) => motor.narrar(suceso).texto).join(' '),
      cierre: alAcabar(lugar + 1),
      posibles: posibles(estado),
    })),
  ];
}

const renglones = (texto: string): number => Math.ceil(texto.length / RENGLON);
const bulto = ({ texto, cierre, posibles }: Relato): number =>
  renglones(texto) +
  (cierre === null ? 0 : 2) +
  posibles.reduce((suma, uno) => suma + 1 + renglones(uno), 0) +
  texto.length / 10_000;

/**
 * Los que más ocupan. La lámina les guarda el sitio desde el principio, y así al pasar de un paso a otro no se mueve
 * lo que viene detrás. Cuál ocupa más de verdad depende del ancho y lo dice la página: aquí se quitan los repetidos
 * y los que son claramente cortos.
 */
export function losQueMasOcupan(relatos: readonly Relato[]): readonly Relato[] {
  const distintos = new Map(relatos.map((relato) => [JSON.stringify(relato), relato]));
  return [...distintos.values()].toSorted((uno, otro) => bulto(otro) - bulto(uno)).slice(0, MEDIDOS);
}

/**
 * Las opciones más largas de todas las que habrá que elegir. Cada una es un botón, que el navegador no parte: la
 * leyenda guarda sitio para que quepa entera.
 */
export function lasOpcionesMasLargas(relatos: readonly Relato[]): readonly string[] {
  return [...new Set(relatos.flatMap(({ posibles }) => posibles))]
    .toSorted((una, otra) => otra.length - una.length)
    .slice(0, MEDIDOS);
}

/** El momento que más letras lleva de todos los de la historia, si el motor tiene reloj: «ciclo 1.200». */
export function momentoMasLargo<Configuracion, Estado, Accion, Suceso>(
  { reloj }: Pick<Motor<Configuracion, Estado, Accion, Suceso>, 'reloj'>,
  pistas: readonly Pista<Configuracion, Estado, Accion, Suceso>[],
): string | null {
  if (reloj === undefined) return null;
  return pistas
    .flatMap(({ partida, pasos }) => [partida, ...pasos.map(({ estado }) => estado)])
    .map((estado) => reloj.describir(reloj.momento(estado)))
    .reduce((largo, uno) => (uno.length > largo.length ? uno : largo), '');
}
