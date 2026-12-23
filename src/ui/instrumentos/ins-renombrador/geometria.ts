/**
 * Las cuentas del dibujo del renombrado, sin nada de pantalla: cómo queda escrita una instrucción cuando sus nombres
 * pasan a ser registros, cuánto rato ha estado en marcha y por dónde va el hilo de cada nombre a su registro.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { LATENCIA, motor } from '#dominio/instrumentos/ins-renombrador/motor.ts';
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

// — La regla de los ciclos ——————————————————————————————————————————————————————————————————

/** Los ciclos que se ven a la vez. Con más, la regla se corre y deja atrás los primeros. */
export const CICLOS_A_LA_VISTA = 24;

/** El primer ciclo que se ve. */
export const desdeQueCiclo = (ciclo: number): number => Math.max(0, ciclo - CICLOS_A_LA_VISTA + 2);

export interface Barra {
  /** De qué ciclo a qué ciclo trabaja, contado desde el primero que se ve. */
  readonly desde: number;
  readonly hasta: number;
  /** Hasta dónde lleva hecho. */
  readonly hecho: number;
}

/** El rato que trabaja una instrucción. `null` si aún no ha empezado o si ya ha quedado fuera de la regla. */
export function barraDe(estado: Estado, lugar: number): Barra | null {
  const operacion = estado.programa[lugar]?.operacion;
  const acaba = estado.instrucciones[lugar]?.acaba ?? null;
  if (operacion === undefined || acaba === null) return null;
  const primero = desdeQueCiclo(estado.ciclo);
  const [desde, hasta, hecho] = [acaba - LATENCIA[operacion], acaba, Math.min(acaba, estado.ciclo + 1)].map(
    (cuando) => Math.max(0, cuando - primero),
  );
  return desde === undefined || hasta === undefined || hecho === undefined || hasta === 0
    ? null
    : { desde, hasta, hecho };
}

/** La primera que no se ha retirado: por ahí va el programa, y ahí se queda puesta la lista. */
export function porDondeVa({ instrucciones }: Estado): number {
  const primera = instrucciones.findIndex(({ fase }) => fase !== 'retirada');
  return primera === -1 ? instrucciones.length - 1 : primera;
}

/** La siguiente necesita un registro y no queda ninguno libre. Devuelve cuál es. */
export function sinRegistro({ instrucciones, programa, libres, renombra }: Estado): number | null {
  const siguiente = instrucciones.findIndex(({ fase }) => fase === 'fuera');
  const pide = renombra && libres.length === 0 && (programa[siguiente]?.destino ?? null) !== null;
  return pide ? siguiente : null;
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
  const [sale, llega] = [(desde + 0.3) * RENGLON, (hasta + 0.5) * RENGLON];
  const vuelo = Math.max(-3, 5 - 2 * Math.abs(desde - hasta));
  return `M10 ${sale}C${vuelo} ${sale} ${vuelo} ${llega} 10 ${llega}`;
}

/** La que se espera a sí misma: un hilo que sale de su renglón y vuelve a él. */
function lazo(renglon: number): string {
  const [sale, vuelve] = [(renglon + 0.2) * RENGLON, (renglon + 0.62) * RENGLON];
  return `M10 ${sale}C-3 ${sale - 12} -3 ${vuelve + 12} 10 ${vuelve}`;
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

/** Registros en cada fila del armario. Los nombres van encima, uno en cada columna. */
export const COLUMNAS = 6;

/** Lo que mide un hueco en las unidades del dibujo, que cuenta desde el borde de abajo de la tabla. */
export const HUECO = { ancho: 100, alto: 100, paso: 36 } as const;

/** Dónde empieza el cajón dentro de su hueco. Por lo que queda a su izquierda bajan los hilos. */
const CANTO = 13;
const CARRIL = 7;

export const filasDe = ({ registros }: Estado): number => Math.ceil(registros.length / COLUMNAS);

/**
 * El hilo que va de un nombre al registro en el que está. Si el cajón está justo debajo, baja recto. Si no, va por el
 * paso que hay entre la tabla y el armario y baja por el canal de al lado de su cajón, sin pisar ninguno.
 */
export function hiloDelNombre(columna: number, registro: number): string {
  const [columnaDelCajon, fila] = [(registro - 1) % COLUMNAS, Math.floor((registro - 1) / COLUMNAS)];
  const sale = columna * HUECO.ancho + 56;
  if (fila === 0 && columnaDelCajon === columna) return `M${sale} 0V${HUECO.paso}`;
  // Cada nombre tiene su altura en el paso, y así dos hilos que se cruzan no se confunden.
  const alto = HUECO.paso * (0.3 + 0.16 * columna);
  const canal = columnaDelCajon * HUECO.ancho + CARRIL;
  return `M${sale} 0V${alto}H${canal}V${HUECO.paso + (fila + 0.5) * HUECO.alto}H${columnaDelCajon * HUECO.ancho + CANTO}`;
}

export type Situacion = 'libre' | 'con-nombre' | 'por-soltar';

/** Cómo está un registro: libre, con un nombre encima o esperando a que se retire la que lo sustituyó. */
export function situacionDe({ libres, tabla }: Estado, registro: number): Situacion {
  if (libres.includes(registro)) return 'libre';
  return Object.values(tabla).includes(registro) ? 'con-nombre' : 'por-soltar';
}
