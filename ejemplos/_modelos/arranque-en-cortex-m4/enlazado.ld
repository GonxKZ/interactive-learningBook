ENTRY(reinicio)

MEMORY {
    FLASH (rx)  : ORIGIN = 0x08000000, LENGTH = 512K
    SRAM  (rwx) : ORIGIN = 0x20000000, LENGTH = 128K
}

SECTIONS {
    .text : { KEEP(*(.vectores)) *(.text*) *(.rodata*) } > FLASH
    .data : { datos = .; *(.data*); . = ALIGN(4); fin_datos = .; } > SRAM AT > FLASH
    copia_de_datos = LOADADDR(.data);
    .bss (NOLOAD) : { bss = .; *(.bss*); . = ALIGN(4); fin_bss = .; } > SRAM
    fin_de_pila = ORIGIN(SRAM) + LENGTH(SRAM);
}
