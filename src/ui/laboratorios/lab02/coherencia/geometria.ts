/** Las cuentas del dibujo de `lab02/coherencia`: dónde va cada cosa, por qué carril pasa cada mensaje y qué viaja. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { variablesDeLaLinea, lineaDe } from '#dominio/laboratorios/lab02/coherencia/protocolo.ts';
import { responde, sePuedeLeer } from '#dominio/laboratorios/lab02/coherencia/tabla.ts';
import { BYTES_POR_DATO, BYTES_POR_LINEA } from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import type {
  Configuracion,
  Dato,
  Estado,
  Lugar,
  Mensaje,
  Operacion,
} from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Una casilla de la línea con una variable dentro. `sitio` es su lugar entre las que tienen variable. */
export interface Casilla {
  readonly variable: number;
  readonly sitio: number;
  readonly nombre: string;
}

export function casillasDe({ variables }: Configuracion, linea: number): readonly Casilla[] {
  return variablesDeLaLinea(variables, linea).map((variable, sitio) => ({
    variable,
    sitio,
    nombre: variables[variable]?.nombre ?? '?',
  }));
}

/** Cuántas casillas de la línea no usa nadie. */
export const sinUsar = (casillas: readonly Casilla[]): number =>
  BYTES_POR_LINEA / BYTES_POR_DATO - casillas.length;

/** Lo que ocupa a lo ancho el nombre y el número de una casilla, en letras. */
const LETRAS_QUE_CABEN = [12, 12, 8, 5, 1] as const;

/** Con muchos núcleos o muchas variables, el número va debajo del nombre y la letra del estado, encima de la hoja. */
export const vaApilada = (configuracion: Configuracion): boolean => {
  const caben = LETRAS_QUE_CABEN[configuracion.programas.length] ?? 0;
  return configuracion.variables.some(
    (una) =>
      casillasDe(configuracion, lineaDe(una)).reduce((suma, { nombre }) => suma + nombre.length + 1, 0) >
      caben,
  );
};

/** El lado de lo que se toca, en emes: 24 px con la letra más pequeña. */
const TOQUE = 2.2;

/**
 * Lo menos que mide a lo ancho la línea más llena, en emes, con todas sus casillas del tamaño de un dedo. Cada letra
 * de la fuente de código ocupa seis décimas.
 */
export function anchoDeHoja(configuracion: Configuracion): number {
  const apilada = vaApilada(configuracion);
  const deCasilla = (nombre: string): number =>
    Math.max(TOQUE, apilada ? 0.6 * nombre.length + 0.3 : 0.6 * (nombre.length + 1) + 1);
  const anchos = configuracion.variables.map((una) => {
    const casillas = casillasDe(configuracion, lineaDe(una));
    return casillas.reduce((suma, { nombre }) => suma + deCasilla(nombre), sinUsar(casillas) > 0 ? TOQUE : 0);
  });
  return Math.max(TOQUE, ...anchos);
}

/** El centro de una columna, en tanto por ciento del ancho. */
const centro = (lugar: number, cuantas: number): number => (100 * (lugar + 0.5)) / cuantas;

/** Dónde se engancha al bus quien habla o quien escucha: su núcleo, o la línea de la memoria de la que se trata. */
export function engancheDe({ sistema }: Estado, lugar: Lugar, linea: number): number {
  return lugar === 'memoria' ? centro(linea, sistema.memoria.length) : centro(lugar, sistema.copias.length);
}

/**
 * Los mensajes que puede haber a la vez. Por el bus, uno. Con directorio, los datos y una invalidación por cada otro
 * núcleo que use la línea. El dibujo guarda sitio para todos, y así un paso no cambia su alto.
 */
export function carrilesDe({ protocolo, programas, variables }: Configuracion): number {
  if (protocolo !== 'directorio') return 1;
  const lineaDelPaso = ({ variable }: Operacion): number | null => {
    const cual = variables[variable];
    return cual === undefined ? null : lineaDe(cual);
  };
  const lineas = [...new Set(variables.map(lineaDe))];
  const quienesLaUsan = lineas.map(
    (linea) => programas.filter((programa) => programa.some((paso) => lineaDelPaso(paso) === linea)).length,
  );
  return Math.max(2, ...quienesLaUsan);
}

export interface Tendido {
  readonly mensaje: Mensaje;
  /** De arriba abajo, en tanto por ciento del alto del bus. */
  readonly alto: number;
  readonly sale: number;
  readonly llegan: readonly { readonly lugar: Lugar; readonly x: number }[];
}

/** Por dónde va cada mensaje: un carril para cada uno, desde quien lo manda hasta quien lo recibe. */
export function tendidosDe(estado: Estado): readonly Tendido[] {
  const { mensajes } = estado.sistema;
  const carriles = Math.max(carrilesDe(estado.configuracion), mensajes.length);
  return mensajes.map((mensaje, carril) => ({
    mensaje,
    alto: centro(carril, carriles),
    sale: engancheDe(estado, mensaje.de, mensaje.linea),
    llegan: mensaje.para.map((lugar) => ({ lugar, x: engancheDe(estado, lugar, mensaje.linea) })),
  }));
}

/** El hilo de un mensaje: baja o sube de su enganche al carril, lo recorre y se reparte. */
export function hiloDe({ mensaje, alto, sale, llegan }: Tendido): string {
  const borde = (lugar: Lugar): number => (lugar === 'memoria' ? 100 : 0);
  const xs = [sale, ...llegan.map(({ x }) => x)];
  return [
    `M${sale} ${borde(mensaje.de)}V${alto}`,
    `M${Math.min(...xs)} ${alto}H${Math.max(...xs)}`,
    ...llegan.map(({ lugar, x }) => `M${x} ${alto}V${borde(lugar)}`),
  ].join('');
}

// ---------------------------------------------------------------------------------------------------
// Lo que viaja

const lineaEn = (lugar: Lugar, linea: number): IdPieza =>
  lugar === 'memoria' ? `memoria/linea-${linea}` : `nucleo-${lugar}/linea-${linea}`;

/** Una línea con lo que lleva dentro: «a 41 · b 0». */
export function contenidoDe(configuracion: Configuracion, linea: number, datos: readonly Dato[]): string {
  return casillasDe(configuracion, linea)
    .map(({ nombre, sitio }) => `${nombre} ${numeroEscrito(datos[sitio]?.valor ?? 0)}`)
    .join(' · ');
}

/** El núcleo al que va la línea que lleva un mensaje, si va a alguno. */
export const aQueNucleo = ({ clase, datos, para }: Mensaje): number | null =>
  clase === 'Datos' && datos !== null ? (para.find((lugar) => lugar !== 'memoria') ?? null) : null;

type Tramo = readonly [number, number];
const ANTES: Tramo = [0, 0.45];
const DESPUES: Tramo = [0.5, 0.95];
const ENTERO: Tramo = [0, 0.9];

/** Un mensaje que llega. La línea que va a un núcleo no se cuenta aquí: es una pieza, y se mueve ella. */
function alLlegar(configuracion: Configuracion, mensaje: Mensaje, tramo: Tramo): readonly Viaje[] {
  const { numero, clase, para, linea, datos } = mensaje;
  const que = datos === null ? clase : contenidoDe(configuracion, linea, datos);
  const quienes = datos === null ? para : para.filter((lugar) => lugar === 'memoria');
  return quienes.map((lugar) => ({
    desde: `mensaje-${numero}`,
    hacia: lineaEn(lugar, linea),
    que,
    tramo,
  }));
}

/** Un mensaje que sale. Si es una línea que se echa, la que sale es la propia hoja y no hay nada que añadir. */
function salidasDe(configuracion: Configuracion, mensaje: Mensaje, tramo: Tramo): readonly Viaje[] {
  const { numero, clase, de, linea, datos } = mensaje;
  if (datos === null) {
    const desde = de === 'memoria' ? lineaEn(de, linea) : `nucleo-${de}`;
    return [{ desde, hacia: `mensaje-${numero}`, que: clase, tramo }];
  }
  if (clase !== 'Datos') return [];
  const nucleo = aQueNucleo(mensaje);
  const hacia = nucleo === null ? `mensaje-${numero}` : lineaEn(nucleo, linea);
  return [{ desde: lineaEn(de, linea), hacia, que: contenidoDe(configuracion, linea, datos), tramo }];
}

/** Con cada operación entera en un paso no se ve ningún mensaje: se cuenta qué se pidió y de dónde vino la línea. */
function deUnaVez(anterior: Estado, estado: Estado): readonly Viaje[] {
  const { configuracion, sistema } = estado;
  const antes = anterior.sistema;
  const nucleo = estado.empezadas.findIndex((hechas, cual) => hechas !== anterior.empezadas[cual]);
  const operacion = configuracion.programas[nucleo]?.[anterior.empezadas[nucleo] ?? 0];
  const variable = configuracion.variables[operacion?.variable ?? -1];
  if (operacion === undefined || variable === undefined) return [];
  const linea = lineaDe(variable);
  const cambia = (cuenta: 'peticiones' | 'entreCaches' | 'deLaMemoria' | 'aLaMemoria'): boolean =>
    sistema.cuentas[cuenta] > antes.cuentas[cuenta];
  const dueno = antes.copias.findIndex(
    (copias, otro) => otro !== nucleo && responde(copias[linea]?.estado ?? 'I'),
  );
  const contenido = (quien: number): string =>
    contenidoDe(configuracion, linea, antes.copias[quien]?.[linea]?.datos ?? []);

  const viajes: Viaje[] = [];
  if (cambia('peticiones')) {
    const pierden = antes.copias.flatMap((copias, otro) =>
      otro !== nucleo &&
      sePuedeLeer(copias[linea]?.estado ?? 'I') &&
      (otro === dueno || !sePuedeLeer(sistema.copias[otro]?.[linea]?.estado ?? 'I'))
        ? [otro]
        : [],
    );
    const que = operacion.tipo === 'leer' ? 'GetS' : 'GetM';
    for (const lugar of cambia('deLaMemoria') ? [...pierden, 'memoria' as const] : pierden) {
      viajes.push({ desde: `nucleo-${nucleo}`, hacia: lineaEn(lugar, linea), que, tramo: ANTES });
    }
  }
  if (cambia('entreCaches') && dueno !== -1) {
    viajes.push({
      desde: lineaEn(dueno, linea),
      hacia: lineaEn(nucleo, linea),
      que: contenido(dueno),
      tramo: DESPUES,
    });
  }
  if (cambia('deLaMemoria')) {
    viajes.push({
      desde: lineaEn('memoria', linea),
      hacia: lineaEn(nucleo, linea),
      que: contenidoDe(configuracion, linea, antes.memoria[linea]?.datos ?? []),
      tramo: DESPUES,
    });
  }
  if (cambia('aLaMemoria')) {
    const quien = operacion.tipo === 'echar' ? nucleo : dueno;
    if (quien !== -1) {
      viajes.push({
        desde: lineaEn(quien, linea),
        hacia: lineaEn('memoria', linea),
        que: contenido(quien),
        tramo: DESPUES,
      });
    }
  }
  return viajes;
}

/** Lo que va de un sitio a otro en un paso. Primero llega lo que estaba de camino y después sale lo nuevo. */
export function viajesDe(anterior: Estado, estado: Estado): readonly Viaje[] {
  const { configuracion } = estado;
  if (configuracion.ritmo === 'operacion') return deUnaVez(anterior, estado);
  const siguen = new Set(estado.sistema.mensajes.map(({ numero }) => numero));
  const estaban = new Set(anterior.sistema.mensajes.map(({ numero }) => numero));
  const llegan = anterior.sistema.mensajes.filter(({ numero }) => !siguen.has(numero));
  const salen = estado.sistema.mensajes.filter(({ numero }) => !estaban.has(numero));
  return [
    ...llegan.flatMap((uno) => alLlegar(configuracion, uno, salen.length === 0 ? ENTERO : ANTES)),
    ...salen.flatMap((uno) => salidasDe(configuracion, uno, llegan.length === 0 ? ENTERO : DESPUES)),
  ];
}

/** Cuándo le llega a cada pieza lo último que recibe en este paso. */
export function llegadasDe(viajes: readonly Viaje[]): ReadonlyMap<string, number> {
  const llegadas = new Map<string, number>();
  for (const { hacia, tramo = ENTERO } of viajes)
    llegadas.set(hacia, Math.max(tramo[1], llegadas.get(hacia) ?? 0));
  return llegadas;
}
