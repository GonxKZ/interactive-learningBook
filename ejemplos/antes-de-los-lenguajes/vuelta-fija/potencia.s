        .globl _start
_start: mov  $3, %edi
        mov  $2, %esi
        call potencia
aqui:   mov  %eax, %edi
        mov  $60, %eax
        syscall

potencia:
        pop  vuelta(%rip)
        mov  $1, %eax
        test %esi, %esi
        jz   listo
        dec  %esi
        call potencia
        imul %edi, %eax
listo:  jmp  *vuelta(%rip)

        .bss
vuelta: .zero 8
