ENTRY(arrancar)

MEMORY {
  FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text     : { *(.text*) }          > FLASH
  .rodata   : { *(.rodata*) }        > FLASH

  .init_array : {
    antes_inicio = .;
    KEEP(*(SORT_BY_INIT_PRIORITY(.init_array.*)))
    KEEP(*(.init_array))
    antes_fin = .;
  } > FLASH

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
