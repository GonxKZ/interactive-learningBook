        .intel_syntax noprefix
        .text
        .globl  por_registro, misma_direccion, dos_mitades, suma

# region: registro
por_registro:                           # rdi: vueltas; rsi: dirección de 8 bytes
        xor     eax, eax
        .p2align 6
otra_por_registro:
        .rept   4
        add     rax, 1
        .endr
        sub     rdi, 1
        jnz     otra_por_registro
        ret
# endregion

# region: misma
misma_direccion:
        xor     eax, eax
        .p2align 6
otra_misma_direccion:
        .rept   4
        mov     [rsi], rax              # guarda rax en memoria
        mov     rax, [rsi]              # y lo vuelve a leer
        add     rax, 1
        .endr
        sub     rdi, 1
        jnz     otra_misma_direccion
        ret
# endregion

# region: mitades
dos_mitades:
        xor     eax, eax
        .p2align 6
otra_dos_mitades:
        .rept   4
        mov     [rsi], eax              # guarda 4 bytes
        mov     [rsi + 4], eax          # y otros 4 al lado
        mov     rax, [rsi]              # lee los 8 de una vez
        add     rax, 1
        .endr
        sub     rdi, 1
        jnz     otra_dos_mitades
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
