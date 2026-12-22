        .intel_syntax noprefix

# region: relleno
        .macro  cero                    # ocupan sitio en la ventana y nada más
        xor     r8d, r8d
        xor     r10d, r10d
        .endm

        .macro  registro                # además, cada una gasta un registro físico
        lea     r8, [r9 + 1]
        lea     r10, [r9 + 1]
        .endm

        .macro  esperando               # además, esperan en una cola a que llegue rax
        lea     r8, [rax + 1]
        lea     r10, [rax + 1]
        .endm

        .macro  escritura               # cada una ocupa la cola de escrituras
        mov     [rsi], r9
        mov     [rsi], r9
        .endm
# endregion

# region: prueba
        .macro  prueba relleno, cuantas
        .text
\relleno\()_\cuantas:                   # rdi: vueltas; rsi: dónde escribir; xmm0 y xmm1: dos números
        movapd  xmm2, xmm0
        movapd  xmm3, xmm1
        .p2align 6
otra_\relleno\()_\cuantas:
        lfence                          # la vuelta anterior ha terminado del todo
        movapd  xmm0, xmm2
        movapd  xmm1, xmm3
        .rept   12
        sqrtsd  xmm0, xmm0              # cadena A: doce raíces cuadradas, una detrás de otra
        .endr
        cvttsd2si rax, xmm0             # rax no se sabe hasta que acaba la cadena A
        .rept   \cuantas / 2
        \relleno
        .endr
        .rept   12
        sqrtsd  xmm1, xmm1              # cadena B: otras doce, que no dependen de las de A
        .endr
        sub     rdi, 1
        jnz     otra_\relleno\()_\cuantas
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
        .irp    n, 40, 60, 80, 100, 180, 200, 300, 320
        prueba  \relleno, \n
        .endr
        .endm

        tabla   cero
        tabla   registro
        tabla   esperando
        tabla   escritura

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
