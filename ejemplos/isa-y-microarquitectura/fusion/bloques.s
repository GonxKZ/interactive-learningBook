    .globl juntas
    .globl separadas
    .globl cadena

juntas:
    mov $4000, %rcx
    xor %eax, %eax
    mov $1, %edx
    .p2align 6
1:
    .rept 50
    # region: juntas
    cmp %edx, %eax
    je fin
    mov %r8, %rsi
    mov %r9, %rdi
    cmp %edx, %eax
    je fin
    mov %r8, %rsi
    mov %r9, %rdi
    # endregion
    .endr
    dec %rcx
    jnz 1b
    ret

separadas:
    mov $4000, %rcx
    xor %eax, %eax
    mov $1, %edx
    .p2align 6
2:
    .rept 50
    # region: separadas
    cmp %edx, %eax
    mov %r8, %rsi
    je fin
    mov %r9, %rdi
    cmp %edx, %eax
    mov %r8, %rsi
    je fin
    mov %r9, %rdi
    # endregion
    .endr
    dec %rcx
    jnz 2b
    ret

cadena:
    mov $25000, %rcx
    .p2align 6
3:
    .rept 8
    add $1, %rax
    .endr
    dec %rcx
    jnz 3b
fin:
    ret

    .section .note.GNU-stack, "", @progbits
