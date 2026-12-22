/**
 * Cómo coloca un compilador de C los campos de un `struct` en x86-64 con Linux.
 *
 * Las reglas son las de la ABI de System V para x86-64 (tabla de tipos escalares y apartado de
 * agregados): cada campo va en el primer desplazamiento libre que respete su alineación, el `struct`
 * se alinea como su campo más exigente y su tamaño se redondea a un múltiplo de esa alineación. Las
 * mismas reglas valen para los miembros escalares de una clase de C++.
 */

export type Escalar = 'char' | 'short' | 'int' | 'long' | 'float' | 'double' | 'puntero';

export interface Medidas {
  readonly tamano: number;
  readonly alineacion: number;
}

/** Tamaño y alineación de cada tipo escalar, de la tabla de la ABI. */
export const ESCALARES: Readonly<Record<Escalar, Medidas>> = {
  char: { tamano: 1, alineacion: 1 },
  short: { tamano: 2, alineacion: 2 },
  int: { tamano: 4, alineacion: 4 },
  long: { tamano: 8, alineacion: 8 },
  float: { tamano: 4, alineacion: 4 },
  double: { tamano: 8, alineacion: 8 },
  puntero: { tamano: 8, alineacion: 8 },
};

export interface Campo<Tipo extends string = Escalar> {
  readonly nombre: string;
  readonly tipo: Tipo;
}

export interface CampoColocado<Tipo extends string = Escalar> extends Campo<Tipo> {
  readonly desplazamiento: number;
  readonly tamano: number;
}

export interface DisposicionDeStruct {
  readonly campos: readonly CampoColocado[];
  /** Lo que devuelve `sizeof`. */
  readonly tamano: number;
  readonly alineacion: number;
  /** Hasta dónde llegan los datos, sin el relleno del final. */
  readonly tamanoDeDatos: number;
}

export function alinear(valor: number, alineacion: number): number {
  return Math.ceil(valor / alineacion) * alineacion;
}

export function disponerStruct(campos: readonly Campo[]): DisposicionDeStruct {
  let fin = 0;
  let alineacion = 1;
  const colocados = campos.map((campo): CampoColocado => {
    const medidas = ESCALARES[campo.tipo];
    const desplazamiento = alinear(fin, medidas.alineacion);
    fin = desplazamiento + medidas.tamano;
    alineacion = Math.max(alineacion, medidas.alineacion);
    return { ...campo, desplazamiento, tamano: medidas.tamano };
  });
  return { campos: colocados, tamano: alinear(fin, alineacion), alineacion, tamanoDeDatos: fin };
}
