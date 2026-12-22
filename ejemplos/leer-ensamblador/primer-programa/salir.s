# Termina con el código 42.
    .globl _start
_start:
    movq $60, %rax    # qué se pide al sistema operativo: terminar
    movq $42, %rdi    # con qué código
    syscall
