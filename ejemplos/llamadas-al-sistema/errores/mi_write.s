        .globl  mi_write
# region: mi_write
mi_write:
        movl    $1, %eax        # la petición número 1 es write
        syscall
        ret
# endregion
        .section .note.GNU-stack, "", @progbits
