        .globl _start
_start: mov  $3, %edi
        call cuadrado
        mov  %eax, %ebx
        mov  $4, %edi
        call cuadrado
        lea  (%rbx,%rax), %edi
        mov  $60, %eax
        syscall

cuadrado:
        pop  vuelta(%rip)
        mov  %edi, %eax
        imul %edi, %eax
        jmp  *vuelta(%rip)

        .bss
vuelta: .zero 8
