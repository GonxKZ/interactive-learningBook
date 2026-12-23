    mov $1000000, %ecx
otra:
    add %rcx, %rax       # un millón de sumas
    dec %ecx
    jnz otra
    hlt
