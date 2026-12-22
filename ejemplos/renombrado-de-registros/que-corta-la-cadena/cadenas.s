        .intel_syntax noprefix
        .text
        .globl  carga, suma_otro, suma_propio, resta, media, suma

# region: molde
        .macro  bucle nombre, primera:vararg
\nombre:                                # rdi: vueltas, rsi: factor, rdx: dirección de un 3
        mov     rax, 3
        .p2align 6
otra_\nombre:
        .rept   4
        \primera
        imul    rax, rsi
        .endr
        sub     rdi, 1
        jnz     otra_\nombre
        ret
        .endm
# endregion

# region: variantes
        bucle   carga,         mov rax, [rdx]         # rax = lo que hay en memoria
        bucle   suma_otro,     lea rax, [rsi + 3]     # rax = rsi + 3
        bucle   suma_propio,   lea rax, [rax + 3]     # rax = rax + 3
        bucle   resta,         sub rax, rax           # rax = rax - rax
        bucle   media,         mov ax, 3              # solo los 16 bits bajos de rax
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
