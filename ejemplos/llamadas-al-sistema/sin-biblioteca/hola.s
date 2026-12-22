        .globl  _start
# region: programa
_start:
        movl    $1, %eax            # write
        movl    $1, %edi            # por la salida corriente
        leaq    texto(%rip), %rsi   # desde aquí
        movl    $5, %edx            # cinco bytes
        syscall
        movl    $60, %eax           # exit
        movl    $0, %edi            # con código 0
        syscall
# endregion
        .section .rodata
texto:  .ascii  "hola\n"
        .section .note.GNU-stack, "", @progbits
