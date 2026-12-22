        .intel_syntax noprefix
        .text
        .globl  una_cadena, dos_cadenas, cuatro_cadenas, ocho_cadenas

# region: una
una_cadena:                             # rdi: vueltas, rsi: el factor
        .p2align 6
otra_de_una:
        imul    rax, rsi
        imul    rax, rsi
        imul    rax, rsi
        imul    rax, rsi
        imul    rax, rsi
        imul    rax, rsi
        imul    rax, rsi
        imul    rax, rsi
        sub     rdi, 1
        jnz     otra_de_una
        ret
# endregion

# region: dos
dos_cadenas:
        .p2align 6
otra_de_dos:
        imul    rax, rsi
        imul    rcx, rsi
        imul    rax, rsi
        imul    rcx, rsi
        imul    rax, rsi
        imul    rcx, rsi
        imul    rax, rsi
        imul    rcx, rsi
        sub     rdi, 1
        jnz     otra_de_dos
        ret
# endregion

# region: cuatro
cuatro_cadenas:
        .p2align 6
otra_de_cuatro:
        imul    rax, rsi
        imul    rcx, rsi
        imul    rdx, rsi
        imul    r8, rsi
        imul    rax, rsi
        imul    rcx, rsi
        imul    rdx, rsi
        imul    r8, rsi
        sub     rdi, 1
        jnz     otra_de_cuatro
        ret
# endregion

# region: ocho
ocho_cadenas:
        push    rbx                     # rbx es de quien nos llama: se le devuelve igual
        .p2align 6
otra_de_ocho:
        imul    rax, rsi
        imul    rcx, rsi
        imul    rdx, rsi
        imul    r8, rsi
        imul    r9, rsi
        imul    r10, rsi
        imul    r11, rsi
        imul    rbx, rsi
        sub     rdi, 1
        jnz     otra_de_ocho
        pop     rbx
        ret
# endregion

        .section .note.GNU-stack, "", @progbits
