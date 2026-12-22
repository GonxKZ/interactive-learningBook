ENTRY(arrancar)

MEMORY {
  FLASH (rx) : ORIGIN = 0x08000000, LENGTH = 128K
  SRAM (rwx) : ORIGIN = 0x20000000, LENGTH = 8K
}

tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);

SECTIONS {
  .vectores : { KEEP(*(.vectores)) } > FLASH
  .text : { *(.text*) *(.rodata*) } > FLASH
  .bss (NOLOAD) : { *(.bss*) *(COMMON) } > SRAM
  /DISCARD/ : { *(.ARM.exidx*) }
}
