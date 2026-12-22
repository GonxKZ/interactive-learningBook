        .intel_syntax noprefix

# region: relleno
        .macro  suma                    # escribe r8: gasta un registro físico
        lea     r8, [r9 + 1]            # r8 = r9 + 1
        .endm

        .macro  cero                    # escribe r8d, pero no gasta ninguno
        xor     r8d, r8d
        .endm
# endregion

# region: prueba
        .macro  prueba relleno, cuantas
        .text
        .p2align 6
\relleno\()_\cuantas:                   # rdi y rsi: dónde leer; rdx: vueltas
        mov     rdi, [rdi]              # lectura lenta A
        .rept   \cuantas
        \relleno
        .endr
        mov     rsi, [rsi]              # lectura lenta B, que no depende de A
        .rept   \cuantas
        \relleno
        .endr
        sub     rdx, 1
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
        .irp    n, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250
        prueba  \relleno, \n
        .endr
        .endm

        tabla   suma
        tabla   cero

        .section .note.GNU-stack, "", @progbits
