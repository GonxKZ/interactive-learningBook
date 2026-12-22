        .intel_syntax noprefix

# region: relleno
        .macro  cero                    # dos instrucciones que no gastan registro físico
        xor     r8d, r8d
        xor     r10d, r10d
        .endm

        .macro  nada                    # dos instrucciones que no hacen nada
        nop
        nop
        .endm
# endregion

# region: prueba
        .macro  prueba relleno, cuantas
        .text
        .p2align 6
\relleno\()_\cuantas:                   # rdi: vueltas; xmm0 y xmm1: dos números
        .rept   12
        sqrtsd  xmm0, xmm0              # cadena A: doce raíces cuadradas, una detrás de otra
        .endr
        .rept   \cuantas / 2
        \relleno
        .endr
        .rept   12
        sqrtsd  xmm1, xmm1              # cadena B: otras doce, que no dependen de las de A
        .endr
        .rept   \cuantas / 2
        \relleno
        .endr
        sub     rdi, 1
        jnz     \relleno\()_\cuantas
        ret
        .section .data.rel.ro
        .quad   \relleno\()_\cuantas    # su dirección, en la tabla
        .endm
# endregion

        .macro  tabla relleno
        .section .data.rel.ro
        .globl  tabla_\relleno
        .p2align 3
tabla_\relleno:
        .irp    n, 100, 140, 160, 200, 280, 320, 400, 600, 640, 800, 1200, 1280
        prueba  \relleno, \n
        .endr
        .endm

        tabla   cero
        tabla   nada

        .text
        .globl  suma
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
