        .intel_syntax noprefix
        .text
        .globl  sumas, copias, suma

# region: sumas
sumas:                                  # 16 sumas por vuelta, cada una con lo que dio la anterior
        xor     eax, eax
        .p2align 6
otra_ronda_de_sumas:
        .rept   4
        lea     rcx, [rax + 1]          # rcx = rax + 1
        lea     rdx, [rcx + 1]
        lea     r8, [rdx + 1]
        lea     rax, [r8 + 1]
        .endr
        sub     rdi, 1
        jnz     otra_ronda_de_sumas
        ret
# endregion

# region: copias
copias:                                 # 16 copias por vuelta, cada una de la anterior
        xor     eax, eax
        .p2align 6
otra_ronda_de_copias:
        .rept   4
        mov     rcx, rax                # rcx = rax
        mov     rdx, rcx
        mov     r8, rdx
        mov     rax, r8
        .endr
        sub     rdi, 1
        jnz     otra_ronda_de_copias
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
