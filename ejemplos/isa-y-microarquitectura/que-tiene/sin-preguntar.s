    .globl main
main:
    tilezero %tmm0
    xor %eax, %eax
    ret

    .section .note.GNU-stack, "", @progbits
