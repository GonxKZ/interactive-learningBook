/**
 * Las secciones que ocupan memoria en cada archivo compilado del capítulo, y los nombres que usa y no define, tal
 * como los da `llvm-readelf` 21. De una sección de tipo `NOBITS` no hay bytes en el archivo.
 */
export const COMPILADOS: Readonly<
  Record<
    string,
    {
      readonly secciones: readonly (readonly [
        nombre: string,
        tipo: string,
        tamano: number,
        alineacion: number,
      ])[];
      readonly pide: readonly string[];
    }
  >
> = {
  'caja.o': {
    secciones: [
      ['.text', 'PROGBITS', 82, 4],
      ['.ARM.exidx', 'ARM_EXIDX', 16, 4],
      ['.data', 'PROGBITS', 32, 4],
    ],
    pide: [],
  },
  'caja-con-paredes.o': {
    secciones: [
      ['.text', 'PROGBITS', 82, 4],
      ['.ARM.exidx', 'ARM_EXIDX', 16, 4],
      ['.rodata', 'PROGBITS', 8, 4],
      ['.data', 'PROGBITS', 32, 4],
    ],
    pide: [],
  },
  'main.o': {
    secciones: [
      ['.text', 'PROGBITS', 46, 4],
      ['.ARM.exidx', 'ARM_EXIDX', 8, 4],
      ['.bss', 'NOBITS', 8, 4],
    ],
    pide: ['huella_de_la_caja', 'paso'],
  },
  'main-largo.o': {
    secciones: [
      ['.text', 'PROGBITS', 74, 4],
      ['.ARM.exidx', 'ARM_EXIDX', 8, 4],
      ['.bss', 'NOBITS', 8408, 4],
    ],
    pide: ['caja', 'huella_de_la_caja', 'paso'],
  },
  'arranque.o': {
    secciones: [
      ['.text', 'PROGBITS', 86, 4],
      ['.ARM.exidx', 'ARM_EXIDX', 8, 4],
      ['.vectores', 'PROGBITS', 8, 4],
    ],
    pide: [
      'ceros_fin',
      'ceros_inicio',
      'datos_en_flash',
      'datos_fin',
      'datos_inicio',
      'main',
      'tope_de_la_pila',
    ],
  },
};
