        .intel_syntax noprefix
        .text
        .globl  con_sub, con_dec, suma

# region: con-sub
con_sub:
        mov     rax, 3
        .p2align 6
otra_con_sub:
        .rept   4
        sbb     rax, rax                # rax = 0, o -1 si había acarreo
        imul    rax, rsi                # escribe rax y también las banderas
        .endr
        sub     rdi, 1                  # escribe todas las banderas
        jnz     otra_con_sub
        ret
# endregion

# region: con-dec
con_dec:
        mov     rax, 3
        .p2align 6
otra_con_dec:
        .rept   4
        sbb     rax, rax
        imul    rax, rsi
        .endr
        dec     rdi                     # escribe todas menos el acarreo
        jnz     otra_con_dec
        ret
# endregion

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

        .section .note.GNU-stack, "", @progbits
