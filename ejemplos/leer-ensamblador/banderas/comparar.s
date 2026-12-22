    .globl banderas
banderas:
    cmpq %rsi, %rdi
    pushfq
    popq %rax
    ret
