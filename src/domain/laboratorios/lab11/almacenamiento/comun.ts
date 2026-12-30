/** Lo que comparten los dos motores: qué se guarda, cuánto ocupa y qué se cuenta. */

/** Una clave con su última versión. Cada escritura lleva el número siguiente, así se sabe cuál es más nueva. */
export interface Celda {
  readonly clave: number;
  readonly version: number;
}

/** Lo que pide un cliente. */
export type Operacion =
  | { readonly tipo: 'pon'; readonly clave: number }
  | { readonly tipo: 'borra'; readonly clave: number }
  | { readonly tipo: 'lee'; readonly clave: number }
  /** Todas las claves de un tramo, con las dos puntas incluidas. */
  | { readonly tipo: 'recorre'; readonly clave: number; readonly hasta: number };

/** Una escritura con su número. */
export interface Escritura {
  readonly clave: number;
  readonly version: number;
  readonly borra: boolean;
}

/** Tamaños en bytes. */
export interface Medidas {
  readonly pagina: number;
  /** Una clave con su valor. */
  readonly celda: number;
  readonly clave: number;
  /** Lo que lleva cada apunte del registro además de lo que apunta. */
  readonly cabeceraDeApunte: number;
}

/** Las reglas que se pueden quitar para ver qué protegen. */
export const REGLAS = [
  'apuntar-antes-de-contestar',
  'apuntar-antes-de-escribir-la-pagina',
  'guardar-la-pagina-entera',
  'estrenar-antes-de-tirar',
  'guardar-las-lapidas',
] as const;
export type Regla = (typeof REGLAS)[number];

/** Lo que ha pasado por el disco, en bytes y en páginas. */
export interface Cuentas {
  /** Lo que han escrito los clientes. */
  readonly deUsuario: number;
  /** Lo escrito en el registro y lo escrito en páginas o tablas. */
  readonly enElRegistro: number;
  readonly enLosDatos: number;
  /** Páginas traídas del disco para contestar a una consulta, y para poder escribir. */
  readonly leidasAlConsultar: number;
  readonly leidasAlEscribir: number;
  readonly consultas: number;
}

export const SIN_CUENTAS: Cuentas = {
  deUsuario: 0,
  enElRegistro: 0,
  enLosDatos: 0,
  leidasAlConsultar: 0,
  leidasAlEscribir: 0,
  consultas: 0,
};

export const sumar = (cuentas: Cuentas, mas: Partial<Cuentas>): Cuentas => ({
  deUsuario: cuentas.deUsuario + (mas.deUsuario ?? 0),
  enElRegistro: cuentas.enElRegistro + (mas.enElRegistro ?? 0),
  enLosDatos: cuentas.enLosDatos + (mas.enLosDatos ?? 0),
  leidasAlConsultar: cuentas.leidasAlConsultar + (mas.leidasAlConsultar ?? 0),
  leidasAlEscribir: cuentas.leidasAlEscribir + (mas.leidasAlEscribir ?? 0),
  consultas: cuentas.consultas + (mas.consultas ?? 0),
});

/** Dónde está una clave en una lista ordenada, o dónde tendría que estar. */
export function lugarDe(celdas: readonly { readonly clave: number }[], clave: number): number {
  let [desde, hasta] = [0, celdas.length];
  while (desde < hasta) {
    const medio = (desde + hasta) >> 1;
    if ((celdas[medio]?.clave ?? 0) < clave) desde = medio + 1;
    else hasta = medio;
  }
  return desde;
}

/** Pone una celda en su sitio de una lista ordenada, en lugar de la que tuviera la misma clave. */
export function conCelda<Una extends { readonly clave: number }>(
  celdas: readonly Una[],
  celda: Una,
): readonly Una[] {
  const lugar = lugarDe(celdas, celda.clave);
  const estaba = celdas[lugar]?.clave === celda.clave;
  return celdas.toSpliced(lugar, estaba ? 1 : 0, celda);
}

export function sinClave<Una extends { readonly clave: number }>(
  celdas: readonly Una[],
  clave: number,
): readonly Una[] {
  const lugar = lugarDe(celdas, clave);
  return celdas[lugar]?.clave === clave ? celdas.toSpliced(lugar, 1) : celdas;
}

export const buscarCelda = <Una extends { readonly clave: number }>(
  celdas: readonly Una[],
  clave: number,
): Una | undefined => {
  const celda = celdas[lugarDe(celdas, clave)];
  return celda?.clave === clave ? celda : undefined;
};
