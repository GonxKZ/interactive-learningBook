/**
 * Los tipos que sabe enseñar `<Bytes>` y cómo reparte cada uno sus bits.
 */
export interface FormatoEntero {
  readonly anchura: 8 | 16 | 32 | 64;
  readonly conSigno: boolean;
}

/** Un bit de signo, `exponente` bits de exponente y `fraccion` bits de fracción, en ese orden. */
export interface FormatoFlotante {
  readonly exponente: number;
  readonly fraccion: number;
}

export const ENTEROS = {
  uint8: { anchura: 8, conSigno: false },
  int8: { anchura: 8, conSigno: true },
  uint16: { anchura: 16, conSigno: false },
  int16: { anchura: 16, conSigno: true },
  uint32: { anchura: 32, conSigno: false },
  int32: { anchura: 32, conSigno: true },
  uint64: { anchura: 64, conSigno: false },
  int64: { anchura: 64, conSigno: true },
} as const satisfies Record<string, FormatoEntero>;

export const FLOTANTES = {
  float16: { exponente: 5, fraccion: 10 },
  bfloat16: { exponente: 8, fraccion: 7 },
  float32: { exponente: 8, fraccion: 23 },
  float64: { exponente: 11, fraccion: 52 },
} as const satisfies Record<string, FormatoFlotante>;

/** Bytes de la unidad con la que cada codificación escribe el texto. El orden de los bytes solo afecta dentro de ella. */
export const TEXTOS = { utf8: 1, utf16: 2 } as const;

export type TipoEntero = keyof typeof ENTEROS;
export type TipoFlotante = keyof typeof FLOTANTES;
export type TipoDeTexto = keyof typeof TEXTOS;
export type TipoDeBytes = TipoEntero | TipoFlotante | TipoDeTexto;

export const esEntero = (tipo: string): tipo is TipoEntero => Object.hasOwn(ENTEROS, tipo);
export const esFlotante = (tipo: string): tipo is TipoFlotante => Object.hasOwn(FLOTANTES, tipo);
export const esTexto = (tipo: string): tipo is TipoDeTexto => Object.hasOwn(TEXTOS, tipo);
export const esTipoDeBytes = (tipo: string): tipo is TipoDeBytes =>
  esEntero(tipo) || esFlotante(tipo) || esTexto(tipo);

export const TIPOS_DE_BYTES: readonly string[] = [ENTEROS, FLOTANTES, TEXTOS].flatMap(Object.keys);
