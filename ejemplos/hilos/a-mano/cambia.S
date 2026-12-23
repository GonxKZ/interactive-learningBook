# void cambia(void **guarda, void *sigue)
# Deja en la pila los registros que hay que conservar, apunta dónde ha quedado la pila y se pasa a otra.
    .globl cambia
cambia:
    pushq %rbx
    pushq %rbp
    pushq %r12
    pushq %r13
    pushq %r14
    pushq %r15
    movq  %rsp, (%rdi)
    movq  %rsi, %rsp
    popq  %r15
    popq  %r14
    popq  %r13
    popq  %r12
    popq  %rbp
    popq  %rbx
    ret

    .section .note.GNU-stack,"",@progbits
