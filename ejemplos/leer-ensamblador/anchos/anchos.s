    .globl escribe_al, escribe_ax, escribe_eax
escribe_al:
    movq %rdi, %rax
    movb $0, %al
    ret
escribe_ax:
    movq %rdi, %rax
    movw $0, %ax
    ret
escribe_eax:
    movq %rdi, %rax
    movl $0, %eax
    ret
