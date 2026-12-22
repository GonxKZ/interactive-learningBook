        .globl  leer_banderas, escribir_banderas
# region: funciones
leer_banderas:
        pushfq                  # apila las banderas
        popq    %rax            # y las devuelve
        ret
escribir_banderas:
        pushq   %rdi            # apila el argumento
        popfq                   # y lo carga en las banderas
        ret
# endregion
        .section .note.GNU-stack, "", @progbits
