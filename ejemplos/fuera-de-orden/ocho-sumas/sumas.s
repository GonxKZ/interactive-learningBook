        .intel_syntax noprefix
        .text
        .globl  una_cadena, dos_cadenas, cuatro_cadenas, ocho_cadenas, ocho_largas

# region: una
una_cadena:                             # rdi: vueltas, rsi: lo que se suma
        .p2align 6
otra_de_una:
        add     rax, rsi
        add     rax, rsi
        add     rax, rsi
        add     rax, rsi
        add     rax, rsi
        add     rax, rsi
        add     rax, rsi
        add     rax, rsi
        sub     rdi, 1
        jnz     otra_de_una
        ret
# endregion

# region: dos
dos_cadenas:
        .p2align 6
otra_de_dos:
        add     rax, rsi
        add     rcx, rsi
        add     rax, rsi
        add     rcx, rsi
        add     rax, rsi
        add     rcx, rsi
        add     rax, rsi
        add     rcx, rsi
        sub     rdi, 1
        jnz     otra_de_dos
        ret
# endregion

# region: cuatro
cuatro_cadenas:
        .p2align 6
otra_de_cuatro:
        add     rax, rsi
        add     rcx, rsi
        add     rdx, rsi
        add     r8, rsi
        add     rax, rsi
        add     rcx, rsi
        add     rdx, rsi
        add     r8, rsi
        sub     rdi, 1
        jnz     otra_de_cuatro
        ret
# endregion

# region: ocho
ocho_cadenas:
        push    rbx                     # rbx es de quien nos llama: se le devuelve igual
        .p2align 6
otra_de_ocho:
        add     rax, rsi
        add     rcx, rsi
        add     rdx, rsi
        add     r8, rsi
        add     r9, rsi
        add     r10, rsi
        add     r11, rsi
        add     rbx, rsi
        sub     rdi, 1
        jnz     otra_de_ocho
        pop     rbx
        ret
# endregion

# region: largas
ocho_largas:                            # las mismas ocho cadenas, con 48 sumas por vuelta
        push    rbx
        .p2align 6
otra_larga:
        .rept   6
        add     rax, rsi
        add     rcx, rsi
        add     rdx, rsi
        add     r8, rsi
        add     r9, rsi
        add     r10, rsi
        add     r11, rsi
        add     rbx, rsi
        .endr
        sub     rdi, 1
        jnz     otra_larga
        pop     rbx
        ret
# endregion

        .section .note.GNU-stack, "", @progbits
