# Cada función tiene una etiqueta en la instrucción que falla, para saber a dónde vuelve el procesador.
        .globl  dividir, i_dividir, dividir_coma, parar, i_parar, inventar, i_inventar
        .globl  dormir, i_dormir, leer, i_leer, escribir, i_escribir, pedir, i_pedir
        .globl  vigilar, i_vigilar, leer_con_rbp, i_leer_con_rbp, esperar, i_esperar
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
vigilar:
        movq    %rdi, %rax
        xorl    %ecx, %ecx
        xorl    %edx, %edx
i_vigilar:
        monitor                 # existe, y es solo para el nivel 0
        ret
leer_con_rbp:
        pushq   %rbp
        movabsq $0x8000000000000000, %rbp
i_leer_con_rbp:
        movb    (%rbp), %al     # con rbp de base, la lectura cuenta como de la pila
        popq    %rbp
        ret
esperar:
        xorl    %eax, %eax      # read
i_esperar:
        syscall
        ret
        .section .note.GNU-stack, "", @progbits
