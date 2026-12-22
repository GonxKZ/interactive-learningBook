/**
 * Lo que ha hecho `ld.lld` 21 con cada guion, y lo que ha quedado en la SRAM después de ejecutar el resultado tres
 * veces en Unicorn con ruido distinto. Cada variable lleva sus tres valores.
 */
import type { IdDePrograma } from '../programas.ts';

export interface EnlaceReal {
  readonly programa: IdDePrograma;
  readonly guion: string;
  readonly errores: readonly string[];
  readonly secciones: readonly (readonly [
    nombre: string,
    vma: number,
    lma: number,
    tamano: number,
    conBytes: boolean,
  ])[];
  readonly simbolos: Readonly<Record<string, number>>;
  readonly fallo: number | null;
  readonly variables: Readonly<Record<string, readonly number[]>>;
}

export const ENLACES: Readonly<Record<string, EnlaceReal>> = {
  'el-del-capitulo': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x080000e4, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'sin-at': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x20000000, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      datos_en_flash: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x2265b1f5, 0xf4bea973, 0x3ceb3ffd],
      'caja+4': [0x91b7584a, 0xdcf4bb99, 0x97b75092],
      'caja+8': [0xd8f16adf, 0xf2a4d27b, 0x8b529b4a],
      'caja+12': [0xcd613e30, 0xd95bafc8, 0x21636369],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x293f2e02, 0xeac7f686, 0x47f5a786],
    },
  },
  'sin-borrar-mitad': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    *(.bss*)
    ceros_inicio = .;
    *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x080000e4, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      ceros_inicio: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000000, 0x00000004, 0x00000004],
      'caja+4': [0x00000001, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000003, 0x00000007, 0x00000007],
      'caja+12': [0xffffffff, 0xffffffff, 0xffffffff],
      pasos: [0x7ed4d57b, 0xd5e34f41, 0xa02f42c3],
      huella: [0x00000c25, 0x2b491044, 0x94b2b8fd],
    },
  },
  'tras-las-instrucciones': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) . = ALIGN(4); datos_en_flash = .; }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 220, true],
      ['.data', 0x20000000, 0x080000e4, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'tabla-de-mas': {
    programa: 'con-paredes',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) . = ALIGN(4); datos_en_flash = .; }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 220, true],
      ['.rodata', 0x080000e4, 0x080000e4, 8, true],
      ['.data', 0x20000000, 0x080000ec, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      paredes: 0x080000e4,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000000, 0x00000000, 0x00000000],
      'caja+4': [0xfffffff7, 0xfffffff7, 0xfffffff7],
      'caja+8': [0x00000008, 0x00000008, 0x00000008],
      'caja+12': [0xffffffff, 0xffffffff, 0xffffffff],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x00001ee2, 0x00001ee2, 0x00001ee2],
    },
  },
  'tabla-bien': {
    programa: 'con-paredes',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.rodata', 0x080000e4, 0x080000e4, 8, true],
      ['.data', 0x20000000, 0x080000ec, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      paredes: 0x080000e4,
      datos_en_flash: 0x080000ec,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'tabla-detras': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH
  .vectores : { KEEP(*(.vectores)) } > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.text', 0x08000000, 0x08000000, 218, true],
      ['.vectores', 0x080000dc, 0x080000dc, 8, true],
      ['.data', 0x20000000, 0x080000e4, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      paso: 0x08000000,
      huella_de_la_caja: 0x08000034,
      main: 0x08000054,
      arrancar: 0x08000084,
      vectores: 0x080000dc,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: 0x20000c00,
    variables: {
      caja: [0x2265b1f5, 0xf4bea973, 0x3ceb3ffd],
      'caja+4': [0x91b7584a, 0xdcf4bb99, 0x97b75092],
      'caja+8': [0xd8f16adf, 0xf2a4d27b, 0x8b529b4a],
      'caja+12': [0xcd613e30, 0xd95bafc8, 0x21636369],
      pasos: [0x7ed4d57b, 0xd5e34124, 0xa02f34a6],
      huella: [0xc2ce6f44, 0x2b491044, 0x94b2b8fd],
    },
  },
  'no-cabe': {
    programa: 'recorrido',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: ["section '.bss' will not fit in region 'SRAM': overflowed by 248 bytes"],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  '16k': {
    programa: 'recorrido',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 16K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 246, true],
      ['.data', 0x20000000, 0x08000100, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8408, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x080000a8,
      datos_en_flash: 0x08000100,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      recorrido: 0x20000024,
      huella: 0x200020f4,
      ceros_fin: 0x200020f8,
      tope_de_la_pila: 0x20004000,
    },
    fallo: 0x20002000,
    variables: {},
  },
  'pila-que-cabe': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  .pila (NOLOAD) : { . = . + 1024; } > SRAM
  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x080000e4, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
      ['.pila', 0x20000028, 0x20000028, 1024, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'pila-que-no-cabe': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  .pila (NOLOAD) : { . = . + 8K; } > SRAM
  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: ["section '.pila' will not fit in region 'SRAM': overflowed by 40 bytes"],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  'sin-regiones': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: ['línea 7: memory region not defined: SRAM'],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  'flash-pequena': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 240
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: ["section '.data' will not fit in region 'FLASH': overflowed by 20 bytes"],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  'sin-simbolo': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: ['undefined symbol: datos_fin'],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  'punto-atras': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
    . = datos_inicio;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [
      "línea 20: unable to move location counter (0x20000020) backward to 0x20000000 for section '.data'",
    ],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  'bss-antes': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH


  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.bss', 0x20000000, 0x20000000, 8, false],
      ['.data', 0x20000008, 0x080000e4, 32, true],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      pasos: 0x20000000,
      ceros_inicio: 0x20000000,
      huella: 0x20000004,
      caja: 0x20000008,
      datos_inicio: 0x20000008,
      ceros_fin: 0x20000008,
      datos_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'pila-abajo': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + 1K;

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .pila (NOLOAD) : { . = . + 1K; } > SRAM
  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.pila', 0x20000000, 0x20000000, 1024, false],
      ['.data', 0x20000400, 0x080000e4, 32, true],
      ['.bss', 0x20000420, 0x20000420, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000400,
      datos_inicio: 0x20000400,
      tope_de_la_pila: 0x20000400,
      pasos: 0x20000420,
      datos_fin: 0x20000420,
      ceros_inicio: 0x20000420,
      huella: 0x20000424,
      ceros_fin: 0x20000428,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  alineada: {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    . = ALIGN(256);
    . = . + 1; . = ALIGN(16); datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x080000e4, 48, true],
      ['.bss', 0x20000030, 0x20000030, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000010,
      datos_inicio: 0x20000010,
      pasos: 0x20000030,
      datos_fin: 0x20000030,
      ceros_inicio: 0x20000030,
      huella: 0x20000034,
      ceros_fin: 0x20000038,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000000, 0x00000000, 0x00000000],
      'caja+4': [0x00000000, 0x00000000, 0x00000000],
      'caja+8': [0x00000000, 0x00000000, 0x00000000],
      'caja+12': [0x00000000, 0x00000000, 0x00000000],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x000000ff, 0x000000ff, 0x000000ff],
    },
  },
  'pila-fuera': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + 16K;

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x080000e4, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20004000,
    },
    fallo: 0x20003ff8,
    variables: {
      caja: [0x00000000, 0x00000000, 0x00000000],
      'caja+4': [0x00000001, 0x00000001, 0x00000001],
      'caja+8': [0x00000003, 0x00000003, 0x00000003],
      'caja+12': [0xffffffff, 0xffffffff, 0xffffffff],
      pasos: [0x00000000, 0x00000000, 0x00000000],
      huella: [0x00000000, 0x00000000, 0x00000000],
    },
  },
  'se-pisan': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x08000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [
      'section .vectores virtual address range overlaps with .data',
      'section .data virtual address range overlaps with .text',
      'section .text virtual address range overlaps with .bss',
      'section .text load address range overlaps with .bss',
    ],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  'constantes-con-las-instrucciones': {
    programa: 'con-paredes',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text* .rodata*) } > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 226, true],
      ['.data', 0x20000000, 0x080000ec, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      paredes: 0x0800005c,
      main: 0x08000064,
      arrancar: 0x08000094,
      datos_en_flash: 0x080000ec,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'constantes-tras-las-instrucciones': {
    programa: 'con-paredes',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) *(.rodata*) } > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 228, true],
      ['.data', 0x20000000, 0x080000ec, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      paredes: 0x080000e4,
      datos_en_flash: 0x080000ec,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'flash-de-200': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 200
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [
      "section '.text' will not fit in region 'FLASH': overflowed by 26 bytes",
      "section '.data' will not fit in region 'FLASH': overflowed by 60 bytes",
    ],
    secciones: [],
    simbolos: {},
    fallo: null,
    variables: {},
  },
  'sram-descuadrada': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000001, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM) - 1;

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000004, 0x080000e8, 32, true],
      ['.bss', 0x20000024, 0x20000024, 8, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e8,
      caja: 0x20000004,
      datos_inicio: 0x20000004,
      pasos: 0x20000024,
      datos_fin: 0x20000024,
      ceros_inicio: 0x20000024,
      huella: 0x20000028,
      ceros_fin: 0x2000002c,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  'ceros-que-viajan': {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*) *(.bss*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x080000e4, 40, true],
      ['.bss', 0x20000028, 0x0800010c, 0, false],
    ],
    simbolos: {
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      huella: 0x20000024,
      datos_fin: 0x20000028,
      ceros_fin: 0x20000028,
      ceros_inicio: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
  cuentas: {
    programa: 'caja',
    guion: `ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .data : {
    datos_inicio = .;
    *(.data*)
    . = ALIGN(4);
    datos_fin = .;
  } > SRAM AT > FLASH
  datos_en_flash = LOADADDR(.data);

  .bss (NOLOAD) : {
    ceros_inicio = .;
    *(.bss*) *(COMMON)
    . = ALIGN(4);
    ceros_fin = .;
  } > SRAM

  cuanto = SIZEOF(.data) + SIZEOF(.bss);
  donde = ADDR(.bss) - ORIGIN(SRAM);
  /DISCARD/ : { *(.ARM.exidx*) }
}
`,
    errores: [],
    secciones: [
      ['.vectores', 0x08000000, 0x08000000, 8, true],
      ['.text', 0x08000008, 0x08000008, 218, true],
      ['.data', 0x20000000, 0x080000e4, 32, true],
      ['.bss', 0x20000020, 0x20000020, 8, false],
    ],
    simbolos: {
      donde: 0x00000020,
      cuanto: 0x00000028,
      vectores: 0x08000000,
      paso: 0x08000008,
      huella_de_la_caja: 0x0800003c,
      main: 0x0800005c,
      arrancar: 0x0800008c,
      datos_en_flash: 0x080000e4,
      caja: 0x20000000,
      datos_inicio: 0x20000000,
      pasos: 0x20000020,
      datos_fin: 0x20000020,
      ceros_inicio: 0x20000020,
      huella: 0x20000024,
      ceros_fin: 0x20000028,
      tope_de_la_pila: 0x20002000,
    },
    fallo: null,
    variables: {
      caja: [0x00000008, 0x00000008, 0x00000008],
      'caja+4': [0xffffffff, 0xffffffff, 0xffffffff],
      'caja+8': [0x00000007, 0x00000007, 0x00000007],
      'caja+12': [0x00000001, 0x00000001, 0x00000001],
      pasos: [0x0000000a, 0x0000000a, 0x0000000a],
      huella: [0x0003bd5f, 0x0003bd5f, 0x0003bd5f],
    },
  },
};
