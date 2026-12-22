# Cada función intenta una cosa y, si el procesador la deja, vuelve con lo que ha quedado.
        .globl  cli, sti, apagar_con_popfq, acarreo_con_popfq, seguir_con_cs
        .globl  subir_iopl, mandar, preguntar, contador
        .globl  tabla, segmentos, local, tarea, estado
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
subir_iopl:
        pushfq
        orq     $0x3000, (%rsp) # pide el nivel 3 en los bits 12 y 13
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
segmentos:
        subq    $16, %rsp
        sgdt    (%rsp)          # otra tabla del núcleo, la de los segmentos
        movq    2(%rsp), %rax
        addq    $16, %rsp
        ret
local:
        xorl    %eax, %eax
        sldt    %ax
        ret
tarea:
        xorl    %eax, %eax
        str     %ax
        ret
estado:
        smsw    %rax            # los bits de cr0
        ret
        .section .note.GNU-stack, "", @progbits
