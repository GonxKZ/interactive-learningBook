/**
 * Las cuentas del dibujo del renombrado, sin nada de pantalla: cómo queda escrita una instrucción cuando sus nombres
 * pasan a ser registros, cuánto rato trabaja, a quién espera y por dónde va el hilo de cada nombre a su registro.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { LATENCIA, motor, porQueEspera } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import type { EnElNucleo, Estado } from '#dominio/instrumentos/ins-renombrador/motor.ts';
import type { Instruccion } from '#dominio/instrumentos/ins-renombrador/programas.ts';

export const idDeInstruccion = (lugar: number): IdPieza => `programa/${lugar + 1}`;
export const idDeRegistro = (registro: number): IdPieza => `registros/p${registro}`;
export const idDeNombre = (nombre: string): IdPieza => `tabla/${nombre}`;

// — La instrucción, ya sin nombres ——————————————————————————————————————————————————————————

/** Un trozo de lo que queda después de renombrar. `falta` si es un operando que nadie ha calculado todavía. */
export interface Trozo {
  readonly texto: string;
  readonly papel: 'signo' | 'lee' | 'escribe';
  readonly falta: boolean;
}

const signo = (texto: string): Trozo => ({ texto, papel: 'signo', falta: false });

/** Lo que va entre corchetes detrás del registro: « + 8». */
const loLejos = (texto: string): string => /\[\w+([^\]]*)\]/u.exec(texto)?.[1] ?? '';

/** Lo que calcula, escrito como en la tabla del capítulo: «P6 = P5 × P3». Vacío si aún no ha entrado. */
export function renombrada(
  { operacion, texto, dato }: Instruccion,
  { fase, lee, destino }: EnElNucleo,
  registros: Estado['registros'],
): readonly Trozo[] {
  if (fase === 'fuera') return [];
  const leido = (registro: number): Trozo => ({
    texto: `P${registro}`,
    papel: 'lee',
    falta: fase === 'espera' && registros[registro - 1]?.listo === false,
  });
  const operandos = lee.map(leido);
  const [direccion, ...valores] = operandos;
  const enMemoria = direccion === undefined ? [] : [signo('['), direccion, signo(`${loLejos(texto)}]`)];
  if (operacion === 'guarda') return [...enMemoria, signo(' = '), ...valores];
  const escribe: readonly Trozo[] = [
    { texto: `P${destino ?? 0}`, papel: 'escribe', falta: false },
    signo(' = '),
  ];
  const conSigno = (cual: string): readonly Trozo[] =>
    operandos.flatMap((operando, lugar) => (lugar === 0 ? [operando] : [signo(cual), operando]));
  switch (operacion) {
    case 'pone':
      return [...escribe, signo(String(dato))];
    case 'carga':
      return [...escribe, ...enMemoria];
    case 'multiplica':
      return [...escribe, ...conSigno(' × ')];
    case 'suma':
      return [...escribe, ...conSigno(' + '), ...(dato === 0 ? [] : [signo(` + ${dato}`)])];
  }
}

// — Los ciclos ——————————————————————————————————————————————————————————————————————————————

/** Los ciclos que se ven a la vez. Con más, la regla se corre y deja atrás los primeros. */
export const CICLOS_A_LA_VISTA = 16;
/** Los que se dejan ver detrás del de ahora: lo que tarda la más lenta. */
const POR_DELANTE = 4;

/** El primer ciclo que se ve. */
export const desdeQueCiclo = (ciclo: number): number => Math.max(0, ciclo - CICLOS_A_LA_VISTA + POR_DELANTE);

export interface Barra {
  /** De qué ciclo a qué ciclo trabaja, contado desde el primero que se ve. */
  readonly desde: number;
  readonly hasta: number;
}

/** El rato que trabaja una instrucción. `null` si aún no ha empezado o si ya ha quedado fuera de la regla. */
export function barraDe({ programa, instrucciones, ciclo }: Estado, lugar: number): Barra | null {
  const operacion = programa[lugar]?.operacion;
  const acaba = instrucciones[lugar]?.acaba ?? null;
  if (operacion === undefined || acaba === null) return null;
  const primero = desdeQueCiclo(ciclo);
  const [desde, hasta] = [acaba - LATENCIA[operacion] - primero, acaba - primero];
  return hasta <= 0 ? null : { desde: Math.max(0, desde), hasta };
}

/** Los ciclos que llevan número en la regla. El primero y el último que se ven, no: se saldrían por el canto. */
export function rayasDe(ciclo: number): readonly number[] {
  const primero = desdeQueCiclo(ciclo);
  const conSitio = Array.from({ length: CICLOS_A_LA_VISTA - 2 }, (_, i) => primero + i + 1);
  return conSitio.filter((cual) => cual % 5 === 0);
}

/** Lo que se lee en su renglón mientras no puede empezar. Vacío si ya puede. */
export function queEspera(estado: Estado, lugar: number): string {
  const esperas = porQueEspera(estado, lugar);
  const datos = esperas.filter(({ tipo }) => tipo === 'dato' || tipo === 'a-si-misma');
  if (datos.length > 0) return `espera ${datos.map(({ registro }) => `P${registro}`).join(' y ')}`;
  // A quién espera por él lo dice el hilo del margen.
  return esperas.length > 0 ? 'espera el nombre' : '';
}

/** La siguiente necesita un registro y no queda ninguno libre. Devuelve cuál es. */
export function enLaPuerta({ instrucciones, programa, libres, renombra }: Estado): number | null {
  const siguiente = instrucciones.findIndex(({ fase }) => fase === 'fuera');
  const pide = renombra && libres.length === 0 && (programa[siguiente]?.destino ?? null) !== null;
  return pide ? siguiente : null;
}

/** Por dónde va el programa: la primera que no ha acabado, o la última. */
export function porDondeVa({ instrucciones }: Estado): number {
  const primera = instrucciones.findIndex(({ fase }) => fase !== 'retirada' && fase !== 'hecha');
  return primera === -1 ? instrucciones.length - 1 : primera;
}

// — Los hilos de las que esperan ————————————————————————————————————————————————————————————

export interface Hilo {
  readonly de: IdPieza;
  readonly a: IdPieza;
  readonly camino: string;
}

/** Alto de un renglón en las unidades del dibujo de los hilos, que mide 10 de ancho. */
export const RENGLON = 100;

/** Por el margen, del renglón que espera al que tiene que hacer algo antes. Cuanto más lejos, más se separa. */
function porElMargen(desde: number, hasta: number): string {
  // Llega un poco más abajo de donde salen los suyos, para que en una cadena no se toquen.
  const [sale, llega] = [(desde + 0.3) * RENGLON, (hasta + 0.6) * RENGLON];
  const vuelo = Math.max(-3, 5 - 2 * Math.abs(desde - hasta));
  return `M10 ${sale}C${vuelo} ${sale} ${vuelo} ${llega} 10 ${llega}`;
}

/** La que se espera a sí misma: un hilo que sale de su renglón y vuelve a él. */
function lazo(renglon: number): string {
  const [sale, vuelve] = [(renglon + 0.2) * RENGLON, (renglon + 0.7) * RENGLON];
  return `M10 ${sale}C-4 ${sale - 12} -4 ${vuelve + 12} 10 ${vuelve}`;
}

/** A quién espera cada instrucción, según el motor. */
export function hilosDe(estado: Estado): readonly Hilo[] {
  return estado.instrucciones.flatMap((_, lugar) => {
    const de = idDeInstruccion(lugar);
    return (motor.examinar(estado, de)?.relaciones ?? []).flatMap(({ tipo, hacia }): readonly Hilo[] => {
      if (tipo !== 'espera') return [];
      const otra = estado.programa.findIndex((_, cual) => idDeInstruccion(cual) === hacia);
      return [{ de, a: hacia, camino: otra === -1 ? lazo(lugar) : porElMargen(lugar, otra) }];
    });
  });
}

// — De cada nombre a su registro ————————————————————————————————————————————————————————————

/** Registros en cada fila. Una va encima de los nombres, y la otra, debajo: así ningún hilo pisa un cajón. */
export const COLUMNAS = 8;
/** Lo que mide un cajón de ancho y lo que hay entre los nombres y cada fila, en las unidades del dibujo. */
const CAJON = 100;
export const HUECO = { ancho: COLUMNAS * CAJON, alto: 100 } as const;

export interface HiloDeNombre {
  readonly nombre: string;
  readonly registro: number;
  readonly arriba: boolean;
  readonly camino: string;
}

const centroDe = (columna: number): number => (columna + 0.5) * CAJON;

/**
 * De la fila de cada nombre al cajón en el que está. Si está justo encima, sube recto. Si no, sale recto, se tuerce por
 * el hueco y entra recto.
 */
export const hilosDeLosNombres = ({ tabla }: Estado): readonly HiloDeNombre[] =>
  Object.entries(tabla).map(([nombre, registro], lugar) => {
    const [sale, llega] = [centroDe(lugar), centroDe((registro - 1) % COLUMNAS)];
    const arriba = registro <= COLUMNAS;
    const [de, a] = arriba ? [HUECO.alto, 0] : [0, HUECO.alto];
    const medio = HUECO.alto / 2;
    const camino =
      sale === llega
        ? `M${sale} ${de}V${a}`
        : `M${sale} ${de}C${sale} ${medio} ${llega} ${medio} ${llega} ${a}`;
    return { nombre, registro, arriba, camino };
  });

export type Situacion = 'libre' | 'con-nombre' | 'por-soltar';

/** Cómo está un registro: libre, con un nombre en él o esperando a que se retire la que lo sustituyó. */
export function situacionDe({ libres, tabla }: Estado, registro: number): Situacion {
  if (libres.includes(registro)) return 'libre';
  return Object.values(tabla).includes(registro) ? 'con-nombre' : 'por-soltar';
}
