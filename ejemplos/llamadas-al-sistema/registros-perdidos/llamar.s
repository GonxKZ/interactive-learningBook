        .globl  llamar
# region: llamar
llamar:
        movl    $7, %ecx
        movl    $7, %edx
        movl    $7, %r11d
        movl    $110, %eax      # getppid, que no recibe nada
        syscall
vuelta: movq    %rcx, (%rdi)
        movq    %r11, 8(%rdi)
        movq    %rdx, 16(%rdi)
        leaq    vuelta(%rip), %rax
        movq    %rax, 24(%rdi)
        ret
# endregion
        .section .note.GNU-stack, "", @progbits
