# Cada función tiene una etiqueta en la instrucción que falla, para saber a dónde vuelve el procesador.
        .globl  dividir, i_dividir, dividir_coma, parar, i_parar, inventar, i_inventar
        .globl  dormir, i_dormir, leer, i_leer, escribir, i_escribir, pedir, i_pedir
dividir:
        movl    %edi, %eax
        cltd
i_dividir:
        idivl   %esi
        ret
dividir_coma:
        divsd   %xmm1, %xmm0
        ret
parar:
i_parar:
        int3
        ret
inventar:
i_inventar:
        ud2
dormir:
i_dormir:
        hlt
        ret
leer:
i_leer:
        movb    (%rdi), %al
        ret
escribir:
i_escribir:
        movb    $1, (%rdi)
        ret
pedir:
        movl    $39, %eax       # getpid, que no lleva argumentos
i_pedir:
        syscall
        movq    %rcx, %rax      # aquí deja syscall la dirección de vuelta
        ret
        .section .note.GNU-stack, "", @progbits
