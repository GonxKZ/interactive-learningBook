# rdi: por dónde va el array; rsi: cuántos números quedan; rax: lo que se devuelve
    .globl suma_salto, suma_cmov, mayor_salto, mayor_cmov, cadena
    .p2align 6
# region: suma-salto
suma_salto:
    xorl %eax, %eax
1:  movslq (%rdi), %rcx
    cmpq $50, %rcx
    jge 2f
    addq %rcx, %rax
2:  addq $4, %rdi
    decq %rsi
    jne 1b
    ret
# endregion
    .p2align 6
# region: suma-cmov
suma_cmov:
    xorl %eax, %eax
    xorl %edx, %edx
1:  movslq (%rdi), %rcx
    cmpq $50, %rcx
    cmovgeq %rdx, %rcx
    addq %rcx, %rax
    addq $4, %rdi
    decq %rsi
    jne 1b
    ret
# endregion
    .p2align 6
# region: mayor-salto
mayor_salto:
    movslq (%rdi), %rax
1:  movslq (%rdi), %rcx
    cmpq %rax, %rcx
    jg 3f
2:  addq $4, %rdi
    decq %rsi
    jne 1b
    ret
3:  movq %rcx, %rax
    jmp 2b
# endregion
    .p2align 6
# region: mayor-cmov
mayor_cmov:
    movslq (%rdi), %rax
1:  movslq (%rdi), %rcx
    cmpq %rax, %rcx
    cmovgq %rcx, %rax
    addq $4, %rdi
    decq %rsi
    jne 1b
    ret
# endregion
    .p2align 6
# Cien mil sumas, cada una con el resultado de la anterior: una por ciclo.
cadena:
    movl $1000, %ecx
1:  .rept 100
    addq %rsi, %rax
    .endr
    decq %rcx
    jne 1b
    ret
