        .globl  leer_cs, seguir_con_cs
# region: funciones
leer_cs:
        movl    %cs, %eax
        ret
seguir_con_cs:
        popq    %rax            # a dónde hay que volver
        pushq   %rdi            # el cs que quiero tener
        pushq   %rax            # y la dirección, otra vez
        lretq                   # vuelve cargando las dos cosas
# endregion
        .section .note.GNU-stack, "", @progbits
