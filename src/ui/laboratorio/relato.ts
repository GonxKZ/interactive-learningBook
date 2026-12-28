/** Lo que se lee al pie de la lámina en cada paso de una historia: qué ha ocurrido y qué puede decidir el lector. */
import { estadoEn } from '#aplicacion/laboratorio/pista.ts';
import type { Pista } from '#aplicacion/laboratorio/pista.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { SIN_EMPEZAR } from './textos.ts';
import type { Ajuste, Dibujo } from './vista.ts';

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
export function lasOpcionesMasLargas(todas: readonly string[]): readonly string[] {
  return [...new Set(todas)].toSorted((una, otra) => otra.length - una.length).slice(0, MEDIDOS);
}

/** Las configuraciones a las que se llega cambiando un solo ajuste. De lo que se elige con un número no salen otras. */
function conOtroValor<Configuracion>(
  ajuste: Ajuste<Configuracion>,
  configuracion: Configuracion,
): readonly Configuracion[] {
  if (ajuste.disponible?.(configuracion) === false) return [];
  if (ajuste.clase === 'activar') return [ajuste.poner(configuracion, !ajuste.leer(configuracion))];
  if (ajuste.clase === 'elegir')
    return ajuste.opciones.map(({ valor }) => ajuste.poner(configuracion, valor));
  return [];
}

/**
 * Lo que se podrá elegir nada más cambiar un ajuste. Al cambiarlo no crece el sitio de lo que se lee, así que hay que
 * guardarlo desde el principio también para esto.
 */
export function opcionesConOtroAjuste<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  dibujo: Pick<Dibujo<Configuracion, Estado, Accion, Suceso>, 'acciones' | 'ajustes'>,
  configuracion: Configuracion,
): readonly string[] {
  return (dibujo.ajustes ?? [])
    .flatMap((ajuste) => conOtroValor(ajuste, configuracion))
    .map((otra) => motor.iniciar(otra))
    .flatMap((estado) => posiblesEn(motor, dibujo, estado).map((accion) => motor.describir(accion, estado)));
}

/**
 * Lo que se podrá elegir después de elegir algo. Al decidir otra cosa salen opciones que la historia del libro no tiene,
 * como volver a poner lo que se acaba de quitar. De cada una de las que ofrece el libro se prueba la primera vez que sale.
 */
export function opcionesDeDespues<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  dibujo: Pick<Dibujo<Configuracion, Estado, Accion, Suceso>, 'acciones'>,
  pista: Pista<Configuracion, Estado, Accion, Suceso>,
  relatos: readonly Relato[],
): readonly string[] {
  const probadas = new Set<string>();
  return relatos.flatMap(({ posibles }, paso) => {
    if (probadas.size >= MEDIDOS || posibles.every((una) => probadas.has(una))) return [];
    const estado = estadoEn(pista, paso);
    return posiblesEn(motor, dibujo, estado).flatMap((accion) => {
      const elegida = motor.describir(accion, estado);
      if (probadas.has(elegida) || probadas.size >= MEDIDOS) return [];
      probadas.add(elegida);
      const { estado: otro } = motor.reducir(estado, accion);
      return posiblesEn(motor, dibujo, otro).map((una) => motor.describir(una, otro));
    });
  });
}

/** Los ajustes que el lector puede cambiar en esa escena. */
export const ajustesEn = <Configuracion, Estado, Accion, Suceso>(
  {
    ajustes = [],
    ajustables = ['libre'],
  }: Pick<Dibujo<Configuracion, Estado, Accion, Suceso>, 'ajustes' | 'ajustables'>,
  escena: string,
): readonly Ajuste<Configuracion>[] => (ajustables.includes(escena) ? ajustes : []);

/** A las que la leyenda guarda sitio: las que ofrece el libro y las que salen al decidir otra cosa o al ajustar. */
export function opcionesPorGuardar<Configuracion, Estado, Accion, Suceso>(
  motor: Motor<Configuracion, Estado, Accion, Suceso>,
  dibujo: Pick<Dibujo<Configuracion, Estado, Accion, Suceso>, 'acciones' | 'ajustes' | 'ajustables'>,
  escena: string,
  pista: Pista<Configuracion, Estado, Accion, Suceso>,
): readonly string[] {
  const relatos = relatosDe(motor, dibujo, pista);
  return lasOpcionesMasLargas([
    ...relatos.flatMap(({ posibles }) => posibles),
    ...opcionesDeDespues(motor, dibujo, pista, relatos),
    ...opcionesConOtroAjuste(motor, { ...dibujo, ajustes: ajustesEn(dibujo, escena) }, pista.configuracion),
  ]);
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
