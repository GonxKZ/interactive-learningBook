    .section .rodata
texto:
    .string "%.1f\n"
numero:
    .double 1.5

    .text
    .globl main
main:
#ifdef ALINEAR
    subq  $8, %rsp
#endif
    leaq  texto(%rip), %rdi
    movsd numero(%rip), %xmm0
    movl  $1, %eax
    call  printf@PLT
#ifdef ALINEAR
    addq  $8, %rsp
#endif
    xorl  %eax, %eax
    ret
    .section .note.GNU-stack,"",@progbits
