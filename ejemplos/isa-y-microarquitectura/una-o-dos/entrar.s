    .globl con_una
    .globl con_dos
    .globl cadena

con_una:
    .rept 1000
    # region: una
    enter $0, $0
    # endregion
    leave
    .endr
    ret

con_dos:
    .rept 1000
    # region: dos
    push %rbp
    mov %rsp, %rbp
    # endregion
    leave
    .endr
    ret

cadena:
    .rept 1000
    add $1, %rax
    .endr
    ret

    .section .note.GNU-stack, "", @progbits
