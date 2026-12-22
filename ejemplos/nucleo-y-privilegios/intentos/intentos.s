# Cada función intenta una cosa y, si el procesador la deja, vuelve con lo que ha quedado.
        .globl  cli, sti, apagar_con_popfq, acarreo_con_popfq, seguir_con_cs
        .globl  mandar, preguntar, contador, tabla
cli:
        cli
        ret
sti:
        sti
        ret
apagar_con_popfq:
        pushfq
        andq    $~0x200, (%rsp) # borra el bit 9, el de las interrupciones
        popfq
        pushfq
        popq    %rax
        ret
acarreo_con_popfq:
        pushfq
        orq     $1, (%rsp)      # enciende el bit 0, el del acarreo
        popfq
        pushfq
        popq    %rax
        ret
seguir_con_cs:
        popq    %rax
        pushq   %rdi
        pushq   %rax
        lretq
mandar:
        movl    $0x1f7, %edx
        movl    $0x30, %eax
        outb    %al, %dx
        ret
preguntar:
        movl    $0x1f7, %edx
        inb     %dx, %al
        ret
contador:
        rdtsc
        ret
tabla:
        subq    $16, %rsp
        sidt    (%rsp)
        movq    2(%rsp), %rax   # la dirección va detrás de dos bytes de tamaño
        addq    $16, %rsp
        ret
        .section .note.GNU-stack, "", @progbits
