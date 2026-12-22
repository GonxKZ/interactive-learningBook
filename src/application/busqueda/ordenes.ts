/**
 * Lo que se puede pedir desde el buscador además de encontrar algo: cambiar el tema, ir al capítulo
 * siguiente, buscar solo en las láminas. Qué órdenes hay lo dice cada página, según los mandos que tenga.
 */
import { CAJONES } from './cajones.ts';
import type { Cajon } from './cajones.ts';
import { esPalabraVacia, palabrasDe } from './texto.ts';

export interface Orden {
  readonly id: string;
  /** Lo que hace, empezando por el verbo. */
  readonly titulo: string;
  /** Sobre qué: el título del capítulo siguiente. Vacío si el título ya lo dice. */
  readonly detalle: string;
  /** La tecla que hace lo mismo sin abrir el buscador, si la hay. */
  readonly tecla: string | null;
  /** Otras palabras con las que se busca. No se enseñan. */
  readonly otras: readonly string[];
  /** Si la orden es buscar solo en un cajón, cuál. */
  readonly cajon?: Cajon;
}

/** Quien empieza por aquí solo quiere órdenes. */
const PREFIJO = '>';

export function soloOrdenes(texto: string): boolean {
  return texto.trimStart().startsWith(PREFIJO);
}

const formasDe = (texto: string): readonly string[] => palabrasDe(texto).map(({ forma }) => forma);

/** Las órdenes que tienen todas las palabras escritas, enteras o empezadas. */
export function buscarOrdenes(texto: string, ordenes: readonly Orden[]): readonly Orden[] {
  const solo = soloOrdenes(texto);
  const escritas = formasDe(solo ? texto.trimStart().slice(PREFIJO.length) : texto);
  if (solo && escritas.length === 0) return ordenes;
  const buscadas = escritas.filter((forma) => !esPalabraVacia(forma));
  // Una letra suelta casi siempre es el principio de otra cosa.
  if (buscadas.length === 0 || (!solo && buscadas.join('').length < 2)) return [];
  return ordenes.filter(({ titulo, detalle, otras }) => {
    const suyas = formasDe([titulo, detalle, ...otras].join(' '));
    return buscadas.every((buscada) => suyas.some((suya) => suya.startsWith(buscada)));
  });
}

const DONDE: Readonly<Record<Cajon, readonly [string, ...string[]]>> = {
  terminos: ['los términos', 'glosario', 'palabras'],
  capitulos: ['los capítulos', 'apartados', 'libro'],
  laminas: ['las láminas', 'piezas', 'dibujos', 'despieces'],
  laboratorios: ['los laboratorios', 'instrumentos', 'escenas', 'simuladores'],
  formulas: ['las fórmulas', 'ecuaciones'],
  secuencias: ['el paso a paso', 'secuencias', 'protocolos'],
  rayosx: ['los rayos X', 'ensamblador'],
  mitos: ['los mitos', 'errores', 'creencias'],
  historia: ['la historia', 'hitos', 'temas', 'rutas'],
  biblioteca: ['la biblioteca', 'obras', 'libros', 'artículos', 'autores'],
};

/** «las láminas», para decirlo dentro de una frase. */
export const conArticulo = (cajon: Cajon): string => DONDE[cajon][0];
export const buscarSoloEn = (cajon: Cajon): string => `Buscar solo en ${conArticulo(cajon)}`;

export function ordenesDeCajones(): readonly Orden[] {
  return CAJONES.map((cajon) => {
    const [, ...otras] = DONDE[cajon];
    return {
      id: `solo-${cajon}`,
      titulo: buscarSoloEn(cajon),
      detalle: '',
      tecla: null,
      otras,
      cajon,
    };
  });
}
