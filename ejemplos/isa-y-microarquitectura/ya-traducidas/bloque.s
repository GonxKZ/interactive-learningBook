    .globl bloque
    .globl cadena
bloque:
    # region: bloque
    .rept PARES
    mov %r8, %rsi
    mov %r9, %rdi
    .endr
    # endregion
    ret

cadena:
    .rept 1000
    add $1, %rax
    .endr
    ret

    .section .note.GNU-stack, "", @progbits
