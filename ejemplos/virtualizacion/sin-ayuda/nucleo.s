    .globl encargo
# Lo que hace un núcleo para que nadie le interrumpa un momento.
encargo:
    pushfq       # guarda las banderas, con las interrupciones puestas
    cli          # las apaga
    incq cuenta(%rip)
    popfq        # deja las banderas como estaban
    ret
    .bss
    .globl cuenta
cuenta: .quad 0
    .section .note.GNU-stack,"",@progbits
