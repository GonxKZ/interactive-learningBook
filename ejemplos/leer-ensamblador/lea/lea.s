    .globl calcula, lee
calcula:
    leaq (%rdi,%rsi,8), %rax
    ret
lee:
    movq (%rdi,%rsi,8), %rax
    ret
