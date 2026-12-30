    mov $0x30000, %edi   # una tabla de páginas nueva
    lea 3(%rdi), %rax
    mov %rax, 0xb008     # cuelga de la segunda línea de su PD
    mov $0x200000, %esi  # la dirección que traduce la primera línea
    mov $512, %ecx
otra:
    lea 3(%rsi), %rax
    mov %rax, (%rdi)     # escribe una entrada
    invlpg (%rsi)        # y olvida la traducción que hubiera
    add $8, %rdi
    add $4096, %rsi
    dec %ecx
    jnz otra
    hlt
