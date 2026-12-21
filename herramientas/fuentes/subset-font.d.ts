/** Tipos de subset-font 2.10, que no los publica. Solo las opciones que usa `preparar.ts`. */
declare module 'subset-font' {
  interface IntervaloDeEje {
    readonly min: number;
    readonly max: number;
    readonly default?: number;
  }

  interface OpcionesDeRecorte {
    readonly targetFormat?: 'sfnt' | 'woff' | 'woff2';
    readonly preserveNameIds?: readonly number[];
    readonly keepFeatures?: readonly string[];
    readonly variationAxes?: Readonly<Record<string, number | IntervaloDeEje>>;
    readonly noHinting?: boolean;
    readonly dropTables?: readonly string[];
    readonly keepAllGlyphs?: boolean;
  }

  /** Necesita un `Buffer`: con un `Uint8Array` sin más no reconoce el formato. */
  export default function subsetFont(
    fuente: Buffer,
    texto: string,
    opciones?: OpcionesDeRecorte,
  ): Promise<Buffer>;
}
