    .globl resta
resta:
    pushq %rdi
    pushq %rsi
    popq  %rdi
    popq  %rsi
    movq  %rdi, %rax
    subq  %rsi, %rax
    ret
