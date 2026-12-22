/** Los guiones con los que empiezan las escenas. El primero es el del capítulo, letra por letra. */

export const DEL_CAPITULO = `ENTRY(arrancar)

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
`;

/** Los datos se cargan directamente en la SRAM, y al apagar se pierden. */
export const SIN_AT = DEL_CAPITULO.replace(' AT > FLASH', '');

/** La copia de los datos se busca donde acaban las instrucciones, en vez de preguntar dónde está. */
export const TRAS_LAS_INSTRUCCIONES = DEL_CAPITULO.replace(
  '  .text     : { *(.text*) }          > FLASH\n',
  '  .text : {\n    *(.text*)\n    . = ALIGN(4);\n    datos_en_flash = .;\n  } > FLASH\n',
).replace('  datos_en_flash = LOADADDR(.data);\n', '');
