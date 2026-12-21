# Escribe un saludo con la llamada al sistema write y termina con exit(3).
    .globl _start
    .section .rodata
saludo:
    .ascii "hola desde ensamblador\n"
    .set largo, . - saludo

    .text
_start:
    mov $1, %eax            # número de la llamada write
    mov $1, %edi            # descriptor 1: la salida estándar
    lea saludo(%rip), %rsi  # dirección del texto
    mov $largo, %edx        # cuántos bytes
    syscall

    mov $60, %eax           # número de la llamada exit
    mov $3, %edi            # código de salida
    syscall
