    mov $1000, %esi
otra:
    xor %eax, %eax
    cpuid                # mil veces «¿qué procesador eres?»
    dec %esi
    jnz otra
    hlt
