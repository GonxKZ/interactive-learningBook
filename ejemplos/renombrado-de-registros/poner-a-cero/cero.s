        .intel_syntax noprefix
        .text
        .globl  seguidas, con_and, con_mov, con_xor, suma

# region: seguidas
seguidas:
        mov     rax, 3
        .p2align 6
otra_seguida:
        imul    rax, rsi
        imul    rax, rsi
        sub     rdi, 1
        jnz     otra_seguida
        ret
# endregion

# region: con-and
con_and:
        mov     rax, 3
        .p2align 6
otra_con_and:
        imul    rax, rsi
        and     eax, 0                  # pone rax a cero
        imul    rax, rsi
        sub     rdi, 1
        jnz     otra_con_and
        ret
# endregion

# region: con-mov
con_mov:
        mov     rax, 3
        .p2align 6
otra_con_mov:
        imul    rax, rsi
        mov     eax, 0                  # pone rax a cero
        imul    rax, rsi
        sub     rdi, 1
        jnz     otra_con_mov
        ret
# endregion

# region: con-xor
con_xor:
        mov     rax, 3
        .p2align 6
otra_con_xor:
        imul    rax, rsi
        xor     eax, eax                # pone rax a cero
        imul    rax, rsi
        sub     rdi, 1
        jnz     otra_con_xor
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
