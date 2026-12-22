        .intel_syntax noprefix
        .text
        .globl  escribe_al, escribe_eax, suma

# region: al
escribe_al:
        mov     rax, 3
        .p2align 6
otra_al:
        .rept   4
        mov     al, 3                   # solo cambia los 8 bits bajos de rax
        movzx   eax, al                 # rax = esos 8 bits, y ceros delante
        imul    rax, rsi
        .endr
        sub     rdi, 1
        jnz     otra_al
        ret
# endregion

# region: eax
escribe_eax:
        mov     rax, 3
        .p2align 6
otra_eax:
        .rept   4
        mov     eax, 3                  # cambia los 32 bajos y pone a cero los demás
        movzx   eax, al
        imul    rax, rsi
        .endr
        sub     rdi, 1
        jnz     otra_eax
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
