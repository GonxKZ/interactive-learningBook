        .intel_syntax noprefix
        .text
        .globl  encadenado, desde_cero, suma

# region: encadenado
encadenado:                             # rdi: vueltas, rsi: factor
        mov     rax, 3
        .p2align 6
otra_encadenada:
        .rept   4
        imul    rax, rsi                # rax = rax * rsi
        .endr
        sub     rdi, 1
        jnz     otra_encadenada
        ret
# endregion

# region: desde-cero
desde_cero:                             # rdi: vueltas, rsi: factor
        .p2align 6
otra_desde_cero:
        .rept   4
        mov     rax, 3                  # rax empieza de nuevo
        imul    rax, rsi                # rax = rax * rsi
        .endr
        sub     rdi, 1
        jnz     otra_desde_cero
        ret
# endregion

# region: regla
suma:                                   # ocho sumas encadenadas: ocho ciclos
        xor     eax, eax
        .p2align 6
otra_suma:
        .rept   8
        add     rax, rsi
        .endr
        sub     rdi, 1
        jnz     otra_suma
        ret
# endregion

        .section .note.GNU-stack, "", @progbits
