        .intel_syntax noprefix
        .text
        .globl  main

# region: programa
main:
        mov     rax, 1
        mov     rcx, 1
        mov     rdx, 0
        imul    rax, rax, 10            # rax = 10
        mov     rsi, [rdx]              # lee de la dirección 0: falla
        add     rcx, 1                  # no necesitan nada de la lectura
        add     rcx, 1
        add     rcx, 1
        ret
# endregion

        .section .note.GNU-stack, "", @progbits
